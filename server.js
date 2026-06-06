// SpacePick Backend Server
const express = require('express');
const Database = require('better-sqlite3');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'spacepick-secret-key-2026';
const db = new Database(path.join(__dirname, 'spacepick.db'));

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'frontend')));

// 미들웨어: JWT 인증
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: '로그인이 필요합니다' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: '유효하지 않은 토큰' });
  }
}

function adminMiddleware(req, res, next) {
  authMiddleware(req, res, () => {
    if (!req.user.is_admin) return res.status(403).json({ error: '관리자만 접근 가능' });
    next();
  });
}

// === 카테고리 API ===
app.get('/api/categories', (req, res) => {
  const cats = db.prepare(`
    SELECT c.*, COUNT(p.id) as product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id
    ORDER BY c.display_order
  `).all();
  res.json(cats);
});

app.get('/api/categories/:slug', (req, res) => {
  const cat = db.prepare('SELECT * FROM categories WHERE slug = ?').get(req.params.slug);
  if (!cat) return res.status(404).json({ error: '카테고리 없음' });
  res.json(cat);
});

// === 상품 API ===
app.get('/api/categories/:slug/products', (req, res) => {
  const cat = db.prepare('SELECT * FROM categories WHERE slug = ?').get(req.params.slug);
  if (!cat) return res.status(404).json({ error: '카테고리 없음' });
  
  const sort = req.query.sort || 'hot';
  let orderBy = 'p.is_hot DESC, p.view_count DESC';
  if (sort === 'lowest') orderBy = 'MIN(pr.unit_price) ASC';
  if (sort === 'popular') orderBy = 'p.view_count DESC';
  
  const products = db.prepare(`
    SELECT p.*, 
      (SELECT MIN(unit_price) FROM prices WHERE product_id = p.id AND in_stock = 1) as min_unit_price,
      (SELECT MIN(price) FROM prices WHERE product_id = p.id AND in_stock = 1) as min_price,
      (SELECT channel_name FROM prices WHERE product_id = p.id AND in_stock = 1 ORDER BY unit_price ASC LIMIT 1) as best_channel
    FROM products p
    LEFT JOIN prices pr ON pr.product_id = p.id
    WHERE p.category_id = ?
    GROUP BY p.id
    ORDER BY ${orderBy}
  `).all(cat.id);
  
  res.json({ category: cat, products });
});

app.get('/api/products/:id', (req, res) => {
  const product = db.prepare(`
    SELECT p.*, c.name as category_name, c.slug as category_slug, c.emoji as category_emoji
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE p.id = ?
  `).get(req.params.id);
  
  if (!product) return res.status(404).json({ error: '상품 없음' });
  
  // 조회수 증가
  db.prepare('UPDATE products SET view_count = view_count + 1 WHERE id = ?').run(req.params.id);
  
  const prices = db.prepare(`
    SELECT * FROM prices WHERE product_id = ? ORDER BY unit_price ASC
  `).all(req.params.id);
  
  const history = db.prepare(`
    SELECT * FROM price_history WHERE product_id = ? AND channel = 'coupang' ORDER BY recorded_at ASC
  `).all(req.params.id);
  
  res.json({ product, prices, history });
});

// === 검색 API ===
app.get('/api/search', (req, res) => {
  const q = req.query.q;
  if (!q) return res.json({ products: [] });
  
  const products = db.prepare(`
    SELECT p.*, c.name as category_name, c.slug as category_slug, c.emoji as category_emoji,
      (SELECT MIN(unit_price) FROM prices WHERE product_id = p.id AND in_stock = 1) as min_unit_price,
      (SELECT MIN(price) FROM prices WHERE product_id = p.id AND in_stock = 1) as min_price
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE p.name LIKE ? OR p.brand LIKE ?
    ORDER BY p.is_hot DESC, p.view_count DESC
  `).all(`%${q}%`, `%${q}%`);
  
  res.json({ query: q, products });
});

// === 핫딜 ===
app.get('/api/hot-deals', (req, res) => {
  const products = db.prepare(`
    SELECT p.*, c.name as category_name, c.slug as category_slug, c.emoji as category_emoji,
      (SELECT MIN(unit_price) FROM prices WHERE product_id = p.id AND in_stock = 1) as min_unit_price,
      (SELECT MIN(price) FROM prices WHERE product_id = p.id AND in_stock = 1) as min_price,
      (SELECT channel_name FROM prices WHERE product_id = p.id AND in_stock = 1 ORDER BY unit_price ASC LIMIT 1) as best_channel
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE p.is_hot = 1
    GROUP BY p.id
    ORDER BY p.view_count DESC
    LIMIT 12
  `).all();
  res.json({ products });
});

