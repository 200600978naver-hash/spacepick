const { useState, useEffect, useMemo } = React;

// === 라우터 (간단 구현) ===
const useRoute = () => {
  const [path, setPath] = useState(window.location.pathname + window.location.search);
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname + window.location.search);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const navigate = (to) => {
    window.history.pushState({}, '', to);
    setPath(to);
    window.scrollTo(0, 0);
  };
  return [path, navigate];
};

// === API ===
const api = {
  get: async (url) => {
    const token = localStorage.getItem('token');
    const r = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    return r.json();
  },
  post: async (url, body) => {
    const token = localStorage.getItem('token');
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body)
    });
    return r.json();
  },
  del: async (url) => {
    const token = localStorage.getItem('token');
    const r = await fetch(url, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    return r.json();
  }
};

const formatPrice = (n) => n ? n.toLocaleString('ko-KR') : '0';

// === 헤더 ===
function Header({ navigate, user, onLogout }) {
  const [showMenu, setShowMenu] = useState(false);
  const [q, setQ] = useState('');
  const onSearch = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q)}`);
  };
  return (
    <header className="bg-white shadow-sm sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 flex-shrink-0">
          <span className="text-2xl">📦</span>
          <span className="font-black text-xl text-primary-600">SpacePick</span>
        </button>
        <form onSubmit={onSearch} className="hidden md:flex flex-1 max-w-md relative">
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="상품 검색 (예: 종이컵, 커피믹스)"
            className="w-full pl-10 pr-4 py-2 rounded-full bg-gray-100 border-2 border-transparent focus:border-primary-400 focus:bg-white focus:outline-none text-sm"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
        </form>
        <div className="flex items-center gap-2">
          {user ? (
            <div className="relative">
              <button onClick={() => setShowMenu(!showMenu)} className="flex items-center gap-2 px-3 py-2 rounded-full bg-primary-50 hover:bg-primary-100">
                <span className="text-lg">👤</span>
                <span className="hidden sm:inline text-sm font-semibold text-primary-700">{user.nickname}</span>
              </button>
              {showMenu && (
                <div className="absolute right-0 top-12 bg-white rounded-2xl shadow-xl border w-56 overflow-hidden">
                  <div className="px-4 py-3 bg-primary-50 border-b">
                    <div className="font-bold text-sm">{user.nickname}</div>
                    <div className="text-xs text-gray-500">{user.email}</div>
                    {user.is_verified && <div className="text-xs text-primary-600 mt-1">✅ 사업자 인증</div>}
                  </div>
                  <button onClick={() => { setShowMenu(false); navigate('/mypage'); }} className="block w-full text-left px-4 py-3 hover:bg-gray-50 text-sm">🔔 가격 알림</button>
                  {user.is_admin && (
                    <button onClick={() => { setShowMenu(false); navigate('/admin'); }} className="block w-full text-left px-4 py-3 hover:bg-gray-50 text-sm">⚙️ 관리자</button>
                  )}
                  <button onClick={() => { setShowMenu(false); onLogout(); }} className="block w-full text-left px-4 py-3 hover:bg-gray-50 text-sm border-t text-red-500">로그아웃</button>
                </div>
              )}
            </div>
          ) : (
            <button onClick={() => navigate('/login')} className="px-4 py-2 rounded-full bg-primary-500 text-white text-sm font-bold hover:bg-primary-600">
              로그인
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

// === 모바일 하단 네비 ===
function MobileNav({ navigate, currentPath, user }) {
  const items = [
    { icon: '🏠', label: '홈', path: '/' },
    { icon: '🔥', label: '핫딜', path: '/hot' },
    { icon: '🔍', label: '검색', path: '/search' },
    { icon: '🔔', label: '알림', path: '/mypage' },
    { icon: user ? '👤' : '🔐', label: user ? '마이' : '로그인', path: user ? '/mypage' : '/login' },
  ];
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40">
      <div className="grid grid-cols-5">
        {items.map(item => {
          const isActive = currentPath === item.path || (item.path === '/' && currentPath === '/');
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`py-2 flex flex-col items-center gap-0.5 ${isActive ? 'text-primary-600' : 'text-gray-500'}`}
            >
              <span className="text-xl">{item.icon}</span>
              <span className="text-[10px] font-semibold">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

// === 메인 페이지 ===
function HomePage({ navigate }) {
  const [categories, setCategories] = useState([]);
  const [hotProducts, setHotProducts] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/api/categories'),
      api.get('/api/hot-deals')
    ]).then(([cats, hot]) => {
      setCategories(cats);
      setHotProducts(hot.products);
      setLoading(false);
    });
  }, []);

  const onSearch = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <div>
      {/* 히어로 섹션 */}
      <section className="gradient-bg text-white px-4 py-12 md:py-20 relative overflow-hidden">
        <div className="max-w-6xl mx-auto text-center relative z-10">
          <div className="inline-block bg-white/20 backdrop-blur px-4 py-1 rounded-full text-sm font-bold mb-4">
            🎉 베타 오픈 이벤트 진행 중
          </div>
          <h1 className="text-3xl md:text-5xl font-black mb-3 leading-tight">
            공간 사장님을 위한<br />
            <span className="text-yellow-200">똑똑한 도매가 비교</span>
          </h1>
          <p className="text-lg md:text-xl text-white/90 mb-8">
            스터디카페·공유오피스가 자주 사는 그 물건,<br className="md:hidden"/> 최저가로 한방에!
          </p>
          <form onSubmit={onSearch} className="max-w-xl mx-auto relative">
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="상품명 입력 (예: 종이컵, 커피믹스)"
              className="w-full pl-14 pr-32 py-4 rounded-full text-gray-900 shadow-2xl text-base focus:outline-none focus:ring-4 focus:ring-white/40"
            />
            <span className="absolute left-5 top-1/2 -translate-y-1/2 text-2xl">🔍</span>
            <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 px-6 py-2.5 bg-accent-500 hover:bg-accent-600 text-white font-bold rounded-full">
              검색
            </button>
          </form>
          <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
            <span className="bg-white/20 backdrop-blur px-3 py-1 rounded-full">🏪 10대 도매몰</span>
            <span className="bg-white/20 backdrop-blur px-3 py-1 rounded-full">📦 쿠팡 로켓배송</span>
            <span className="bg-white/20 backdrop-blur px-3 py-1 rounded-full">💰 마진율 자동 계산</span>
          </div>
        </div>

        {/* 쿠팡파트너스 고지 문구 - 우측 하단 고정 */}
        <div className="max-w-6xl mx-auto mt-8 md:mt-10 px-2 relative z-10">
          <div className="flex justify-center md:justify-end">
            <div className="inline-flex items-start gap-2 bg-white/15 backdrop-blur-md border border-white/20 rounded-2xl px-4 py-2.5 text-[11px] md:text-xs text-white/90 max-w-md shadow-lg">
              <span className="text-base leading-none">ℹ️</span>
              <span className="leading-snug">
                <strong className="font-bold text-white">쿠팡파트너스 활동</strong>을 통해
                일정액의 수수료를 제공받을 수 있습니다.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 카테고리 그리드 */}
      <section className="max-w-6xl mx-auto px-4 py-10">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-black">카테고리</h2>
            <p className="text-gray-500 text-sm mt-1">원하는 카테고리를 선택하세요</p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {loading ? (
            Array(6).fill(0).map((_, i) => <div key={i} className="aspect-square rounded-2xl skeleton" />)
          ) : (
            categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => navigate(`/category/${cat.slug}`)}
                className="card-hover group bg-white rounded-2xl p-4 shadow-sm border border-gray-100 hover:border-primary-300"
              >
                <div className="text-5xl mb-2 group-hover:scale-110 transition-transform">{cat.emoji}</div>
                <div className="font-bold text-base">{cat.name} Pick</div>
                <div className="text-xs text-gray-500 mt-1">{cat.product_count}개 상품</div>
              </button>
            ))
          )}
        </div>
      </section>

      {/* 핫딜 섹션 */}
      <section className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-black flex items-center gap-2">
              <span>🔥 이번주 핫딜</span>
            </h2>
            <p className="text-gray-500 text-sm mt-1">사장님들이 가장 많이 본 인기 상품</p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
          {loading ? (
            Array(8).fill(0).map((_, i) => <div key={i} className="h-64 rounded-2xl skeleton" />)
          ) : (
            hotProducts.map(p => <ProductCard key={p.id} product={p} navigate={navigate} />)
          )}
        </div>
      </section>

      {/* 가치 제안 */}
      <section className="bg-white px-4 py-12 mt-10 border-t">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-black mb-2">왜 SpacePick인가요?</h2>
            <p className="text-gray-500">사장님 입장에서 만든 진짜 비교 서비스</p>
          </div>
          <div className="grid md:grid-cols-4 gap-4">
            {[
              { emoji: '💰', title: '낱개가 자동 환산', desc: '박스 가격을 낱개 단가로 자동 계산' },
              { emoji: '📊', title: '마진율 계산기', desc: '판매가 입력하면 마진을 즉시 확인' },
              { emoji: '🔔', title: '가격 하락 알림', desc: '목표가에 도달하면 즉시 알림' },
              { emoji: '📱', title: '모바일 최적화', desc: '매장에서도 빠르게 가격 비교' },
            ].map((f, i) => (
              <div key={i} className="text-center p-6 rounded-2xl bg-gradient-to-br from-primary-50 to-accent-50">
                <div className="text-5xl mb-3">{f.emoji}</div>
                <div className="font-bold mb-1">{f.title}</div>
                <div className="text-sm text-gray-600">{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

// === 상품 카드 ===
function ProductCard({ product, navigate }) {
  return (
    <button
      onClick={() => navigate(`/product/${product.id}`)}
      className="card-hover bg-white rounded-2xl border border-gray-100 overflow-hidden text-left"
    >
      <div className="aspect-square bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center text-6xl relative">
        {product.image_url || '📦'}
        {product.is_hot ? (
          <span className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">🔥 HOT</span>
        ) : null}
      </div>
      <div className="p-3">
        {product.category_emoji && (
          <div className="text-[10px] text-gray-400 mb-1">{product.category_emoji} {product.category_name}</div>
        )}
        <div className="font-bold text-sm line-clamp-2 min-h-[40px]">{product.name}</div>
        <div className="text-[11px] text-gray-500 mt-1">{product.brand}</div>
        <div className="mt-2 pt-2 border-t border-gray-100">
          {product.best_channel && (
            <div className="text-[10px] text-primary-600 font-bold mb-0.5">최저가 · {product.best_channel}</div>
          )}
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-base font-black text-gray-900">{formatPrice(product.min_price)}원</div>
              {product.unit_count > 1 && (
                <div className="text-[10px] text-gray-500">낱개 {formatPrice(product.min_unit_price)}원</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </button>
  );
}

// === 카테고리 페이지 ===
function CategoryPage({ slug, navigate }) {
  const [data, setData] = useState(null);
  const [sort, setSort] = useState('hot');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/api/categories/${slug}/products?sort=${sort}`).then(d => {
      setData(d);
      setLoading(false);
    });
  }, [slug, sort]);

  if (loading) return <div className="max-w-6xl mx-auto p-4"><div className="h-32 skeleton rounded-2xl" /></div>;
  if (!data?.category) return <div className="p-8 text-center">카테고리를 찾을 수 없습니다</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <button onClick={() => navigate('/')} className="text-sm text-gray-500 mb-4">← 홈으로</button>
      <div className="bg-gradient-to-r from-primary-500 via-primary-400 to-sky-400 rounded-3xl p-6 text-white mb-6">
        <div className="text-5xl mb-2">{data.category.emoji}</div>
        <h1 className="text-2xl font-black">{data.category.name} Pick</h1>
        <p className="text-white/90 text-sm mt-1">{data.category.description}</p>
        <p className="text-white/70 text-xs mt-2">{data.products.length}개 상품</p>
      </div>

      <div className="flex gap-2 mb-4 overflow-x-auto scrollbar-hide">
        {[
          { key: 'hot', label: '🔥 인기순' },
          { key: 'lowest', label: '💸 낱개가 낮은순' },
          { key: 'popular', label: '👀 조회수순' },
        ].map(s => (
          <button
            key={s.key}
            onClick={() => setSort(s.key)}
            className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap ${sort === s.key ? 'bg-primary-500 text-white' : 'bg-white border border-gray-200 text-gray-700'}`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
        {data.products.map(p => <ProductCard key={p.id} product={{ ...p, category_emoji: data.category.emoji, category_name: data.category.name }} navigate={navigate} />)}
      </div>
    </div>
  );
}

// === 상품 상세 페이지 ===
function ProductPage({ id, navigate, user }) {
  const [data, setData] = useState(null);
  const [sellPrice, setSellPrice] = useState('');
  const [showCalc, setShowCalc] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [alertPrice, setAlertPrice] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/api/products/${id}`).then(d => { setData(d); setLoading(false); });
  }, [id]);

  if (loading) return <div className="max-w-3xl mx-auto p-4"><div className="h-96 skeleton rounded-2xl" /></div>;
  if (!data?.product) return <div className="p-8 text-center">상품을 찾을 수 없습니다</div>;

  const { product, prices, history } = data;
  const bestPrice = prices[0];
  const sellPriceNum = parseInt(sellPrice) || 0;
  const unitPrice = bestPrice?.unit_price || 0;
  const margin = sellPriceNum > 0 ? ((sellPriceNum - unitPrice) / sellPriceNum * 100).toFixed(1) : 0;
  const profit = sellPriceNum > 0 ? sellPriceNum - unitPrice : 0;

  const goCoupang = (p) => {
    window.open(p.affiliate_url, '_blank');
  };

  const setAlert = async () => {
    if (!user) { navigate('/login'); return; }
    await api.post('/api/alerts', { product_id: product.id, target_price: parseInt(alertPrice) });
    alert('🔔 가격 알림이 설정되었습니다!');
    setShowAlert(false);
    setAlertPrice('');
  };

  // 가격 변동 그래프 데이터 (히스토리에서 min/max)
  const historyPrices = history.map(h => h.price);
  const minHist = Math.min(...historyPrices);
  const maxHist = Math.max(...historyPrices);

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <button onClick={() => navigate(`/category/${product.category_slug}`)} className="text-sm text-gray-500 mb-4">
        ← {product.category_emoji} {product.category_name}
      </button>

      {/* 상품 기본 정보 */}
      <div className="bg-white rounded-3xl p-6 mb-4 shadow-sm border">
        <div className="flex items-start gap-4">
          <div className="w-28 h-28 md:w-32 md:h-32 rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center text-6xl flex-shrink-0">
            {product.image_url || '📦'}
          </div>
          <div className="flex-1">
            <div className="text-xs text-gray-400 mb-1">{product.category_emoji} {product.category_name}</div>
            <h1 className="text-xl md:text-2xl font-black">{product.name}</h1>
            <p className="text-sm text-gray-500 mt-1">{product.brand}</p>
            <p className="text-sm text-gray-600 mt-2">{product.description}</p>
            {product.is_hot && <span className="inline-block mt-2 bg-red-100 text-red-600 text-xs font-bold px-2 py-1 rounded-full">🔥 HOT</span>}
          </div>
        </div>
      </div>

      {/* 최저가 카드 */}
      {bestPrice && (
        <div className="bg-gradient-to-br from-primary-500 via-sky-500 to-blue-600 rounded-3xl p-6 text-white mb-4">
          <div className="text-sm font-semibold mb-1">🏆 최저가</div>
          <div className="text-3xl font-black">{formatPrice(bestPrice.price)}원</div>
          {product.unit_count > 1 && (
            <div className="text-white/90 text-sm mt-1">낱개 {formatPrice(bestPrice.unit_price)}원 × {product.unit_count}개</div>
          )}
          <div className="text-white/90 text-sm mt-2">{bestPrice.channel_name}</div>
          <button 
            onClick={() => goCoupang(bestPrice)}
            className="mt-4 w-full bg-white text-primary-700 py-3 rounded-2xl font-black text-lg hover:bg-yellow-50"
          >
            🛒 구매하러 가기
          </button>
        </div>
      )}

      {/* 가격 비교 테이블 */}
      <div className="bg-white rounded-3xl p-5 mb-4 shadow-sm border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-black text-lg">💸 가격 비교</h2>
          <span className="text-xs text-gray-500">{prices.length}개 채널</span>
        </div>
        <div className="space-y-2">
          {prices.map((p, idx) => (
            <div key={p.id} className={`flex items-center justify-between p-3 rounded-2xl ${idx === 0 ? 'bg-primary-50 border-2 border-primary-300' : 'bg-gray-50'}`}>
              <div className="flex items-center gap-2">
                {idx === 0 && <span className="text-xs bg-primary-600 text-white px-2 py-0.5 rounded-full font-bold">최저</span>}
                {p.is_coupang ? <span className="text-xs bg-orange-500 text-white px-2 py-0.5 rounded-full font-bold">쿠팡</span> : null}
                <span className="font-semibold text-sm">{p.channel_name}</span>
                {!p.in_stock && <span className="text-xs text-red-500">품절</span>}
              </div>
              <div className="text-right">
                <div className="font-black">{formatPrice(p.price)}원</div>
                {product.unit_count > 1 && (
                  <div className="text-[11px] text-gray-500">낱개 {formatPrice(p.unit_price)}원</div>
                )}
              </div>
              {p.in_stock && (
                <button onClick={() => goCoupang(p)} className="ml-2 px-3 py-1.5 bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold rounded-full">
                  이동
                </button>
              )}
            </div>
          ))}
        </div>
        {!user?.is_verified && (
          <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-700">
            💡 사업자 회원 인증 시 더 정확한 도매가를 확인할 수 있어요!
          </div>
        )}
      </div>

      {/* 가격 변동 */}
      {history.length > 0 && (
        <div className="bg-white rounded-3xl p-5 mb-4 shadow-sm border">
          <h2 className="font-black text-lg mb-3">📈 최근 30일 가격 변동 (쿠팡)</h2>
          <div className="flex items-end justify-between h-32 gap-0.5">
            {history.map((h, i) => {
              const range = maxHist - minHist || 1;
              const height = ((h.price - minHist) / range) * 100;
              return (
                <div key={i} className="flex-1 bg-primary-200 hover:bg-primary-400 rounded-t transition-colors" style={{ height: `${Math.max(height, 5)}%` }} title={`${formatPrice(h.price)}원`}></div>
              );
            })}
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-2">
            <span>30일 전: {formatPrice(history[0]?.price)}원</span>
            <span className="font-bold text-primary-600">최저 {formatPrice(minHist)}원</span>
            <span>오늘: {formatPrice(history[history.length-1]?.price)}원</span>
          </div>
        </div>
      )}

      {/* 마진 계산기 */}
      <div className="bg-white rounded-3xl p-5 mb-4 shadow-sm border">
        <button onClick={() => setShowCalc(!showCalc)} className="w-full flex items-center justify-between">
          <h2 className="font-black text-lg">📊 마진율 계산기</h2>
          <span className="text-2xl">{showCalc ? '−' : '+'}</span>
        </button>
        {showCalc && (
          <div className="mt-4 pop">
            <label className="text-sm text-gray-600 mb-2 block">매장 판매가 (낱개 1개)</label>
            <div className="relative">
              <input
                type="number"
                value={sellPrice}
                onChange={(e) => setSellPrice(e.target.value)}
                placeholder="예: 1500"
                className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-primary-400 focus:outline-none"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">원</span>
            </div>
            {sellPriceNum > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="p-3 rounded-2xl bg-gray-50">
                  <div className="text-xs text-gray-500">매입가(낱개)</div>
                  <div className="font-black text-sm mt-1">{formatPrice(unitPrice)}원</div>
                </div>
                <div className="p-3 rounded-2xl bg-accent-50">
                  <div className="text-xs text-accent-700">개당 이익</div>
                  <div className="font-black text-accent-700 text-sm mt-1">{formatPrice(profit)}원</div>
                </div>
                <div className={`p-3 rounded-2xl ${margin > 30 ? 'bg-primary-50' : margin > 0 ? 'bg-blue-50' : 'bg-red-50'}`}>
                  <div className={`text-xs ${margin > 30 ? 'text-primary-700' : margin > 0 ? 'text-blue-700' : 'text-red-700'}`}>마진율</div>
                  <div className={`font-black text-sm mt-1 ${margin > 30 ? 'text-primary-700' : margin > 0 ? 'text-blue-700' : 'text-red-700'}`}>
                    {margin}%
                  </div>
                </div>
              </div>
            )}
            {sellPriceNum > 0 && (
              <div className={`mt-3 p-3 rounded-2xl text-sm ${margin > 30 ? 'bg-primary-50 text-primary-700' : margin > 0 ? 'bg-blue-50 text-blue-700' : 'bg-red-50 text-red-700'}`}>
                {margin > 30 ? '🎉 훌륭한 마진이에요! 추천 상품!' :
                 margin > 10 ? '👍 적당한 마진입니다.' :
                 margin > 0 ? '⚠️ 마진이 낮아요. 다른 채널과 비교해보세요.' :
                 '🚨 손해입니다. 가격을 재검토하세요.'}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 가격 알림 */}
      <div className="bg-white rounded-3xl p-5 mb-4 shadow-sm border">
        <button onClick={() => setShowAlert(!showAlert)} className="w-full flex items-center justify-between">
          <h2 className="font-black text-lg">🔔 가격 하락 알림</h2>
          <span className="text-2xl">{showAlert ? '−' : '+'}</span>
        </button>
        {showAlert && (
          <div className="mt-4 pop">
            <label className="text-sm text-gray-600 mb-2 block">목표 가격 (이 가격 이하로 떨어지면 알림)</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="number"
                  value={alertPrice}
                  onChange={(e) => setAlertPrice(e.target.value)}
                  placeholder={`현재 최저가: ${formatPrice(bestPrice?.price)}원`}
                  className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-primary-400 focus:outline-none"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">원</span>
              </div>
              <button onClick={setAlert} className="px-6 py-3 bg-accent-500 hover:bg-accent-600 text-white font-bold rounded-2xl">
                설정
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// === 검색 페이지 ===
function SearchPage({ navigate }) {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q') || '';
  const [query, setQuery] = useState(q);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (q) {
      setLoading(true);
      api.get(`/api/search?q=${encodeURIComponent(q)}`).then(d => {
        setResults(d.products);
        setLoading(false);
      });
    }
  }, [q]);

  const doSearch = (e) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <button onClick={() => navigate('/')} className="text-sm text-gray-500 mb-4">← 홈으로</button>
      <form onSubmit={doSearch} className="relative mb-6">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="상품 검색"
          className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white border-2 border-primary-300 focus:border-primary-500 focus:outline-none text-base"
        />
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl">🔍</span>
      </form>
      {q && (
        <div className="mb-4">
          <p className="text-gray-600"><span className="font-bold">"{q}"</span> 검색 결과 {results.length}개</p>
        </div>
      )}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array(4).fill(0).map((_, i) => <div key={i} className="h-64 skeleton rounded-2xl" />)}
        </div>
      ) : results.length === 0 && q ? (
        <div className="text-center py-12 text-gray-500">
          <div className="text-5xl mb-3">🔍</div>
          <p>검색 결과가 없습니다</p>
          <p className="text-sm mt-2">다른 키워드로 검색해보세요</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
          {results.map(p => <ProductCard key={p.id} product={p} navigate={navigate} />)}
        </div>
      )}
    </div>
  );
}

