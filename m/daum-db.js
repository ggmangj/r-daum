/* 다움 매물 리스트 (새 주소 r-daum.com/m) — 데이터베이스 연결 층
 * 기존 매물 리스트 화면(google.script.run 방식)을 그대로 쓰면서,
 *  - 로그인·목록 읽기 등은 데이터베이스(Supabase)에 직접
 *  - 사진·드라이브·바깥 자료 등은 GAS(「다움 매물 리스트」 웹앱)에 Supabase 로그인표를 붙여 맡김 */
(function () {
  'use strict';
  var CFG = window.DAUM_CFG || {};
  if (!CFG.url || !CFG.key || !CFG.gas || !window.supabase) { document.addEventListener('DOMContentLoaded', function () { document.body.insertAdjacentHTML('afterbegin', '<div style="padding:14px;background:#fde;color:#900;font:15px sans-serif">설정(config.js)이 비어 있거나 데이터베이스 도구를 불러오지 못했습니다.</div>'); }); return; }
  var sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'daum-m-auth' } });
  window.__sb = sb;
  var MAIL = '@staff.r-daum.com';
  // 브리핑 새 창 (?brief=…)
  try { var qb = new URLSearchParams(location.search).get('brief'); if (qb && /^[0-9a-z]{4,16}$/.test(qb)) window.__BR = qb; } catch (e) { }

  /* ⏱ 시험판 시간 기록: 페이지를 연 순간부터 몇 초에 시작해서 몇 초 걸렸는지 (화면 오른쪽 아래 「⏱」) */
  var TL = []; window.__TL = TL;
  function tl(label, p) { var a = performance.now(), o = { k: label, a: a, b: 0 }; TL.push(o); var done = function () { o.b = performance.now(); tlPaint(); }; p.then(done, function () { o.err = 1; done(); }); return p; }
  function tlPaint() {
    var el = document.getElementById('tlBox'); if (!el || el.dataset.open !== '1') return;
    var f = function (x) { return (x / 1000).toFixed(1); };
    el.querySelector('pre').textContent = TL.slice().sort(function (x, y) { return x.a - y.a; }).map(function (o) {
      return (f(o.a) + '초').padStart(6) + ' 시작 · ' + (o.b ? (f(o.b - o.a) + '초').padStart(5) : ' 진행중') + (o.err ? ' ✗' : '  ') + ' ' + o.k; }).join('\n') +
      '\n\n화면 첫 표시(목록 그리기 끝): ' + (window.__TL_LIST ? f(window.__TL_LIST) + '초' : '아직');
  }
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.createElement('div'); b.id = 'tlBox'; b.dataset.open = '0';
    b.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:100000;font:12px/1.45 monospace;background:#1d2a30;color:#e8eef0;border-radius:10px;max-height:60vh;overflow:auto;box-shadow:0 4px 18px #0005';
    b.innerHTML = '<div style="position:sticky;top:0;background:#1d2a30;padding:5px 10px;cursor:pointer;font-family:sans-serif;display:flex;justify-content:space-between;gap:14px"><span>⏱ 시간 기록</span><span data-x style="display:none;font-weight:bold">× 닫기</span></div><pre style="margin:0;padding:0 10px 10px;display:none;white-space:pre"></pre>';
    b.firstChild.onclick = function () { var o = b.dataset.open === '1'; b.dataset.open = o ? '0' : '1'; b.querySelector('pre').style.display = o ? 'none' : 'block'; b.querySelector('[data-x]').style.display = o ? 'none' : ''; tlPaint(); };   // 제목줄은 위에 고정 → 내려도 닫을 수 있음
    document.body.appendChild(b);
    b.style.display = 'none'; setInterval(function () { try { b.style.display = typeof ME !== 'undefined' && ME && ME.owner ? '' : 'none'; } catch (e) { } }, 2000);   // ⏱ 시간 기록은 최고관리자에게만
    // 목록 표가 처음 그려지는 순간 기록
    var mo = new MutationObserver(function () { var t = document.querySelector('#t tbody tr td:not(.empty)'); if (t && !window.__TL_LIST) { window.__TL_LIST = performance.now(); tlPaint(); mo.disconnect(); } });
    mo.observe(document.body, { subtree: true, childList: true });
  });

  async function jwt() { var r = await sb.auth.getSession(); if (!r.data || !r.data.session) throw new Error('LOGIN_REQUIRED'); return r.data.session.access_token; }
  async function gas(fn, args) {
    var t = await jwt();
    if (/photo/i.test(fn) && fn !== 'photoIndex' && fn !== 'photoData') phxP = null;   // 사진을 바꾸면 사진 목록 다시 받기
    var res = await fetch(CFG.gas, { method: 'POST', body: JSON.stringify({ a: 'run', fn: fn, args: ['sb:' + t].concat((args || []).slice(1)) }) });
    var j; try { j = await res.json(); } catch (e) { throw new Error('매니저 서버 응답을 읽지 못했습니다 (' + res.status + ')'); }
    if (!j || !j.ok) throw new Error((j && j.error) || '매니저 서버 오류');
    return j.r;
  }
  var MYID = '';
  var MYNAME = '';
  function prof(p) { MYID = String(p.id || '').trim().toLowerCase(); MYNAME = p.name || p.id || ''; return { id: p.id, name: p.name || p.id, owner: !!p.owner, admin: !!p.admin, del: !!p.del, sch: !!p.sch, memo: !!p.memo, all: true, dw: !!p.dw, gc: !!p.gc, must: !!p.must, tel: p.tel || '' }; }
  function devNow() { try { return { d: typeof devId === 'function' ? devId() : '', i: typeof devInfo === 'function' ? devInfo() : '' }; } catch (e) { return { d: '', i: '' }; } }
  async function bind(dev, info) {
    var r = await sb.rpc('bind_device', { p_dev: dev, p_info: info || '' });
    if (r.error) throw new Error(r.error.message);
    var p = r.data || {};
    if (!p.ok) {
      if (p.why === 'device') throw new Error('등록되지 않은 PC입니다. 관리자에게 이 PC 승인을 요청하세요 (기기번호 ' + String(dev).slice(0, 8) + ')');
      throw new Error('직원 계정을 찾지 못했습니다. 관리자에게 문의하세요');
    }
    return p;
  }

  /* ── 시트 탭 ↔ 데이터베이스 창구 (칸 이름·순서는 시트와 같게) ── */
  var dot = function (s, end) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? m[1] + '. ' + (+m[2]) + '. ' + (+m[3]) + (end ? '.' : '') : String(s || ''); };
  var FMT = { dot: function (v) { return dot(v); }, 'dot.': function (v) { return dot(v, 1); }, b: function (v) { return v === true ? 'TRUE' : v === false ? 'FALSE' : ''; } };
  var val = function (v, f) { if (v == null) return ''; return f && FMT[f] ? FMT[f](v) : String(v); };
  var TABS = {
    '[임대]상가/사무실': { v: 'v_rent', c: [['상태', 'status'], ['출처', 'source'], ['날짜', 'listed_on', 'dot'], ['광고', 'ad'], ['구', 'gu'], ['동', 'dong'], ['지번', 'jibun'], ['건물명', 'building'], ['층', 'floor'], ['전용', 'area_text'], ['보증금', 'deposit_text'], ['월세', 'rent_text'], ['관리비', 'mgmt_text'], ['권리금', 'premium'], ['주차', 'parking'], ['엘베', 'elevator'], ['연락처', 'contact'], ['방향', 'direction'], ['입주가능일', 'move_in'], ['화장실', 'toilet'], ['역거리', 'station'], ['중개사메모', 'memo'], ['키워드', 'keywords'], ['등록자', 'registrant'], ['호수', 'unit_no'], ['종류', 'kind'], ['대장층', 'ledger_floor'], ['최초등록', 'first_listed']] },
    '공클(미확인)': { v: 'v_extra_rent', c: [['공실번호', 'gk_no'], ['노출', 'exposed', 'b'], ['상태', 'status'], ['구', 'gu'], ['동', 'dong'], ['지번', 'jibun'], ['층', 'floor'], ['총층', 'total_floors'], ['종류', 'kind'], ['거래', 'deal'], ['보증금(만)', 'deposit_man'], ['월세(만)', 'rent_man'], ['관리비(만)', 'mgmt_man'], ['전용㎡', 'area_m2'], ['공급㎡', 'supply_m2'], ['엘베', 'elevator'], ['주차', 'parking'], ['사용승인년', 'built_year'], ['권리금', 'premium'], ['등록일', 'listed_on'], ['건물·호', 'unit_desc'], ['위도', 'lat'], ['경도', 'lng'], ['처음 받은 날', 'first_seen'], ['마지막 받은 날', 'last_seen'], ['입주가능일', 'move_in'], ['관리비 상세', 'mgmt_detail'], ['구조형태', 'structure'], ['룸/욕실', 'rooms'], ['옵션', 'options'], ['용도', 'usage'], ['권장업종', 'rec_biz'], ['제한업종', 'ban_biz'], ['임대기간', 'lease_term'], ['특이사항', 'notes'], ['사용승인일', 'approval_date'], ['최종확인일', 'checked_on'], ['상세 받은 날', 'detail_on']] },
    '공클(매매)': { v: 'v_extra_sale', c: [['공클번호', 'gk_no'], ['광고금지', 'ad_banned'], ['노출', 'exposed', 'b'], ['상태', 'status'], ['우리매물', 'ours'], ['구', 'gu'], ['동', 'dong'], ['지번', 'jibun'], ['건물명', 'building'], ['매매가(만)', 'price_man'], ['대지㎡', 'land_m2'], ['대지평', 'land_py'], ['연면적㎡', 'floor_area_m2'], ['연면적평', 'floor_area_py'], ['대지평당(만)', 'land_py_price'], ['연면적평당(만)', 'floor_py_price'], ['규모', 'scale'], ['준공', 'built_year'], ['용도지역', 'zoning'], ['건폐율', 'bcr'], ['용적률', 'far'], ['보증금(만)', 'deposit_man'], ['월세(만)', 'rent_man'], ['수익률(%)', 'yield_pct'], ['주차', 'parking'], ['엘베', 'elevator'], ['특징', 'features'], ['등록일', 'listed_on'], ['확인일', 'checked_on'], ['이전가격(만)', 'prev_price_man'], ['처음 받은 날', 'first_seen'], ['마지막 받은 날', 'last_seen'], ['상세', 'detail']] },
    '[매매]상가/사무실/건물': { v: 'v_sale', c: [['진행', 'status'], ['등록일', 'listed_on', 'dot.'], ['매물종류', 'kind'], ['시도', 'sido'], ['구시', 'gu'], ['동', 'dong'], ['번지', 'jibun'], ['상세주소', 'addr_detail'], ['전용면적', 'excl_area_text'], ['계약면적', 'contract_area_text'], ['대지면적', 'land_area_text'], ['건축면적', 'bldg_area_text'], ['연면적', 'floor_area_text'], ['매매가', 'price_text'], ['연락처', 'contact'], ['중개사메모', 'memo'], ['노출', 'ad'], ['건물명', 'building'], ['층', 'floor'], ['호수', 'unit_no'], ['출처', 'source'], ['등록자', 'registrant'], ['최초등록', 'first_listed']] },
    '[매매]주거': { v: 'v_home_sale', c: [['등록일', 'listed_on', 'dot'], ['매물종류', 'kind'], ['소재지', 'location'], ['번지', 'jibun'], ['상세주소', 'addr_detail'], ['단지명', 'complex'], ['전용면적', 'excl_area_text'], ['공급면적', 'supply_area_text'], ['계약면적', 'contract_area_text'], ['대지면적', 'land_area_text'], ['연면적', 'floor_area_text'], ['거래종류', 'deal'], ['매매가', 'price_text'], ['전세가', 'jeonse_text'], ['월세보증금', 'deposit_text'], ['월세가', 'rent_text'], ['진행상황', 'status'], ['휴대폰번호', 'phone'], ['중개사메모', 'memo']] }
  };
  window.__TABS = TABS;
  async function allRows(view, cols) {
    var tie = /^v_(rent|sale|home_sale)$/.test(view), ord = function (q) { q = q.order('sheet_row', { nullsFirst: false }); return tie ? q.order('row_id') : q; };   // 새로 추가한 줄(시트 번호 없음)은 등록 순서대로 맨 뒤 — 홈페이지와 같은 순서
    var sel = cols.join(','), first = await ord(sb.from(view).select(sel, { count: 'exact' })).range(0, 999);
    if (first.error) throw new Error(first.error.message);
    var rows = first.data || [], n = first.count || 0, ps = [];
    for (var s = 1000; s < n; s += 1000) ps.push(ord(sb.from(view).select(sel)).range(s, s + 999));
    (await Promise.all(ps)).forEach(function (r) { if (r.error) throw new Error(r.error.message); rows = rows.concat(r.data || []); });
    return rows;
  }
  async function tabAoa(nm) {
    var T = TABS[String(nm).trim()], cols = T.c.map(function (x) { return x[1]; }).concat(['sheet_row']);
    var rows = await tl('  └ 표 ' + String(nm).trim(), allRows(T.v, cols));
    return { name: nm, aoa: [T.c.map(function (x) { return x[0]; })].concat(rows.map(function (r) { return T.c.map(function (x) { return val(r[x[1]], x[2]); }); })) };
  }

  // 작은 탭(전면 유리문 광고 중 · [임대]주거 · 임차 희망 · 임대/매도 희망): sheet_tabs에 「행 번호 + 칸 값」으로 보관 → 시트 모양 그대로
  async function genAoa(nm) {
    var tries = [String(nm), String(nm).trim()].filter(function (x, i, a) { return a.indexOf(x) === i; }), rows = [];
    for (var i = 0; i < tries.length && !rows.length; i++) {
      var r = await sb.from('v_tabs').select('row_no,cells').eq('tab', tries[i]).order('row_no').range(0, 4999);
      if (r.error) throw new Error(r.error.message); rows = r.data || [];
    }
    if (!rows.length) return null;   // 데이터베이스에 없는 탭 → 매니저 서버(GAS)에서
    var w = rows.reduce(function (a, x) { return Math.max(a, (x.cells || []).length); }, 0), out = [], last = 0;
    rows.forEach(function (x) { while (last + 1 < x.row_no && out.length) { out.push(new Array(w).fill('')); last++; } var c = (x.cells || []).slice(); while (c.length < w) c.push(''); out.push(c); last = x.row_no; });
    return { name: nm, aoa: out };
  }

  /* ── 저장: 데이터베이스에서 고칠 줄 찾기 (매물 리스트 서버와 같은 비교 규칙) ── */
  var nv = function (x) { x = String(x == null ? '' : x).trim(); var d = /^(\d{4})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})\s*[.일]?$/.exec(x); if (d) return d[1] + '-' + (+d[2]) + '-' + (+d[3]);
    var e = /^(-?[\d,]+(?:\.\d+)?)\s*억\s*(?:([\d,]+)\s*만?)?$/.exec(x); if (e) return String(Math.round(parseFloat(e[1].replace(/,/g, '')) * 10000 + (e[2] ? parseFloat(e[2].replace(/,/g, '')) : 0)));
    var u = /^(-?[\d,]+(?:\.\d+)?)\s*(만|만원|원|㎡|평)?$/.exec(x); return u ? String(+u[1].replace(/,/g, '')) : x.replace(/\s+/g, ''); };
  var PK = function (T) { return /^v_extra/.test(T.v) ? 'gk_no' : 'row_id'; };
  var KEYS = { gu: 1, dong: 1, jibun: 1, floor: 1, unit_no: 1, location: 1 };
  async function findRows(T, oldArr) {
    var cols = T.c.map(function (x) { return x[1]; }), pk = PK(T), sel = cols.concat(pk === 'row_id' ? ['row_id'] : []).filter(function (x, i, a) { return a.indexOf(x) === i; });
    var iD = cols.indexOf('dong'), iJ = cols.indexOf('jibun'), iL = cols.indexOf('location'), q = sb.from(T.v).select(sel.join(','));
    if (iD >= 0 && oldArr[iD]) q = q.eq('dong', String(oldArr[iD]).trim()); else if (iL >= 0 && oldArr[iL]) q = q.eq('location', String(oldArr[iL]).trim());
    if (iJ >= 0 && oldArr[iJ]) q = q.eq('jibun', String(oldArr[iJ]).trim());
    var r = await q.range(0, 499); if (r.error) throw new Error(r.error.message);
    return { rows: r.data || [], cols: cols, pk: pk };
  }
  function pickRow(F, T, oldArr, used) {
    var disp = function (row, i) { return val(row[F.cols[i]], T.c[i][2]); }, best = null, bestN = 99, tie = false;
    for (var a = 0; a < F.rows.length; a++) { var row = F.rows[a]; if (used[row[F.pk]]) continue; var ok = true;
      for (var i = 0; i < F.cols.length; i++) { if (F.cols[i] === 'contact' || F.cols[i] === 'phone') continue; if (nv(disp(row, i)) !== nv(oldArr[i])) { ok = false; break; } }
      if (ok) return row; }
    for (var b = 0; b < F.rows.length; b++) { var rw = F.rows[b]; if (used[rw[F.pk]]) continue;
      if (!F.cols.every(function (c, i) { return !KEYS[c] || nv(disp(rw, i)) === nv(oldArr[i]); })) continue;
      var n = 0; for (var j = 0; j < F.cols.length; j++) if (nv(disp(rw, j)) !== nv(oldArr[j])) n++;
      if (n < bestN) { best = rw; bestN = n; tie = false; } else if (n === bestN) tie = true; }
    return best && !tie && bestN <= 4 ? best : null;
  }
  // 시트 저장(saveOps)과 같은 내용을 데이터베이스(save_tab)에도 — 시험 기간용. 전환하는 날 시트 저장을 빼고 이것만 남김
  async function dbSave(payload, res) {
    var bad = {}; ((res && res.sheets) || []).forEach(function (s) { (s.failed || []).concat(s.conflicts || []).forEach(function (f) { bad[s.name + '|' + f.k] = 1; }); });
    var out = [];
    for (var a = 0; a < ((payload && payload.sheets) || []).length; a++) {
      var sp = payload.sheets[a], T = TABS[String(sp.name).trim()]; if (!T) continue;
      var items = [], used = {}, obj = function (arr) { var o = {}; T.c.forEach(function (x, i) { o[x[1]] = arr && arr[i] != null ? String(arr[i]) : ''; }); return o; };
      for (var b = 0; b < (sp.ops || []).length; b++) {
        var op = sp.ops[b]; if (bad[sp.name + '|' + op.k]) continue;
        if (op.op === 'add') { items.push({ k: op.k, op: 'add', neu: obj(op.neu) }); continue; }
        var F = await findRows(T, op.old || []), row = pickRow(F, T, op.old || [], used); if (!row) continue;   // 못 찾으면 5분 자동 복사가 맞춰 줌
        used[row[F.pk]] = 1; items.push({ k: op.k, op: op.op, id: String(row[F.pk]), old: obj(op.old), neu: op.op === 'upd' ? obj(op.neu) : undefined });
      }
      if (items.length) { var r = await sb.rpc('save_tab', { p_sheet: String(sp.name).trim(), p_items: items }); if (r.error) throw new Error(r.error.message); out.push(r.data); }
    }
    return out;
  }
  window.__dbSave = dbSave;

  /* 전환 후(config.js에 live: true): 데이터베이스가 원본 — 매물 5개 탭은 데이터베이스에만 저장, 나머지 작은 탭은 예전처럼 매니저 서버로
     돌려주는 모양은 예전 시트 저장(saveOps)과 같음 → 화면 코드(충돌 안내 등)는 그대로 */
  var MISS = '원래 줄을 찾지 못함 (다른 직원이 지웠거나 위치·층을 바꿈)';
  async function curRow(T, id) {
    var cols = T.c.map(function (x) { return x[1]; }), pk = PK(T);
    var r = await sb.from(T.v).select(cols.join(',')).eq(pk, id).range(0, 0); if (r.error || !r.data || !r.data[0]) return null;
    return T.c.map(function (x) { return val(r.data[0][x[1]], x[2]); });
  }
  /* 저장 직후 시트 사본·홈페이지에 바로 반영 (1.5초 모아서 한 번) */
  var mirT = null, mirTabs = {};
  function mirrorSoon(tok, tabs) {
    if (!CFG.live) return; (tabs || []).forEach(function (t) { mirTabs[t] = 1; }); clearTimeout(mirT);
    mirT = setTimeout(function () { var t = Object.keys(mirTabs); mirTabs = {}; gas('mirrorNow', [tok, t]).catch(function (e) { console.warn('시트 사본 바로 반영 실패 (5분 자동 복사로 반영됨)', e); }); }, 1500);
  }
  /* 동·지번·층을 고쳐 매물번호가 바뀐 줄 → 예전 번호: 새 번호 (사진·즐겨찾기 옮기기, 예전 시트 저장과 같은 규칙) */
  function keyMoves(payload, out) {
    var mv = {}, bad = {}; (out.sheets || []).forEach(function (s) { (s.failed || []).concat(s.conflicts || []).forEach(function (f) { bad[s.name + '|' + f.k] = 1; }); });
    if (typeof hidOf !== 'function') return mv;
    ((payload && payload.sheets) || []).forEach(function (sp) {
      var T = TABS[String(sp.name).trim()]; if (!T) return; var H = T.c.map(function (x) { return x[0]; }), g = H.indexOf('구'), d = H.indexOf('동'), j = H.indexOf('지번'), f = H.indexOf('층');
      if (d < 0 || j < 0 || f < 0) return;
      var key = function (v) { v = (v || []).map(function (x) { return x == null ? '' : String(x); }); return hidOf(g >= 0 ? v[g] : '', v[d].replace(/\s+/g, ''), v[j], v[f]); };
      (sp.ops || []).forEach(function (o) { if (o.op !== 'upd' || bad[sp.name + '|' + o.k] || !o.old || !o.neu) return; var a = key(o.old), b = key(o.neu); if (a !== b) mv[a] = b; });
    });
    return mv;
  }
  function isSmall(nm) { nm = String(nm || '').trim(); return /전면\s*유리문/.test(nm) || nm === '[임대]주거' || nm === '임차 희망' || nm === '임대/매도 희망'; }
  async function dbSaveLive(tok, payload) {
    var out = { ok: true, ver: 'v4', sheets: [] }, rest = [];
    for (var a = 0; a < ((payload && payload.sheets) || []).length; a++) {
      var sp = payload.sheets[a], nm = String(sp.name).trim(), T = TABS[nm];
      if (!T && isSmall(nm)) {   // 작은 탭: 데이터베이스(sheet_tabs)에 칸별 충돌 검사와 함께
        var rs = await sb.rpc('small_tab_save', { p_tab: sp.name, p_items: (sp.ops || []).map(function (op) { return { k: op.k, op: op.op, old: op.old || [], neu: op.neu || [] }; }) });
        if (rs.error && /SMALL_OFF/.test(rs.error.message)) { rest.push(sp); continue; }   // 작은 탭 전환 전: 예전처럼 시트에
        if (rs.error) throw new Error(rs.error.message);
        out.sheets.push({ name: sp.name, failed: (rs.data && rs.data.failed) || [], conflicts: (rs.data && rs.data.conflicts) || [] }); continue;
      }
      if (!T) { rest.push(sp); continue; }
      var items = [], miss = [], ids = {}, used = {}, obj = function (arr) { var o = {}; T.c.forEach(function (x, i) { o[x[1]] = arr && arr[i] != null ? String(arr[i]) : ''; }); return o; };
      for (var b = 0; b < (sp.ops || []).length; b++) {
        var op = sp.ops[b];
        if (op.op === 'add') { items.push({ k: op.k, op: 'add', neu: obj(op.neu) }); continue; }
        var F = await findRows(T, op.old || []), row = pickRow(F, T, op.old || [], used);
        if (!row) { miss.push({ k: op.k, why: MISS }); continue; }
        used[row[F.pk]] = 1; ids[op.k] = String(row[F.pk]);
        items.push({ k: op.k, op: op.op, id: String(row[F.pk]), old: obj(op.old), neu: op.op === 'upd' ? obj(op.neu) : undefined });
      }
      var res = { failed: [], conflicts: [] };
      if (items.length) { var r = await sb.rpc('save_tab', { p_sheet: nm, p_items: items }); if (r.error) throw new Error(r.error.message); res = r.data || res; }
      var cf = [];
      for (var c = 0; c < (res.conflicts || []).length; c++) {
        var x = res.conflicts[c], ix = function (col) { for (var i = 0; i < T.c.length; i++) if (T.c[i][1] === col) return i; return -1; };
        cf.push({ k: x.k, cols: (x.cols || []).map(function (y) { return { c: ix(y.col), h: y.h, now: y.now, mine: y.mine }; }).filter(function (y) { return y.c >= 0; }), row: ids[x.k] ? await curRow(T, ids[x.k]) : null });
      }
      out.sheets.push({ name: sp.name, failed: miss.concat(res.failed || []), conflicts: cf });
    }
    if (rest.length) { var g = await tl('  └ GAS saveOps (작은 탭)', gas('saveOps', [tok, { sheets: rest }])); if (g && !g.ok) throw new Error(g.error || '저장 실패'); out.sheets = out.sheets.concat((g && g.sheets) || []); }
    try { var v = await dbVer(); if (v.ver) out.v = v.ver; } catch (e) { }
    mirrorSoon(tok, ((payload && payload.sheets) || []).map(function (sp) { return String(sp.name).trim(); }).filter(function (n) { return TABS[n] || isSmall(n); }));
    try { var mv = keyMoves(payload, out); if (Object.keys(mv).length) gas('keyMove', [tok, mv]).catch(function (e) { console.warn('사진·즐겨찾기 번호 옮기기 실패', e); }); } catch (e) { }
    return out;
  }

  /* ── 최신 버전 번호 (데이터베이스) ── */
  async function dbVer() { var r = await sb.rpc('get_version'); if (r.error) throw new Error(r.error.message); return r.data || {}; }

  /* ── 즐겨찾기: 데이터베이스에서 바로 읽고 고침. 시험 기간엔 시트(홈페이지 매니저 모드가 읽음)에도 순서대로 따라 저장 ── */
  var bgQ = Promise.resolve();   // 시트 따라 저장은 한 줄로 차례대로 (순서가 뒤바뀌지 않게)
  function sheetLater(label, fn, args, failMsg) {
    bgQ = bgQ.then(function () { return tl('  └ 시트에도 ' + label + ' 저장', gas(fn, args)); }).catch(function (e) {
      console.warn(label + ' 시트 저장 실패 (데이터베이스엔 저장됨)', e);
      if (failMsg) try { if (typeof msg === 'function') msg(failMsg + ' (' + (e && e.message || e) + ')', 1); } catch (x) { }
    });
  }
  function favSheet(fn, args) { if (!CFG.live) sheetLater('즐겨찾기', fn, args); else mirrorSoon(args[0], ['fav']); }   // 전환 후: 시트 즐겨찾기는 데이터베이스가 5분마다 복사
  function sheetLaterDo(label, job, failMsg) {
    bgQ = bgQ.then(function () { return tl('  └ 시트에도 ' + label + ' 저장', job()); }).catch(function (e) {
      console.warn(label + ' 시트 저장 실패 (데이터베이스엔 저장됨)', e);
      if (failMsg) try { if (typeof msg === 'function') msg(failMsg + ' (' + (e && e.message || e) + ')', 1); } catch (x) { }
    });
  }

  /* ── 사진 목록은 아직 드라이브(GAS) — 사진 개수도 같은 한 번의 호출로 (예전엔 두 번 물어봄) ── */
  var phxP = null, phxAt = 0;
  async function phxDb() {   // 전환 후: 사진 목록 데이터베이스 (photo_sets) — 매물번호 → 사진 ID 순서
    var out = {}, from = 0;
    for (;;) { var r = await sb.from('photo_sets').select('listing_key,fids').range(from, from + 999); if (r.error) throw new Error(r.error.message);
      (r.data || []).forEach(function (x) { if (x.fids && x.fids.length) out[String(x.listing_key).toUpperCase()] = x.fids; }); if (!r.data || r.data.length < 1000) break; from += 1000; }
    if (!Object.keys(out).length) throw new Error('사진 목록이 비어 있음');   // 아직 dbPhotoSeed 전이면 매니저 서버에서
    return out;
  }
  function phxIndex(tok) {
    if (!phxP || Date.now() - phxAt > 20000) { phxAt = Date.now(); phxP = (CFG.live ? tl('  └ 사진 목록 (데이터베이스)', phxDb()).catch(function () { return gas('photoIndex', [tok]); }) : gas('photoIndex', [tok])).catch(function (e) { phxP = null; throw e; }); }
    return phxP;
  }
  /* ── 추천 매물·병의원 지도 분리: 데이터베이스에서 읽음. 방금 바꾼 건 자동 복사 전까지 화면에 기억 ── */
  var META_NEW = { feats: null, seps: null, at: 0 }, LASTMETA = { feats: {}, seps: {} }, FCMEM = {};
  function metaNow(k) { return Object.assign({}, (Date.now() - META_NEW.at < 6 * 60e3 && META_NEW[k]) || LASTMETA[k] || {}); }
  async function featSeps() {
    var r = await sb.from('v_tabs').select('tab,is_header,cells').in('tab', ['홈페이지 추천', '빌딩 추천', '병의원 지도 분리']).range(0, 4999);
    if (r.error) throw new Error(r.error.message);
    var feats = {}, seps = {}, on = /^(TRUE|O|Y|V|1)$/i;
    (r.data || []).forEach(function (x) { if (x.is_header) return; var c = x.cells || [];
      if (x.tab === '병의원 지도 분리') { var id = String(c[0] || '').trim().toUpperCase(), lb = String(c[1] || '').trim(); if (id) seps[id] = 1; if (lb) seps[lb] = 1; }
      else { var k = String(c[2] || '').trim().toUpperCase(); if (k && on.test(String(c[0] || '').trim())) feats[k] = 1; } });
    var fresh = Date.now() - META_NEW.at < 6 * 60e3;
    return { feats: fresh && META_NEW.feats || feats, seps: fresh && META_NEW.seps || seps };
  }

  /* ── 등록 PC: 데이터베이스 목록 (시험판에서 새로 로그인한 PC도 보임). 승인·차단은 시트에도 따라 저장 ── */
  var DEVMAP = [];
  async function devList() {
    var r = await Promise.all([sb.rpc('dev_list'), sb.rpc('staff_names')]);
    if (r[0].error) throw new Error(r[0].error.message);
    var N = {}; ((r[1] && r[1].data) || []).forEach(function (x) { if (x && typeof x === 'object') N[String(x.id || x.user_id || '').toLowerCase()] = x.name; });
    DEVMAP = r[0].data || [];
    return DEVMAP.map(function (d, i) { return { row: i + 1, id: d.user_id, name: N[d.user_id] || d.user_id, code: String(d.dev || '').slice(0, 6).toUpperCase(), info: d.info || '', at: d.requested || '', st: d.status || '대기', done: d.decided || '', memo: d.memo || '' }; });
  }
  async function favList() { var r = await sb.from('favorites').select('listing_key').order('row_id'); if (r.error) throw new Error(r.error.message); var seen = {}; return (r.data || []).map(function (x) { return String(x.listing_key || '').trim(); }).filter(function (k) { if (!k || seen[k]) return false; seen[k] = 1; return true; }); }
  function kst() { var d = new Date(Date.now() + 9 * 3600e3); return d.toISOString().slice(0, 19).replace('T', ' '); }

  /* ── 일정·계약 관리·반복 알림: 데이터베이스에서 바로 읽고 저장, 시트에도 뒤에서 따라 저장 ── */
  var SCH = { '계약 관리': { k: ["id", "status", "deal", "hid", "title", "lessor", "lessee", "cDate", "cAmt", "cDone", "m1Date", "m1Amt", "m1Done", "m2Date", "m2Amt", "m2Done", "m3Date", "m3Amt", "m3Done", "bDate", "bAmt", "bDone", "aFee", "aDisc", "aFinal", "aVat", "aDue", "aPaid", "aProof", "bFee", "bDisc", "bFinal", "bVat", "bDue", "bPaid", "bProof", "memo", "upd", "addr", "part", "area", "price", "rent", "mgmt", "vatNote", "start", "end", "special", "docId", "docName", "br1", "br1Sub", "br2", "br2Sub", "docs", "kind", "rfStart", "rfEnd", "mgStart", "pDate", "pAmt", "pDone", "krFrom", "krTo", "krAmt", "krCDate", "krCAmt", "krCDone", "krBDate", "krBAmt", "krBDone", "krM1Date", "krM1Amt", "krM1Done", "krM2Date", "krM2Amt", "krM2Done", "krM3Date", "krM3Amt", "krM3Done", "krNone"], p: 'C', f: 'Contract' }, '일정': { k: ["id", "date", "time", "cat", "title", "memo", "done", "upd"], p: 'E', f: 'Event' }, '반복 알림': { k: ["id", "title", "rep", "dow", "day", "mon", "desc", "on", "carry", "upd"], p: 'R', f: 'Remind' } };
  function kstFmt(f) { var d = new Date(Date.now() + 9 * 3600e3), z = function (n) { return ('0' + n).slice(-2); };
    var y = d.getUTCFullYear(), M = z(d.getUTCMonth() + 1), D = z(d.getUTCDate()), h = z(d.getUTCHours()), m = z(d.getUTCMinutes()), sc = z(d.getUTCSeconds());
    return f === 'id' ? String(y).slice(2) + M + D + h + m + sc : y + '-' + M + '-' + D + ' ' + h + ':' + m; }
  async function schRead() {
    var names = Object.keys(SCH), rows = [], from = 0;
    for (;;) { var r = await sb.from('v_tabs').select('tab,row_no,is_header,cells').in('tab', names).order('tab').order('row_no').range(from, from + 999);
      if (r.error) throw new Error(r.error.message); rows = rows.concat(r.data || []); if (!r.data || r.data.length < 1000) break; from += 1000; }
    var by = {}; rows.forEach(function (x) { (by[x.tab] = by[x.tab] || []).push(x); });
    if (!by['계약 관리'] || !by['일정']) return null;   // 아직 데이터베이스에 없음 → 매니저 서버에서
    var obj = function (tab) { var K = SCH[tab].k; return (by[tab] || []).filter(function (x) { return !x.is_header; }).map(function (x) {
      var o = {}; K.forEach(function (k, i) { var v = x.cells && x.cells[i]; o[k] = v == null ? '' : String(v); }); return o; }).filter(function (o) { return o.id; }); };
    return { contracts: obj('계약 관리'), events: obj('일정'), rems: obj('반복 알림') };
  }
  function schSave(tab, del) {
    var S = SCH[tab];
    return async function (tok, o) {
      if (del) { var id = String(o || '').trim(); var r0 = await sb.rpc('sch_save', { p_tab: tab, p_cells: [id], p_del: true }); if (r0.error) throw new Error(r0.error.message);
        sheetLater(tab, 'delete' + S.f, [tok, id], '시트에서 ' + tab + ' 삭제를 못 했습니다. 다시 지워 주세요'); return { ok: true }; }
      o = Object.assign({}, o || {}); if (!o.id) o.id = S.p + kstFmt('id') + Math.floor(Math.random() * 90 + 10);
      o.upd = kstFmt();
      var cells = S.k.map(function (k) { var v = o[k]; return v === true ? 'O' : v === false || v == null ? '' : String(v); });
      var r = await sb.rpc('sch_save', { p_tab: tab, p_cells: cells, p_del: false }); if (r.error) throw new Error(r.error.message);
      sheetLater(tab, 'save' + S.f, [tok, o], '시트에 ' + tab + ' 저장을 못 했습니다. 한 번 더 저장해 주세요');
      return { ok: true, id: o.id, upd: o.upd };
    };
  }

  /* ── 데이터베이스가 직접 하는 일 ── */
  var DB = {
    login: async function (id, pw, dev, info) {
      id = String(id || '').trim().toLowerCase(); pw = String(pw || '').trim();   // 복사할 때 딸려 온 앞뒤 빈칸 제거
      if (!id || !pw) throw new Error('아이디와 비밀번호를 입력해 주세요');
      var r;
      try { r = await sb.auth.signInWithPassword({ email: id + MAIL, password: pw }); }
      catch (e) { throw new Error('로그인 서버에 연결하지 못했습니다 (config.js의 url·key 확인): ' + (e && e.message || e)); }
      if (r.error) {
        var m = String(r.error.message || r.error.code || '');
        if (/invalid login credentials|invalid_credentials/i.test(m + ' ' + (r.error.code || ''))) throw new Error('아이디 또는 비밀번호가 맞지 않습니다');
        throw new Error('로그인 오류: ' + m + (r.error.status ? ' (' + r.error.status + ')' : ''));
      }
      try { var p = await bind(dev, info); } catch (e) { await sb.auth.signOut(); throw e; }
      return { tok: 'sb', me: prof(p) };
    },
    whoami: async function () {
      var r = await sb.rpc('my_profile');
      if (r.error || !r.data || !r.data.ok) throw new Error('LOGIN_REQUIRED');
      return { me: prof(r.data) };
    },
    logout: async function () { try { await sb.auth.signOut(); } catch (e) { } return true; },
    changePassword: async function (tok, oldPw, newPw) {
      if (String(newPw || '').length < 6) throw new Error('비밀번호는 6자 이상으로 정해 주세요');
      var u = await sb.auth.getUser(); if (!u.data || !u.data.user) throw new Error('LOGIN_REQUIRED');
      var r1 = await sb.auth.signInWithPassword({ email: u.data.user.email, password: String(oldPw || '') });
      if (r1.error) throw new Error('지금 비밀번호가 맞지 않습니다');
      var dv = devNow(); await bind(dv.d, dv.i);   // 다시 로그인하면 새 세션 → 이 PC를 다시 묶음
      var r2 = await sb.auth.updateUser({ password: String(newPw) }); if (r2.error) throw new Error(r2.error.message);
      await sb.rpc('pw_changed'); return true;
    },
    appUrl: async function () { return location.origin + location.pathname; },
    saveOps: async function (tok, payload) {
      if (CFG.live) return dbSaveLive(tok, payload);   // 전환 후
      var res = await gas('saveOps', [tok, payload]);   // 시험 기간: 시트(원본)에 먼저 저장
      try { var d = await tl('  └ 데이터베이스 동시 저장', dbSave(payload, res)); window.__lastDbSave = d; } catch (e) { console.warn('데이터베이스 동시 저장 실패 (5분 안에 자동 복사로 맞춰짐)', e); }
      try { var v = await dbVer(); if (res && v.ver) res.v = v.ver; } catch (e) { }   // 내 저장으로 바뀐 버전은 「다른 직원 저장」으로 보지 않게
      return res;
    },
    myFavs: async function () { return favList(); },
    /* 저장한 브리핑 (데이터베이스 briefs — 본인 것, 관리자는 전체) */
    briefList: async function (tok, all) {
      if (!CFG.live) return gas('briefList', [tok, all]);
      var q = sb.from('briefs').select('id,user_id,title,saved_text,tab,keys,summary,pinned').order('saved_at', { ascending: false }).range(0, 999);
      if (!all) q = q.eq('user_id', MYID);
      var r = await q; if (r.error) throw new Error(r.error.message);
      return (r.data || []).map(function (x) { return { id: x.id, who: x.user_id, title: x.title, date: String(x.saved_text || '').slice(0, 16), tab: x.tab || '', keys: x.keys || [], sum: x.summary || '', pin: !!x.pinned }; });
    },
    briefSave: async function (tok, o) {
      if (!CFG.live) return gas('briefSave', [tok, o]);
      o = o || {}; var title = String(o.title || '').trim().slice(0, 60); if (!title) throw new Error('제목을 입력해 주세요');
      var keys = (o.keys || []).map(function (k) { return String(k).replace(/[^\w]/g, ''); }).filter(Boolean).slice(0, 40); if (!keys.length) throw new Error('저장할 매물이 없습니다');
      var data = o.data || {}; if (JSON.stringify(data).length > 2e6) throw new Error('저장할 자료가 너무 큽니다 (직접 올린 사진은 빼고 저장해 주세요)');
      var t = kstFmt(), row = { user_id: MYID, title: title, saved_at: new Date().toISOString(), saved_text: t, tab: String(o.tab || ''), keys: keys, summary: String(o.sum || '').slice(0, 1500), data: data };
      var h = await sb.from('briefs').select('id,pinned').eq('user_id', MYID).eq('title', title).range(0, 0); if (h.error) throw new Error(h.error.message);
      var at = h.data && h.data[0];
      if (at && !o.mode) return { dup: true };
      if (at && o.mode === 'over') { row.pinned = o.pin == null ? at.pinned : !!o.pin; var u = await sb.from('briefs').update(row).eq('id', at.id); if (u.error) throw new Error(u.error.message); return { ok: true, id: at.id }; }
      row.id = 'B' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); row.pinned = !!o.pin;
      var i = await sb.from('briefs').insert(row); if (i.error) throw new Error(i.error.message); return { ok: true, id: row.id };
    },
    briefPin: async function (tok, id, on) {
      if (!CFG.live) return gas('briefPin', [tok, id, on]);
      var r = await sb.from('briefs').update({ pinned: !!on }).eq('id', String(id)).select('id'); if (r.error) throw new Error(r.error.message); if (!r.data || !r.data.length) throw new Error('찾지 못했습니다'); return { ok: true };
    },
    briefDel: async function (tok, id) {
      if (!CFG.live) return gas('briefDel', [tok, id]);
      var r = await sb.from('briefs').delete().eq('id', String(id)).select('id'); if (r.error) throw new Error(r.error.message); if (!r.data || !r.data.length) throw new Error('찾지 못했습니다'); return { ok: true };
    },
    briefLoad: async function (tok, id) {   // 내 즐겨찾기를 비우고 저장한 매물로 채움 → 자료와 함께
      if (!CFG.live) return gas('briefLoad', [tok, id]);
      var r = await sb.from('briefs').select('title,tab,keys,data').eq('id', String(id)).range(0, 0); if (r.error) throw new Error(r.error.message);
      var b = r.data && r.data[0]; if (!b) throw new Error('저장한 브리핑을 찾지 못했습니다');
      var keys = b.keys || [], d = await sb.from('favorites').delete().eq('user_id', MYID); if (d.error) throw new Error(d.error.message);
      if (keys.length) { var t = kst(), at = new Date().toISOString(), ins = await sb.from('favorites').insert(keys.map(function (k) { return { user_id: MYID, listing_key: k, added_at: at, added_text: t }; })); if (ins.error) throw new Error(ins.error.message); }
      mirrorSoon(tok, ['fav']);
      return { favs: await favList(), title: b.title, tab: b.tab || '', keys: keys, data: b.data || {} };
    },
    geoAll: async function () {   // 저장된 좌표 전부 {주소: [위도, 경도] | null} — 처음 열 때 주소를 다시 찾지 않게
      var out = {}, from = 0;
      for (;;) { var r = await sb.from('geo_coords').select('addr,lat,lng').order('addr').range(from, from + 999); if (r.error) throw new Error(r.error.message);
        (r.data || []).forEach(function (x) { out[x.addr] = x.lat == null ? null : [+x.lat, +x.lng]; }); if (!r.data || r.data.length < 1000) break; from += 1000; }
      return out;
    },
    checkDup: async function (tok, q) {   // 저장 전 중복 매물 확인 — 데이터베이스에서 바로 (안 되면 예전처럼 GAS)
      q = q || {}; if (!CFG.live) return gas('checkDup', [tok, q]);
      try { var r = await sb.rpc('dup_check', { p_dong: String(q.dong || ''), p_jibun: String(q.jibun || ''), p_floor: String(q.floor || ''), p_old_dong: String(q.od || ''), p_old_jibun: String(q.oj || ''), p_old_floor: String(q.of || '') });
        if (r.error) throw r.error; return r.data || []; }
      catch (e) { return gas('checkDup', [tok, q]); }
    },
    knownCoords: async function () { return Object.keys(await DB.geoAll()); },
    saveCoords: async function (tok, map) { var r = await sb.rpc('geo_put', { p: map || {} }); if (r.error) throw new Error(r.error.message); return { ok: true, n: r.data }; },
    photoIndex: function (tok) { return phxIndex(tok); },
    listPhotos: async function (tok, id) {   // 보기용: 데이터베이스에서 바로 (수정창 사진 줄 등)
      if (!CFG.live) return gas('listPhotos', [tok, id]);
      try { var r = await sb.from('photo_sets').select('fids').eq('listing_key', String(id || '').toUpperCase()).range(0, 0); if (r.error) throw r.error;
        return ((r.data && r.data[0] && r.data[0].fids) || []).map(function (f, i) { return { fid: f, n: i + 1, name: '' }; }); }
      catch (e) { return gas('listPhotos', [tok, id]); }
    },
    listPhotosLive: function (tok, id) { return gas('listPhotos', [tok, id]); },   // 사진 편집용: 드라이브에서 직접 (지우기·순서 저장 전 정확한 목록)
    getMeta: async function (tok) {
      var r = await Promise.all([phxIndex(tok), featSeps()]), photos = {};
      Object.keys(r[0] || {}).forEach(function (k) { var L = r[0][k]; if (L && L.length) photos[k] = L.length; });
      LASTMETA = { feats: r[1].feats, seps: r[1].seps };
      return { photos: photos, feats: r[1].feats, seps: r[1].seps };
    },
    /* 추천·병의원 지도 분리: 화면엔 바로 반영, 시트(홈페이지가 읽는 원본) 저장은 뒤에서 차례대로 — 실패하면 안내 */
    setFeatured: async function (tok, id, on, sale) {
      var k = String(id || '').trim().toUpperCase(), f = metaNow('feats'); if (on) f[k] = 1; else delete f[k];
      META_NEW.feats = f; META_NEW.at = Date.now();
      sheetLaterDo('추천', async function () { var x; try { x = await gas('setFeatured', [tok, id, on, sale]); } catch (e) { META_NEW.at = 0; throw e; } if (x && x.feats) { META_NEW.feats = x.feats; META_NEW.at = Date.now(); } }, k + ' 추천 저장을 못 했습니다. 다시 눌러 주세요');
      return { ok: true, feats: f };
    },
    /* 추천 코멘트: 데이터베이스(추천 탭 복사본)에서 바로 읽고, 저장은 화면에 바로 반영 + 시트(홈페이지 원본)에 뒤에서 */
    getFeatComment: async function (tok, id, sale) {
      var k = String(id || '').trim().toUpperCase(), mk = (sale ? 's|' : 'r|') + k, m = FCMEM[mk]; if (!k) return { text: '', by: '' };
      if (m && Date.now() - m.at < 6 * 60e3) return { text: m.text, by: m.by };
      try {
        var r = await sb.from('v_tabs').select('is_header,cells').eq('tab', sale ? '빌딩 추천' : '홈페이지 추천').range(0, 4999); if (r.error) throw r.error;
        var H = ((r.data || []).filter(function (x) { return x.is_header; })[0] || {}).cells || [], c1 = H.indexOf('추천 코멘트'), c2 = H.indexOf('추천 코멘트 작성');
        if (c1 < 0) return { text: '', by: '' };
        var row = (r.data || []).filter(function (x) { return !x.is_header && String((x.cells || [])[2] || '').trim().toUpperCase() === k; })[0];
        return row ? { text: String(row.cells[c1] || ''), by: c2 >= 0 ? String(row.cells[c2] || '') : '' } : { text: '', by: '' };
      } catch (e) { return gas('getFeatComment', [tok, id, sale]); }
    },
    setFeatComment: async function (tok, id, text, sale, feat) {
      var k = String(id || '').trim().toUpperCase(); if (!k) throw new Error('매물번호가 없습니다');
      text = String(text || '').replace(/\r/g, '').trim().slice(0, 500);
      var by = text ? MYNAME : '', out = { ok: true, text: text, by: by };
      FCMEM[(sale ? 's|' : 'r|') + k] = { text: text, by: by, at: Date.now() };
      if (feat === true || feat === false) { var f = metaNow('feats'); if (feat) f[k] = 1; else delete f[k]; META_NEW.feats = f; META_NEW.at = Date.now(); out.feats = f; }
      sheetLaterDo('추천 코멘트', async function () { var x; try { x = await gas('setFeatComment', [tok, id, text, sale, feat]); } catch (e) { delete FCMEM[(sale ? 's|' : 'r|') + k]; META_NEW.at = 0; throw e; } if (x && x.feats) { META_NEW.feats = x.feats; META_NEW.at = Date.now(); } }, k + ' 추천 코멘트 저장을 못 했습니다. 다시 저장해 주세요');
      return out;
    },
    setSep: async function (tok, id, on, gs) {
      var lb = gs ? '공클 ' + String(id || '').trim() : String(id || '').trim().toUpperCase(), m = metaNow('seps'); if (on) m[lb] = 1; else delete m[lb];
      META_NEW.seps = m; META_NEW.at = Date.now();
      sheetLaterDo('병의원 지도 분리', async function () { var x; try { x = await gas('setSep', [tok, id, on, gs]); } catch (e) { META_NEW.at = 0; throw e; } if (x && x.seps) { META_NEW.seps = x.seps; META_NEW.at = Date.now(); } }, lb + ' 병의원 지도 분리 저장을 못 했습니다. 다시 눌러 주세요');
      return { ok: true, seps: m };
    },
    listDevices: async function () { return devList(); },
    setDevice: async function (tok, row, act, memo) {
      var d = DEVMAP[(+row) - 1]; if (!d) throw new Error('기기를 찾지 못했습니다. 목록을 새로 열어 주세요');
      var st = act === 'del' ? '삭제' : act === 'memo' ? d.status : act;
      var r = await sb.rpc('dev_set', { p_user: d.user_id, p_dev: d.dev, p_status: st, p_memo: act === 'memo' ? String(memo || '').slice(0, 60) : null });
      if (r.error) throw new Error(r.error.message);
      if (!CFG.live) sheetLaterDo('PC 승인', async function () {   // 전환 후: 예전 매니저 PC 목록은 안 씀   // 시트(예전 매니저가 보는 등록 PC 탭)에 같은 PC가 있으면 같이 바꿈
        var L = await gas('listDevices', [tok]), code = String(d.dev).slice(0, 6).toUpperCase();
        var hit = (L || []).filter(function (x) { return x.id === d.user_id && x.code === code && String(x.info || '') === String(d.info || ''); })[0];
        if (hit) await gas('setDevice', [tok, hit.row, act, memo]);
      }, '시트의 등록 PC에 반영하지 못했습니다. 예전 매물 리스트에서 한 번 더 바꿔 주세요');
      return devList();
    },
    getSchedule: async function (tok) { var d = await schRead(); return d || gas('getSchedule', [tok]); },
    saveContract: schSave('계약 관리'), deleteContract: schSave('계약 관리', true),
    saveEvent: schSave('일정'), deleteEvent: schSave('일정', true),
    saveRemind: schSave('반복 알림'), deleteRemind: schSave('반복 알림', true),
    homeFav: async function (tok, key, on) {
      key = String(key || '').trim(); if (!key) return favList();
      var d = await sb.from('favorites').delete().eq('listing_key', key); if (d.error) throw new Error(d.error.message);
      if (on) { var t = kst(), i = await sb.from('favorites').insert({ user_id: MYID, listing_key: key, added_at: new Date().toISOString(), added_text: t }); if (i.error) throw new Error(i.error.message); }
      favSheet('homeFav', [tok, key, on]);
      return favList();
    },
    homeFavDel: async function (tok, keys) {
      keys = (keys || []).map(function (k) { return String(k).trim(); }).filter(Boolean);
      if (keys.length) { var d = await sb.from('favorites').delete().in('listing_key', keys); if (d.error) throw new Error(d.error.message); favSheet('homeFavDel', [tok, keys]); }
      return favList();
    },
    homeFavClear: async function (tok) {
      var d = await sb.from('favorites').delete().not('user_id', 'is', null); if (d.error) throw new Error(d.error.message);   // 내 것만 지워짐 (권한 규칙)
      favSheet('homeFavClear', [tok]); return [];
    },
    getVersion: async function (tok) {
      var v = await dbVer();
      try { if (v && v.ver && typeof LASTV !== 'undefined' && !LASTV) LASTV = v.ver; } catch (e) { }   // 첫 확인은 기준으로만 씀
      return v;
    },
    getData: async function (tok, names, light) {
      names = names || [];
      var db = names.filter(function (n) { return TABS[String(n).trim()]; }), small = names.filter(function (n) { return !TABS[String(n).trim()]; });
      try {
        var res = await Promise.all([sb.rpc('staff_names')].concat(db.map(tabAoa), small.map(genAoa)));
        var own = res[0], got = res.slice(1, 1 + db.length), sm = res.slice(1 + db.length), rest = small.filter(function (n, i) { return !sm[i]; });
        var g = rest.length ? await tl('  └ GAS getData ' + rest.join(','), gas('getData', [tok, rest, light])) : null;   // 데이터베이스에 없는 탭만
        var out = { sheets: got.concat(sm.filter(Boolean), (g && g.sheets) || []) };
        if (own && own.data) out.owners = own.data;
        if (g && g.others) out.others = g.others;
        try { var vv = await dbVer(); if (vv.ver) out.ver = vv.ver; } catch (e) { }
        return out;
      } catch (e) {
        if (/LOGIN_REQUIRED/.test(e.message || '')) throw e;
        console.warn('데이터베이스 읽기 실패 → 매니저 서버로 다시 받음', e);
        return gas('getData', [tok, names, light]);
      }
    }
  };
  window.__DB = DB; window.__gas = gas;

  /* ── google.script.run 흉내 (기존 화면 코드는 그대로) ── */
  function runner(ok, fail) {
    return new Proxy({}, { get: function (_, k) {
      if (k === 'withSuccessHandler') return function (f) { return runner(f, fail); };
      if (k === 'withFailureHandler') return function (f) { return runner(ok, f); };
      if (k === 'withUserObject') return function () { return runner(ok, fail); };
      return function () {
        var a = [].slice.call(arguments);
        tl((DB[k] ? '데이터베이스 ' : 'GAS ') + k, Promise.resolve().then(function () { return DB[k] ? DB[k].apply(null, a) : gas(k, a); }))
          .then(function (r) { if (ok) ok(r); }, function (e) { var er = e instanceof Error ? e : new Error(String(e && e.message || e)); if (fail) fail(er); else console.error(er); });
      };
    } });
  }
  window.google = window.google || {};
  window.google.script = { run: runner(null, null) };
  window.__DAUM_M = true;
})();