// === 인증 API ===
app.post('/api/auth/register', (req, res) => {
  const { email, password, business_number, nickname } = req.body;
  if (!email || !password) return res.status(400).json({ error: '이메일/비밀번호 필수' });
  
  try {
    const hash = bcrypt.hashSync(password, 10);
    const result = db.prepare(`
      INSERT INTO users (email, password_hash, business_number, nickname, is_verified)
      VALUES (?, ?, ?, ?, ?)
    `).run(email, hash, business_number || null, nickname || email.split('@')[0], business_number ? 1 : 0);
    
    const token = jwt.sign({ id: result.lastInsertRowid, email, is_admin: 0 }, JWT_SECRET);
    res.json({ token, user: { id: result.lastInsertRowid, email, nickname, is_verified: !!business_number, is_admin: false } });
  } catch (e) {
    res.status(400).json({ error: '이미 가입된 이메일' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: '이메일 또는 비밀번호 오류' });
  }
  const token = jwt.sign({ id: user.id, email: user.email, is_admin: user.is_admin }, JWT_SECRET);
  res.json({ 
    token, 
    user: { 
      id: user.id, 
      email: user.email, 
      nickname: user.nickname,
      is_verified: !!user.is_verified, 
      is_admin: !!user.is_admin 
    } 
  });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const user = db.prepare('SELECT id, email, nickname, business_number, is_verified, is_admin FROM users WHERE id = ?').get(req.user.id);
  res.json({ user });
});

// === 가격 알림 ===
app.get('/api/alerts', authMiddleware, (req, res) => {
  const alerts = db.prepare(`
    SELECT a.*, p.name as product_name, p.image_url, c.slug as category_slug
    FROM price_alerts a
    JOIN products p ON p.id = a.product_id
    JOIN categories c ON c.id = p.category_id
    WHERE a.user_id = ? AND a.is_active = 1
    ORDER BY a.created_at DESC
  `).all(req.user.id);
  res.json({ alerts });
});

app.post('/api/alerts', authMiddleware, (req, res) => {
  const { product_id, target_price } = req.body;
  db.prepare(`
    INSERT INTO price_alerts (user_id, product_id, target_price)
    VALUES (?, ?, ?)
  `).run(req.user.id, product_id, target_price);
  res.json({ success: true });
});

app.delete('/api/alerts/:id', authMiddleware, (req, res) => {
  db.prepare('UPDATE price_alerts SET is_active = 0 WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ success: true });
});

// === 관리자 API ===
app.post('/api/admin/categories', adminMiddleware, (req, res) => {
  const { name, slug, emoji, description } = req.body;
  try {
    const result = db.prepare(`
      INSERT INTO categories (name, slug, emoji, description, display_order)
      VALUES (?, ?, ?, ?, (SELECT COALESCE(MAX(display_order), 0) + 1 FROM categories))
    `).run(name, slug, emoji, description);
    res.json({ id: result.lastInsertRowid });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.post('/api/admin/products', adminMiddleware, (req, res) => {
  const { category_id, name, brand, image_url, unit_count, description, is_hot } = req.body;
  const result = db.prepare(`
    INSERT INTO products (category_id, name, brand, image_url, unit_count, description, is_hot)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(category_id, name, brand, image_url || '📦', unit_count || 1, description || '', is_hot ? 1 : 0);
  res.json({ id: result.lastInsertRowid });
});

app.post('/api/admin/prices', adminMiddleware, (req, res) => {
  const { product_id, channel, channel_name, price, affiliate_url, is_coupang } = req.body;
  const product = db.prepare('SELECT unit_count FROM products WHERE id = ?').get(product_id);
  const unit_price = Math.round(price / (product.unit_count || 1));
  const result = db.prepare(`
    INSERT INTO prices (product_id, channel, channel_name, price, unit_price, affiliate_url, in_stock, is_coupang)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?)
  `).run(product_id, channel, channel_name, price, unit_price, affiliate_url, is_coupang ? 1 : 0);
  res.json({ id: result.lastInsertRowid });
});

// 모든 외 라우트는 index.html 서빙 (SPA)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend/index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 SpacePick 서버 실행 중: http://localhost:${PORT}`);
});
