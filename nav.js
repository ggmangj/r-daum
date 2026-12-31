/* 부동산다움 · 오른쪽 위 ☰ 메뉴판 (모든 화면 공용)
   · 로그인 안내(카카오·네이버·구글·이메일) / 로그인 후 이름·로그아웃
   · 나의 메뉴: 관심매물 · 맞춤 제안서 받기 · 매물 내놓기 · 내 접수 목록
   · 매물 찾기: 홈 / 임대 매물지도 | 매매 매물지도 / 실거래가 | 상권 분석
   · 회원 기능(MEM)이 없는 화면(실거래가·상권 분석 등)에서는 첫 화면으로 가서 그 기능을 엶 (#login · #favs · #sell · #consult · #mine) */
(function () {
  if (window.__NAV) return; window.__NAV = 1;
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var M = function () { return window.MEM && window.MEM.me ? window.MEM : null; };
  var HOME = '/index.html';
  var PATH = location.pathname.replace(/\/$/, '/index.html');
  var cur = function (re) { return re.test(PATH) ? ' on' : ''; };
  var I = {
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    bld: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/>',
    deal: '<path d="M4 19h16"/><path d="m5 15 4-4 3 3 6-7"/>',
    area: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    sell: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    blog: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    tel: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'
  };
  var ic = function (k) { return '<span class="nvI"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + '</svg></span>'; };

  var css = document.createElement('style');
  css.textContent =
    /* 바닥글(회사 안내) 세로 여백 줄이기 — 모든 페이지 공통 */
    '.siteFoot>div:first-child{padding-top:30px!important;padding-bottom:20px!important;gap:20px 32px!important}' +
    '.siteFoot>div:first-child>div:first-child{gap:8px!important}.siteFoot span[style*="line-height: 1.8"]{line-height:1.6!important}' +
    '@media (min-width:761px){.siteFoot div[style*="gap: 10px"]{gap:5px!important}}' +
    '.siteFoot>div[style*="border-top"]{padding-top:12px!important;padding-bottom:16px!important}' +
    '.navBurger{flex:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:12px;border:1.5px solid #294652;background:#fff;color:#294652;cursor:pointer;padding:0}' +
    '.navBurger:hover{background:#F6F2EA;border-color:#BC975E}.navBurger svg{width:20px;height:20px}' +
    '#navBg{position:fixed;inset:0;z-index:1200;background:rgba(20,25,31,.45);opacity:0;pointer-events:none;transition:opacity .2s}#navBg.open{opacity:1;pointer-events:auto}' +
    '#navDr{position:fixed;top:0;right:0;bottom:0;z-index:1201;width:min(380px,92vw);background:#FBF8F2;display:flex;flex-direction:column;box-shadow:-12px 0 40px rgba(0,0,0,.22);transform:translateX(105%);transition:transform .25s ease;font-family:"Noto Sans KR",sans-serif;color:#1F2A33}' +
    '#navDr.open{transform:none}@media (prefers-reduced-motion:reduce){#navDr,#navBg{transition:none}}' +
    '#navDr .nvH{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 14px 20px;border-bottom:1px solid #EEE7DA;background:#fff}' +
    '#navDr .nvLogo{font:700 20px Georgia,"Times New Roman",serif;letter-spacing:4px;color:#294652;line-height:1;text-decoration:none}#navDr .nvLogo small{display:block;margin-top:4px;font:700 8px "Noto Sans KR",sans-serif;letter-spacing:3px;color:#BC975E}' +
    '#navDr .nvX{border:0;background:none;font-size:28px;line-height:1;color:#6B7680;cursor:pointer;padding:6px 8px;border-radius:8px}#navDr .nvX:hover{background:#F1ECE3}' +
    '#navDr .nvB{flex:1;overflow-y:auto;padding:14px 16px 18px;overscroll-behavior:contain}' +
    '.nvLogin{background:#294652;color:#fff;border-radius:16px;padding:16px}.nvLogin h4{margin:0 0 3px;font-size:16px;font-weight:800;color:#fff!important}.nvLogin p{margin:0 0 10px;font-size:12.5px;color:#C9D4D8;line-height:1.5}' +
    '.nvLb{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:42px;border-radius:10px;font:800 14px "Noto Sans KR",sans-serif;margin-top:7px;border:0;cursor:pointer}' +
    '.nvLb b{width:20px;height:20px;border-radius:5px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:900}' +
    '.nvLb.k{background:#FEE500;color:#191600}.nvLb.k b{background:#191600;color:#FEE500}.nvLb.n{background:#03C75A;color:#fff}.nvLb.n b{background:#fff;color:#03C75A}' +
    '.nvLb.g{background:#fff;color:#1F2A33}.nvLb.g b{border:1px solid #ddd;color:#4285F4}.nvLb.e{background:transparent;border:1px solid #6E8792;color:#E6EEF1;font-weight:700}' +
    '.nvMe{background:#fff;border:1px solid #E6DED0;border-radius:16px;padding:13px 14px;display:flex;align-items:center;gap:12px}' +
    '.nvAv{flex:none;width:42px;height:42px;border-radius:50%;background:#294652;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:16px}' +
    '.nvAv.kakao{background:#FEE500;color:#191600}.nvAv.naver{background:#03C75A}.nvAv.google{background:#fff;color:#4285F4;border:1px solid #ddd}' +
    '.nvMe .t{min-width:0}.nvMe .t b{display:block;font-size:15px}.nvMe .t span{display:block;font-size:12px;color:#6B7680;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.nvMe .out{margin-left:auto;flex:none;font:700 12px "Noto Sans KR",sans-serif;color:#6B7680;border:1px solid #D8D0C2;background:#fff;border-radius:8px;padding:6px 10px;cursor:pointer}' +
    '.nvG{margin:16px 0 0;font-size:12px;font-weight:800;color:#BC975E;padding:0 4px 6px}' +
    '.nvIt{display:flex;align-items:center;gap:12px;padding:9px 10px;border-radius:12px;font-weight:700;font-size:14.5px;color:#1F2A33;text-decoration:none;background:none;border:0;width:100%;text-align:left;cursor:pointer;font-family:inherit}' +
    '.nvIt:hover{background:#F1ECE3}.nvIt.on{background:#EFE8DB}' +
    '.nvI{flex:none;width:34px;height:34px;border-radius:10px;background:#F1ECE3;display:flex;align-items:center;justify-content:center;color:#294652}.nvI svg{width:18px;height:18px}' +
    '.nvIt .r{margin-left:auto;font-size:11.5px;font-weight:800;border-radius:999px;padding:2px 8px;white-space:nowrap}' +
    '.nvIt .free{background:#B8432A;color:#fff}.nvIt .cnt{background:#294652;color:#fff}.nvIt .tag{background:#FFF3DF;color:#8A4E14;border:1px solid #E5C995}' +
    '.nvIt.sell .nvI{background:#FFF3DF;color:#B8832A}' +
    '.nv2{display:grid;grid-template-columns:1fr 1fr;gap:6px}.nv2 .nvIt{border:1px solid #EEE7DA;background:#fff;font-size:13.5px;padding:8px}.nv2 .nvIt:hover{background:#F6F2EA}.nv2 .nvIt.on{background:#EFE8DB;border-color:#D9CBB0}.nv2 .w{grid-column:1/-1}' +
    '.nv2 .nvI{width:30px;height:30px}.nv2 .nvI svg{width:16px;height:16px}' +
    '#navDr .nvF{padding:12px 16px 16px;border-top:1px solid #EEE7DA;display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#fff}' +
    '.nvFb{display:flex;align-items:center;justify-content:center;gap:6px;height:46px;border-radius:11px;font:800 14px "Noto Sans KR",sans-serif;text-decoration:none;cursor:pointer;border:0}' +
    '.nvFb svg{width:16px;height:16px}.nvFb.tel{border:1.5px solid #294652;color:#294652;background:#fff}.nvFb.ask{background:#B8432A;color:#fff}' +
    'body.navOpen{overflow:hidden}' +
    '@media (max-width:760px){.navBurger{width:42px;height:42px}.siteHead .headActs .headMem,.siteHead .headActs .headIntake,.siteHead .headActs .headTel{display:none!important}}';   /* 휴대폰: 위쪽은 ☰ 하나로 (관심매물·매물 내놓기는 메뉴판, 전화는 아래 막대) */
  document.head.appendChild(css);

  /* ---------- 그리기 ---------- */
  function draw() {
    var m = M(), me = m ? m.me() : null, mgr = document.body.classList.contains('mgrMode');
    var favN = 0; try { favN = me ? (document.querySelector('.headMem b') || {}).textContent || 0 : 0; } catch (e) { }
    var who = me ? (me.name || (me.email || '').split('@')[0] || '회원') : '';
    var prov = me ? ({ kakao: '카카오', naver: '네이버', google: '구글', email: '이메일', phone: '휴대폰' }[me.prov] || '') : '';
    var top = mgr
      ? '<div class="nvMe"><div class="nvAv">직</div><div class="t"><b>매니저 모드</b><span>직원 계정으로 보는 중</span></div></div>'
      : me
        ? '<div class="nvMe"><div class="nvAv ' + esc(me.prov || '') + '">' + esc(who.slice(0, 1)) + '</div><div class="t"><b>' + esc(who) + '님</b><span>' + esc([prov ? prov + ' 로그인' : '', me.email && !/@naver\.r-daum\.com$/.test(me.email) ? me.email : (me.phone || '')].filter(Boolean).join(' · ')) + '</span></div><button type="button" class="out" data-nv="out">로그아웃</button></div>'
        : '<div class="nvLogin"><h4>간편 로그인 · 회원가입</h4><p>관심매물을 저장하고, 내 매물 접수 현황을 볼 수 있어요.</p>' +
          '<button type="button" class="nvLb k" data-nv="login" data-p="kakao"><b>K</b>카카오로 시작하기</button>' +
          '<button type="button" class="nvLb n" data-nv="login" data-p="naver"><b>N</b>네이버로 시작하기</button>' +
          '<button type="button" class="nvLb g" data-nv="login" data-p="google"><b>G</b>구글로 시작하기</button>' +
          '<button type="button" class="nvLb e" data-nv="login" data-p="email">✉ 이메일 인증코드로 시작</button></div>';
    var mine = mgr ? '' :
      '<div class="nvG">나의 메뉴</div>' +
      '<button type="button" class="nvIt" data-nv="favs">' + ic('star') + '관심매물' + (me ? '<span class="r cnt">' + esc(favN) + '</span>' : '') + '</button>' +
      '<button type="button" class="nvIt" data-nv="consult">' + ic('mail') + '맞춤 제안서 받기<span class="r free">무료</span></button>' +
      '<button type="button" class="nvIt sell" data-nv="sell">' + ic('sell') + '매물 내놓기<span class="r tag">건물주·임대인</span></button>' +
      (me ? '<button type="button" class="nvIt" data-nv="mine">' + ic('list') + '내 접수 목록</button>' : '');
    var find =
      '<div class="nvG">매물 찾기</div><div class="nv2">' +
      '<a class="nvIt w' + cur(/\/(index|gate_biz)\.html$/) + '" href="' + HOME + '#gate" data-nv="home">' + ic('home') + '홈</a>' +
      '<a class="nvIt" href="' + HOME + '#map" data-nv="rent">' + ic('map') + '임대 매물지도</a>' +
      '<a class="nvIt' + cur(/\/buildings\.html$/) + '" href="/buildings.html">' + ic('bld') + '매매 매물지도</a>' +
      '<a class="nvIt' + cur(/\/(deals|shopdeals)\.html$/) + '" href="/deals.html">' + ic('deal') + '실거래가</a>' +
      '<a class="nvIt' + cur(/\/sangkwon\.html$/) + '" href="/sangkwon.html">' + ic('area') + '상권 분석</a></div>';
    var co =
      '<div class="nvG">부동산다움</div><div class="nv2">' +
      '<a class="nvIt' + cur(/\/about\.html$/) + '" href="/about.html">' + ic('info') + '회사 소개</a>' +
      '<a class="nvIt' + cur(/\/location\.html$/) + '" href="/location.html">' + ic('pin') + '오시는 길</a>' +
      '<a class="nvIt w" href="https://blog.naver.com/airbbb" target="_blank" rel="noopener">' + ic('blog') + '네이버 블로그</a></div>';
    $('navBody').innerHTML = (me || mgr ? top + mine : top + mine) + find + co;
  }
  function build() {
    var bg = document.createElement('div'); bg.id = 'navBg'; document.body.appendChild(bg);
    var dr = document.createElement('aside'); dr.id = 'navDr'; dr.setAttribute('aria-label', '전체 메뉴'); dr.setAttribute('aria-hidden', 'true');
    dr.innerHTML = '<div class="nvH"><a class="nvLogo" href="' + HOME + '#gate">DAUM<small>REAL ESTATE</small></a><button type="button" class="nvX" aria-label="메뉴 닫기">×</button></div>' +
      '<div class="nvB" id="navBody"></div>' +
      '<div class="nvF"><a class="nvFb tel" href="tel:025551165"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + I.tel + '</svg>02-555-1165</a><button type="button" class="nvFb ask" data-nv="consult">빠른 문의 남기기</button></div>';
    document.body.appendChild(dr);
    bg.addEventListener('click', close);
    dr.querySelector('.nvX').addEventListener('click', close);
    dr.addEventListener('click', act);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dr.classList.contains('open')) close(); });
  }
  var lastFocus = null;
  function open() {
    if (!$('navDr')) build();
    draw();
    lastFocus = document.activeElement;
    $('navBg').classList.add('open'); $('navDr').classList.add('open'); $('navDr').setAttribute('aria-hidden', 'false');
    document.body.classList.add('navOpen');
    document.querySelectorAll('.navBurger').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    setTimeout(function () { var x = $('navDr').querySelector('.nvX'); if (x) x.focus(); }, 50);
  }
  function close() {
    if (!$('navDr')) return;
    $('navBg').classList.remove('open'); $('navDr').classList.remove('open'); $('navDr').setAttribute('aria-hidden', 'true');
    document.body.classList.remove('navOpen');
    document.querySelectorAll('.navBurger').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { }
  }

  /* ---------- 누르면 ---------- */
  function go(h) { location.href = HOME + h; }
  function consult() {   // 맞춤 제안서 = 빠른 문의(원하는 조건 남기기)
    var c = document.querySelector('.mBar .mBarAsk, a[href="#consult"]'), card = $('consult');
    if (card) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
      var sec = $('top'); if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(function () { var f = card.querySelector('.hcAsk'); if (f && !card.classList.contains('flip') && !card.classList.contains('flipped')) f.click(); var i = card.querySelector('input:not([type=hidden]):not([tabindex="-1"])'); if (i) setTimeout(function () { i.focus(); }, 500); }, 500);
      return;
    }
    if (c && c !== document.activeElement) { c.click(); return; }
    go('#consult');
  }
  function act(e) {
    var t = e.target.closest('[data-nv]'); if (!t) return;
    var k = t.getAttribute('data-nv'), m = M();
    if (k === 'rent' || k === 'home') {   // 같은 화면이면 그 자리로만 이동
      if (/\/(index|gate_biz)\.html$/.test(PATH) && document.getElementById(k === 'rent' ? 'map' : 'gate')) { e.preventDefault(); close(); location.hash = k === 'rent' ? '#map' : '#gate'; }
      else close();
      return;
    }
    if (k === 'about') { e.preventDefault(); close(); var ft = document.querySelector('footer.siteFoot, footer'); if (ft) ft.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }   // 회사 안내 = 아래 바닥글
    e.preventDefault(); close();
    if (k === 'consult') return consult();
    if (k === 'login') { if (m) m.login({ p: t.getAttribute('data-p') }); else go('#login-' + t.getAttribute('data-p')); return; }
    if (k === 'out') { if (m && m.out) m.out(); return; }
    if (k === 'favs') { if (m) { if (m.me()) m.favs(); else m.login(null); } else go('#favs'); return; }
    if (k === 'sell') { if (window.OWN) OWN.open(''); else go('#sell'); return; }
    if (k === 'mine') { if (window.OWN) OWN.mine(); else go('#mine'); return; }
  }

  /* ---------- ☰ 버튼 넣기 ---------- */
  function mount() {
    var row = document.querySelector('.siteHead .headRow') || document.querySelector('.headRow');
    if (!row || row.querySelector('.navBurger')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'navBurger'; b.setAttribute('aria-label', '전체 메뉴 열기'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'navDr');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    b.addEventListener('click', open);
    var acts = row.querySelector('.headActs');
    if (acts) acts.appendChild(b); else row.appendChild(b);
  }
  /* 다른 화면에서 넘어온 요청 (#login-kakao · #favs · #mine) — 첫 화면에서 처리 */
  function hashGo() {
    var h = location.hash, m = M(); if (!m) return;
    var lg = /^#login(?:-(kakao|naver|google|email))?$/.exec(h);
    if (!lg && h !== '#favs' && h !== '#mine') return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    m.ready().then(function () {
      if (lg) { if (!m.me()) m.login({ p: lg[1] || '' }); return; }
      if (h === '#favs') { if (m.me()) m.favs(); else m.login(null); return; }
      if (h === '#mine' && window.OWN) OWN.mine();
    });
  }
  function boot() { mount(); setTimeout(hashGo, 400); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.NAV = { open: open, close: close };
})();
