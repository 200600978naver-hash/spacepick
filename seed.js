// SpacePick 시드 데이터 - 스터디카페·공유오피스 상품
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const db = new Database(path.join(__dirname, 'spacepick.db'));

// 테이블 생성
db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    emoji TEXT,
    description TEXT,
    display_order INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER REFERENCES categories(id),
    name TEXT NOT NULL,
    brand TEXT,
    image_url TEXT,
    unit_count INTEGER DEFAULT 1,
    description TEXT,
    is_hot BOOLEAN DEFAULT 0,
    view_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS prices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER REFERENCES products(id),
    channel TEXT NOT NULL,
    channel_name TEXT,
    price INTEGER NOT NULL,
    unit_price INTEGER,
    affiliate_url TEXT,
    in_stock INTEGER DEFAULT 1,
    is_coupang INTEGER DEFAULT 0,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    business_number TEXT,
    nickname TEXT,
    is_verified INTEGER DEFAULT 0,
    is_admin INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS price_alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id),
    product_id INTEGER REFERENCES products(id),
    target_price INTEGER,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// 기존 데이터 비우기 (재실행 시)
db.exec(`
  DELETE FROM prices;
  DELETE FROM products;
  DELETE FROM categories;
  DELETE FROM users;
  DELETE FROM price_alerts;
  DELETE FROM sqlite_sequence;
`);

// 카테고리 시드
const categories = [
  { name: '음료', slug: 'beverage', emoji: '🥤', description: '커피믹스, 생수, 캔음료 등', order: 1 },
  { name: '간식', slug: 'snack', emoji: '🍪', description: '과자, 사탕, 초콜릿', order: 2 },
  { name: '커피용품', slug: 'coffee', emoji: '☕', description: '원두, 캡슐, 시럽, 종이컵', order: 3 },
  { name: '사무용품', slug: 'office', emoji: '📎', description: 'A4용지, 펜, 포스트잇', order: 4 },
  { name: '위생용품', slug: 'hygiene', emoji: '🧻', description: '화장지, 물티슈, 손세정제', order: 5 },
  { name: '청소용품', slug: 'cleaning', emoji: '🧹', description: '세제, 쓰레기봉투, 청소도구', order: 6 },
];

const insertCategory = db.prepare(`
  INSERT INTO categories (name, slug, emoji, description, display_order) VALUES (?, ?, ?, ?, ?)
`);
categories.forEach(c => insertCategory.run(c.name, c.slug, c.emoji, c.description, c.order));