// === 핫딜 페이지 ===
function HotDealPage({ navigate }) {
  const [products, setProducts] = useState([]);
  useEffect(() => {
    api.get('/api/hot-deals').then(d => setProducts(d.products));
  }, []);
  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="bg-gradient-to-r from-accent-500 to-rose-500 rounded-3xl p-6 text-white mb-6">
        <div className="text-5xl mb-2">🔥</div>
        <h1 className="text-2xl font-black">이번주 핫딜</h1>
        <p className="text-white/90 text-sm mt-1">사장님들이 가장 많이 본 인기 상품</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
        {products.map(p => <ProductCard key={p.id} product={p} navigate={navigate} />)}
      </div>
    </div>
  );
}

// === 마이페이지 ===
function MyPage({ navigate, user }) {
  const [alerts, setAlerts] = useState([]);
  useEffect(() => {
    if (!user) return navigate('/login');
    api.get('/api/alerts').then(d => setAlerts(d.alerts || []));
  }, [user]);

  const removeAlert = async (id) => {
    await api.del(`/api/alerts/${id}`);
    setAlerts(alerts.filter(a => a.id !== id));
  };

  if (!user) return null;
  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-black mb-6">마이페이지</h1>
      
      <div className="bg-white rounded-3xl p-5 mb-4 border">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center text-2xl">👤</div>
          <div>
            <div className="font-bold">{user.nickname}</div>
            <div className="text-xs text-gray-500">{user.email}</div>
          </div>
        </div>
        <div className="flex gap-2 text-xs">
          {user.is_verified ? (
            <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full">✅ 사업자 인증</span>
          ) : (
            <span className="px-3 py-1 bg-gray-100 text-gray-500 rounded-full">미인증</span>
          )}
          {user.is_admin && (
            <span className="px-3 py-1 bg-accent-100 text-accent-700 rounded-full">⚙️ 관리자</span>
          )}
        </div>
      </div>

      <div className="bg-white rounded-3xl p-5 mb-4 border">
        <h2 className="font-black text-lg mb-4">🔔 가격 알림 ({alerts.length})</h2>
        {alerts.length === 0 ? (
          <div className="text-center py-8 text-gray-500 text-sm">
            <div className="text-4xl mb-2">🔕</div>
            아직 설정한 알림이 없어요
          </div>
        ) : (
          <div className="space-y-2">
            {alerts.map(a => (
              <div key={a.id} className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50">
                <div className="text-3xl">{a.image_url || '📦'}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{a.product_name}</div>
                  <div className="text-xs text-primary-600 mt-0.5">목표가: {formatPrice(a.target_price)}원</div>
                </div>
                <button onClick={() => removeAlert(a.id)} className="text-red-500 text-sm">삭제</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// === 로그인/회원가입 ===
function LoginPage({ navigate, onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessNum, setBusinessNum] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
    const body = isRegister 
      ? { email, password, business_number: businessNum, nickname }
      : { email, password };
    const r = await api.post(endpoint, body);
    if (r.error) return setError(r.error);
    localStorage.setItem('token', r.token);
    onLogin(r.user);
    navigate('/');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl p-6 shadow-lg border">
        <div className="text-center mb-6">
          <div className="text-5xl mb-2">📦</div>
          <h1 className="text-2xl font-black">SpacePick</h1>
          <p className="text-gray-500 text-sm mt-1">{isRegister ? '회원가입' : '로그인'}</p>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="이메일"
            required
            className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-primary-400 focus:outline-none"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호"
            required
            className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-primary-400 focus:outline-none"
          />
          {isRegister && (
            <>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="닉네임"
                className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-primary-400 focus:outline-none"
              />
              <input
                type="text"
                value={businessNum}
                onChange={(e) => setBusinessNum(e.target.value)}
                placeholder="사업자번호 (선택, 인증 시 도매가 정확 제공)"
                className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-primary-400 focus:outline-none"
              />
            </>
          )}
          {error && <div className="text-red-500 text-sm text-center">{error}</div>}
          <button type="submit" className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-2xl">
            {isRegister ? '가입하기' : '로그인'}
          </button>
        </form>
        <div className="mt-4 text-center">
          <button onClick={() => setIsRegister(!isRegister)} className="text-sm text-primary-600">
            {isRegister ? '이미 계정이 있나요? 로그인' : '계정이 없나요? 회원가입'}
          </button>
        </div>
        <div className="mt-6 p-3 bg-gray-50 rounded-2xl text-xs text-gray-600 space-y-1">
          <div>🧪 <strong>테스트 계정</strong></div>
          <div>• 관리자: admin@spacepick.kr / admin1234</div>
          <div>• 사장님: test@spacepick.kr / test1234</div>
        </div>
      </div>
    </div>
  );
}

// === 관리자 페이지 ===
function AdminPage({ navigate, user }) {
  const [tab, setTab] = useState('category');
  const [categories, setCategories] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!user?.is_admin) return navigate('/');
    api.get('/api/categories').then(setCategories);
  }, [user]);

  const [catForm, setCatForm] = useState({ name: '', slug: '', emoji: '📦', description: '' });
  const [prodForm, setProdForm] = useState({ category_id: 1, name: '', brand: '', image_url: '📦', unit_count: 1, description: '', is_hot: false });
  const [priceForm, setPriceForm] = useState({ product_id: '', channel: 'coupang', channel_name: '쿠팡 로켓배송', price: '', affiliate_url: '', is_coupang: true });

  const addCategory = async (e) => {
    e.preventDefault();
    const r = await api.post('/api/admin/categories', catForm);
    if (r.error) return setMessage(`❌ ${r.error}`);
    setMessage('✅ 카테고리 추가 완료!');
    setCatForm({ name: '', slug: '', emoji: '📦', description: '' });
    api.get('/api/categories').then(setCategories);
  };

  const addProduct = async (e) => {
    e.preventDefault();
    const r = await api.post('/api/admin/products', prodForm);
    if (r.error) return setMessage(`❌ ${r.error}`);
    setMessage(`✅ 상품 추가 완료! (ID: ${r.id})`);
    setProdForm({ category_id: 1, name: '', brand: '', image_url: '📦', unit_count: 1, description: '', is_hot: false });
  };

  const addPrice = async (e) => {
    e.preventDefault();
    const r = await api.post('/api/admin/prices', { ...priceForm, price: parseInt(priceForm.price) });
    if (r.error) return setMessage(`❌ ${r.error}`);
    setMessage('✅ 가격 추가 완료!');
    setPriceForm({ ...priceForm, price: '', affiliate_url: '' });
  };

  if (!user?.is_admin) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-black mb-2">⚙️ 관리자 페이지</h1>
      <p className="text-sm text-gray-500 mb-6">카테고리·상품·가격을 자유롭게 추가할 수 있습니다</p>
      
      {message && <div className="mb-4 p-3 rounded-2xl bg-primary-50 text-primary-700 text-sm">{message}</div>}

      <div className="flex gap-2 mb-4">
        {[{ k: 'category', l: '📂 카테고리' }, { k: 'product', l: '📦 상품' }, { k: 'price', l: '💰 가격' }].map(t => (
          <button
            key={t.k}
            onClick={() => setTab(t.k)}
            className={`px-4 py-2 rounded-full text-sm font-bold ${tab === t.k ? 'bg-primary-500 text-white' : 'bg-white border'}`}
          >
            {t.l}
          </button>
        ))}
      </div>

      {tab === 'category' && (
        <form onSubmit={addCategory} className="bg-white p-5 rounded-3xl border space-y-3">
          <h2 className="font-bold">새 카테고리 추가</h2>
          <input value={catForm.name} onChange={e => setCatForm({...catForm, name: e.target.value})} placeholder="카테고리 이름 (예: 가전제품)" required className="w-full px-4 py-2 rounded-2xl border" />
          <input value={catForm.slug} onChange={e => setCatForm({...catForm, slug: e.target.value})} placeholder="슬러그 (영문, 예: appliance)" required className="w-full px-4 py-2 rounded-2xl border" />
          <input value={catForm.emoji} onChange={e => setCatForm({...catForm, emoji: e.target.value})} placeholder="이모지" className="w-full px-4 py-2 rounded-2xl border" />
          <input value={catForm.description} onChange={e => setCatForm({...catForm, description: e.target.value})} placeholder="설명" className="w-full px-4 py-2 rounded-2xl border" />
          <button type="submit" className="w-full py-3 bg-primary-500 text-white rounded-2xl font-bold">카테고리 추가</button>
        </form>
      )}

      {tab === 'product' && (
        <form onSubmit={addProduct} className="bg-white p-5 rounded-3xl border space-y-3">
          <h2 className="font-bold">새 상품 추가</h2>
          <select value={prodForm.category_id} onChange={e => setProdForm({...prodForm, category_id: parseInt(e.target.value)})} className="w-full px-4 py-2 rounded-2xl border">
            {categories.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
          </select>
          <input value={prodForm.name} onChange={e => setProdForm({...prodForm, name: e.target.value})} placeholder="상품명" required className="w-full px-4 py-2 rounded-2xl border" />
          <input value={prodForm.brand} onChange={e => setProdForm({...prodForm, brand: e.target.value})} placeholder="브랜드" className="w-full px-4 py-2 rounded-2xl border" />
          <input value={prodForm.image_url} onChange={e => setProdForm({...prodForm, image_url: e.target.value})} placeholder="이모지 또는 이미지URL" className="w-full px-4 py-2 rounded-2xl border" />
          <input type="number" value={prodForm.unit_count} onChange={e => setProdForm({...prodForm, unit_count: parseInt(e.target.value) || 1})} placeholder="박스당 낱개 수" required className="w-full px-4 py-2 rounded-2xl border" />
          <input value={prodForm.description} onChange={e => setProdForm({...prodForm, description: e.target.value})} placeholder="설명" className="w-full px-4 py-2 rounded-2xl border" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={prodForm.is_hot} onChange={e => setProdForm({...prodForm, is_hot: e.target.checked})} />
            🔥 핫딜로 표시
          </label>
          <button type="submit" className="w-full py-3 bg-primary-500 text-white rounded-2xl font-bold">상품 추가</button>
        </form>
      )}

      {tab === 'price' && (
        <form onSubmit={addPrice} className="bg-white p-5 rounded-3xl border space-y-3">
          <h2 className="font-bold">상품 가격 추가</h2>
          <input type="number" value={priceForm.product_id} onChange={e => setPriceForm({...priceForm, product_id: parseInt(e.target.value)})} placeholder="상품 ID" required className="w-full px-4 py-2 rounded-2xl border" />
          <input value={priceForm.channel_name} onChange={e => setPriceForm({...priceForm, channel_name: e.target.value, channel: e.target.value.toLowerCase().replace(/\s/g, '')})} placeholder="채널명 (예: 쿠팡 로켓배송)" required className="w-full px-4 py-2 rounded-2xl border" />
          <input type="number" value={priceForm.price} onChange={e => setPriceForm({...priceForm, price: e.target.value})} placeholder="가격 (원)" required className="w-full px-4 py-2 rounded-2xl border" />
          <input value={priceForm.affiliate_url} onChange={e => setPriceForm({...priceForm, affiliate_url: e.target.value})} placeholder="제휴 URL (쿠팡파트너스 등)" className="w-full px-4 py-2 rounded-2xl border" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={priceForm.is_coupang} onChange={e => setPriceForm({...priceForm, is_coupang: e.target.checked})} />
            🛒 쿠팡 채널
          </label>
          <button type="submit" className="w-full py-3 bg-primary-500 text-white rounded-2xl font-bold">가격 추가</button>
        </form>
      )}
    </div>
  );
}

// === 푸터 ===
function Footer() {
  return (
    <footer className="mt-12 bg-gray-900 text-gray-400 px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-2xl">📦</span>
          <span className="font-black text-white text-lg">SpacePick</span>
        </div>
        <p className="text-sm">공간 사장님을 위한 똑똑한 도매가 비교</p>
        <p className="text-xs mt-3">© 2026 SpacePick. All rights reserved.</p>
        <p className="text-[10px] mt-2 text-gray-600">
          ※ SpacePick은 쿠팡파트너스 활동을 통해 일정액의 수수료를 제공받을 수 있습니다. 정확한 정보는 구매 전 확인 바랍니다.
        </p>
      </div>
    </footer>
  );
}

// === 앱 ===
function App() {
  const [path, navigate] = useRoute();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.get('/api/auth/me').then(r => {
        if (r.user) setUser(r.user);
        else localStorage.removeItem('token');
      });
    }
  }, []);

  const onLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    navigate('/');
  };

  // 라우팅
  let page;
  if (path === '/' || path === '') page = <HomePage navigate={navigate} />;
  else if (path === '/hot') page = <HotDealPage navigate={navigate} />;
  else if (path.startsWith('/category/')) page = <CategoryPage slug={path.split('/category/')[1]} navigate={navigate} />;
  else if (path.startsWith('/product/')) page = <ProductPage id={path.split('/product/')[1]} navigate={navigate} user={user} />;
  else if (path.startsWith('/search')) page = <SearchPage navigate={navigate} />;
  else if (path === '/mypage') page = <MyPage navigate={navigate} user={user} />;
  else if (path === '/login') page = <LoginPage navigate={navigate} onLogin={setUser} />;
  else if (path === '/admin') page = <AdminPage navigate={navigate} user={user} />;
  else page = <div className="p-12 text-center"><div className="text-5xl mb-3">🤔</div>페이지를 찾을 수 없어요</div>;

  return (
    <div className="min-h-screen">
      <Header navigate={navigate} user={user} onLogout={onLogout} />
      {page}
      <Footer />
      <MobileNav navigate={navigate} currentPath={path.split('?')[0]} user={user} />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