// 상품 시드
const products = [
  // 음료 (1)
  { cat: 1, name: '맥심 모카골드 마일드 320T', brand: '동서식품', img: '☕', count: 320, hot: 1, desc: '카페 필수템! 320개입 대용량' },
  { cat: 1, name: '삼다수 2L 6병', brand: '제주삼다수', img: '💧', count: 6, hot: 1, desc: '국내 1위 생수' },
  { cat: 1, name: '코카콜라 245ml 30캔', brand: '코카콜라', img: '🥫', count: 30, hot: 0, desc: '미니 캔으로 인기' },
  { cat: 1, name: '레쓰비 마일드 175ml 30캔', brand: '롯데칠성', img: '☕', count: 30, hot: 1, desc: '저렴한 캔커피' },
  { cat: 1, name: '포카리스웨트 240ml 30캔', brand: '동아오츠카', img: '🥤', count: 30, hot: 0, desc: '이온음료 베스트' },

  // 간식 (2)
  { cat: 2, name: '오리온 초코파이 12개입 8박스', brand: '오리온', img: '🍫', count: 96, hot: 1, desc: '국민 간식' },
  { cat: 2, name: '롯데 빼빼로 47g 24개', brand: '롯데제과', img: '🍫', count: 24, hot: 0, desc: '베스트셀러' },
  { cat: 2, name: '해태 홈런볼 46g 30개', brand: '해태제과', img: '🍪', count: 30, hot: 1, desc: '인기 과자' },
  { cat: 2, name: '농심 새우깡 90g 20봉', brand: '농심', img: '🍿', count: 20, hot: 0, desc: '국민 스낵' },
  { cat: 2, name: '오리온 카스타드 270g 12개', brand: '오리온', img: '🍰', count: 12, hot: 0, desc: '간식의 정석' },

  // 커피용품 (3)
  { cat: 3, name: '스타벅스 하우스블렌드 원두 1kg', brand: '스타벅스', img: '☕', count: 1, hot: 1, desc: '카페 원두 1kg' },
  { cat: 3, name: '메일아이스 종이컵 16oz 1000개', brand: '메일아이스', img: '🥤', count: 1000, hot: 1, desc: '아이스용 종이컵' },
  { cat: 3, name: '다빈치 바닐라시럽 750ml', brand: '다빈치', img: '🍯', count: 1, hot: 0, desc: '시럽 베스트' },
  { cat: 3, name: '커피 빨대 25cm 1000개', brand: '제이팩', img: '🥤', count: 1000, hot: 0, desc: '아이스용 빨대' },
  { cat: 3, name: '뚜껑(돔리드) 16oz 1000개', brand: '제이팩', img: '🥤', count: 1000, hot: 0, desc: '아이스컵 뚜껑' },

  // 사무용품 (4)
  { cat: 4, name: '더블에이 A4용지 80g 2500매', brand: 'Double A', img: '📄', count: 2500, hot: 1, desc: '프린터 필수' },
  { cat: 4, name: '모나미 153 볼펜 흑색 50개', brand: '모나미', img: '🖊️', count: 50, hot: 0, desc: '국민 볼펜' },
  { cat: 4, name: '제브라 형광펜 5색 10세트', brand: '제브라', img: '🖍️', count: 50, hot: 0, desc: '인기 형광펜' },
  { cat: 4, name: '3M 포스트잇 654 노랑 12개', brand: '3M', img: '📝', count: 12, hot: 1, desc: '메모지 베스트' },
  { cat: 4, name: '맥스 클립소 25mm 1000개', brand: '맥스', img: '📎', count: 1000, hot: 0, desc: '사무 필수품' },

  // 위생용품 (5)
  { cat: 5, name: '크리넥스 3공 화장지 30롤', brand: '크리넥스', img: '🧻', count: 30, hot: 1, desc: '화장실 필수' },
  { cat: 5, name: '스카이 캡 물티슈 100매 10팩', brand: '스카이', img: '💧', count: 1000, hot: 1, desc: '대용량 물티슈' },
  { cat: 5, name: '핸드워시 500ml 20개', brand: '아이깨끗해', img: '🧼', count: 20, hot: 0, desc: '손세정제' },
  { cat: 5, name: '아이스돌 손소독제 500ml 12개', brand: '아이스돌', img: '🧴', count: 12, hot: 0, desc: '에탄올 70%' },
  { cat: 5, name: '이쑤시개 치약솔 1000개', brand: '청소년', img: '🦷', count: 1000, hot: 0, desc: '카페 비치용' },

  // 청소용품 (6)
  { cat: 6, name: '프로쿠 세탁세제 5L 4통', brand: '프로쿠', img: '🧴', count: 4, hot: 0, desc: '업소용 세제' },
  { cat: 6, name: '유한락스 트로피카나 4L 4통', brand: '유한락스', img: '🧴', count: 4, hot: 1, desc: '소독·표백' },
  { cat: 6, name: '쓰레기봉투 100L 50매', brand: '서울시', img: '🗑️', count: 50, hot: 1, desc: '서울시 종량제' },
  { cat: 6, name: '논슬립 매트 60x90 10장', brand: '바닥쿠션', img: '🟫', count: 10, hot: 0, desc: '미끄럼방지' },
  { cat: 6, name: '마이크로화이바 청소포 100매', brand: '클린업', img: '🧽', count: 100, hot: 0, desc: '먼지제거' },
];

const insertProduct = db.prepare(`
  INSERT INTO products (category_id, name, brand, image_url, unit_count, description, is_hot)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

products.forEach(p => {
  insertProduct.run(p.cat, p.name, p.brand, p.img, p.count, p.desc, p.hot);
});

// 가격 데이터 (각 상품에 대해 쿠팡 + 4개 도매몰)
const channels = [
  { code: 'coupang', name: '쿠팡 로켓배송', isCoupang: 1 },
  { code: 'martking', name: '마트킹', isCoupang: 0 },
  { code: 'hyundongmall', name: '현동몰', isCoupang: 0 },
  { code: 'bmart', name: 'B마트', isCoupang: 0 },
  { code: 'emarttraders', name: '이마트 트레이더스', isCoupang: 0 },
];

// 상품별 기준가격 (실제처럼 보이게)
const basePrices = [
  // 음료
  43900, 7900, 11900, 13900, 19800,
  // 간식
  31900, 17900, 23900, 18900, 19900,
  // 커피용품
  29900, 38900, 12900, 15900, 18900,
  // 사무용품
  29900, 11900, 14900, 15900, 8900,
  // 위생용품
  19900, 12900, 17900, 24900, 5900,
  // 청소용품
  39900, 18900, 22900, 14900, 11900,
];

const insertPrice = db.prepare(`
  INSERT INTO prices (product_id, channel, channel_name, price, unit_price, affiliate_url, in_stock, is_coupang)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

products.forEach((p, idx) => {
  const productId = idx + 1;
  const base = basePrices[idx];
  
  channels.forEach((ch, chIdx) => {
    // 채널마다 -5% ~ +10% 변동
    const variation = (Math.random() * 0.15) - 0.05;
    const price = Math.round(base * (1 + variation) / 100) * 100;
    const unitPrice = Math.round(price / p.count);
    
    // 쿠팡파트너스 링크 시뮬레이션
    const url = ch.isCoupang 
      ? `https://link.coupang.com/a/spacepick?productId=${productId}&q=${encodeURIComponent(p.name)}`
      : `https://${ch.code}.example.com/product/${productId}`;
    
    const inStock = Math.random() > 0.1 ? 1 : 0;
    
    insertPrice.run(productId, ch.code, ch.name, price, unitPrice, url, inStock, ch.isCoupang);
  });
});

// 가격 히스토리 (간단히 최근 30일)
db.exec(`
  CREATE TABLE IF NOT EXISTS price_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER,
    channel TEXT,
    price INTEGER,
    recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  DELETE FROM price_history;
`);

const insertHistory = db.prepare(`
  INSERT INTO price_history (product_id, channel, price, recorded_at)
  VALUES (?, ?, ?, datetime('now', ?))
`);

products.forEach((p, idx) => {
  const productId = idx + 1;
  const base = basePrices[idx];
  for (let d = 30; d >= 0; d--) {
    const variation = (Math.random() * 0.15) - 0.07;
    const price = Math.round(base * (1 + variation) / 100) * 100;
    insertHistory.run(productId, 'coupang', price, `-${d} days`);
  }
});

// 관리자 계정
const adminHash = bcrypt.hashSync('admin1234', 10);
const userHash = bcrypt.hashSync('test1234', 10);

db.prepare(`
  INSERT INTO users (email, password_hash, business_number, nickname, is_verified, is_admin)
  VALUES (?, ?, ?, ?, ?, ?)
`).run('admin@spacepick.kr', adminHash, '123-45-67890', '관리자', 1, 1);

db.prepare(`
  INSERT INTO users (email, password_hash, business_number, nickname, is_verified, is_admin)
  VALUES (?, ?, ?, ?, ?, ?)
`).run('test@spacepick.kr', userHash, '987-65-43210', '테스트사장님', 1, 0);

console.log('✅ 시드 데이터 입력 완료!');
console.log(`   - 카테고리: ${categories.length}개`);
console.log(`   - 상품: ${products.length}개`);
console.log(`   - 가격 데이터: ${products.length * channels.length}개`);
console.log(`   - 관리자: admin@spacepick.kr / admin1234`);
console.log(`   - 테스트: test@spacepick.kr / test1234`);

db.close();
