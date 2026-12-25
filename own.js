/* 부동산다움 · 매물 내놓기 (임대인·매도인 접수) — index / gate_biz / buildings / bizteo 공용
   · 로그인한 손님만 접수 (로그인 없이 남기기는 예전 「매물 접수」 창으로)
   · 접수하면 매물 리스트에 「체크중 · 출처 홈페이지」로 바로 한 줄 들어감
   · 매니저 모드: 하단 막대 「📥 매물 접수」에서 접수 목록과 사진 확인 */
window.OWN = (function () {
  var M = window.MEM;
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var mgr = function () { return document.body.classList.contains('mgrMode'); };
  var MAXP = 5, PICS = [], KIND = 'rent', ADDR = {}, SENDING = false, PRE = '';
  var PRES = { shop: { n: '상가', use: '상가' }, office: { n: '사무실', use: '사무실' }, clinic: { n: '병의원', use: '상가', tag: '[병의원 자리] ' }, whole: { n: '사옥·통임대', use: '상가/사무실', floor: '건물 전체 (통임대)', tag: '[사옥·통임대] ' } };
  var POST = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';

  var css = document.createElement('style');
  css.textContent =
    '#ownBg{position:fixed;inset:0;z-index:1150;background:rgba(20,25,31,.5);display:none;align-items:center;justify-content:center;padding:14px}#ownBg.open{display:flex}' +
    '#ownBox{position:relative;background:#fff;border-radius:16px;width:min(560px,100%);max-height:92vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.3);font:500 14px "Noto Sans KR",sans-serif;color:#1F2A33}' +
    '#ownBox .oHd{padding:18px 20px 12px;border-bottom:1px solid #EEE7DA}#ownBox .oHd h3{margin:0;font-size:19px;font-weight:800;color:#14191F}#ownBox .oHd p{margin:4px 0 0;color:#6B7680;font-size:13px}' +
    '#ownBox .oX{position:absolute;right:12px;top:12px;border:0;background:none;font-size:22px;line-height:1;color:#6B7680;cursor:pointer;padding:6px}' +
    '#ownBox .oBd{overflow:auto;padding:14px 20px 18px}#ownBox .oFt{padding:12px 20px 16px;border-top:1px solid #EEE7DA;display:flex;gap:8px}' +
    '.oTabs{display:flex;gap:6px;margin-bottom:14px}.oTabs button{flex:1;min-height:44px;border-radius:10px;border:1.5px solid #D8D0C2;background:#fff;font:800 15px "Noto Sans KR",sans-serif;color:#46515B;cursor:pointer}.oTabs button.on{background:#294652;border-color:#294652;color:#fff}' +
    '.oHdRow .oTabs{margin:12px 0 0}' +
    '.oSec{font-size:12.5px;font-weight:800;color:#BC975E;margin:14px 0 6px}.oSec:first-child{margin-top:0}' +
    '.oG{display:grid;grid-template-columns:1fr 1fr;gap:8px}.oG3{grid-template-columns:1fr 1fr 1fr}.oF{display:flex;flex-direction:column;gap:4px;min-width:0}.oF.w{grid-column:1/-1}' +
    '.oF>span{font-size:12.5px;font-weight:700;color:#46515B}.oF>span b{color:#C0392B}' +
    '.oF input,.oF select,.oF textarea{width:100%;box-sizing:border-box;min-height:42px;border:1px solid #D8D0C2;border-radius:9px;padding:9px 11px;font:500 15px "Noto Sans KR",sans-serif;color:#14191F;background:#fff}.oF textarea{min-height:70px;resize:vertical}' +
    '.oF input:focus,.oF select:focus,.oF textarea:focus{outline:2px solid #294652;outline-offset:-1px;border-color:#294652}.oF [aria-invalid=true]{border-color:#C0392B;background:#FFF6F5}' +
    '.oU{position:relative}.oU input{padding-right:46px}.oU i{position:absolute;right:11px;top:50%;transform:translateY(-50%);font-style:normal;color:#8A949D;font-size:13px;pointer-events:none}' +
    '.oAd{display:flex;gap:6px}.oAd input{flex:1}.oAd button{flex:none;min-height:42px;padding:0 14px;border-radius:9px;border:0;background:#294652;color:#fff;font:700 14px "Noto Sans KR",sans-serif;cursor:pointer}' +
    '#ownPost{display:none;height:400px;border:1px solid #D8D0C2;border-radius:10px;overflow:hidden;margin-top:6px}#ownPost.on{display:block}' +
    '.oPics{display:flex;gap:6px;flex-wrap:wrap}.oPic{position:relative;width:74px;height:74px;border-radius:9px;background:#F1ECE3 center/cover;flex:none}.oPic button{position:absolute;right:-6px;top:-6px;width:22px;height:22px;border-radius:50%;border:0;background:#14191F;color:#fff;font-size:13px;line-height:22px;cursor:pointer;padding:0}' +
    '.oAddP{width:74px;height:74px;border-radius:9px;border:1.5px dashed #BFB5A3;background:#FBF8F2;color:#6B7680;font:700 12px "Noto Sans KR",sans-serif;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}.oAddP b{font-size:20px;color:#294652}' +
    '.oAg{display:flex;gap:8px;align-items:flex-start;margin-top:14px;font-size:13px;color:#46515B;line-height:1.5}.oAg input{margin-top:3px;width:17px;height:17px;flex:none}.oAg.bad{color:#C0392B}' +
    '.oMsg{min-height:18px;color:#C0392B;font-size:13px;font-weight:700;margin-top:8px}' +
    '.oBtn{flex:1;min-height:48px;border-radius:11px;border:0;background:#294652;color:#fff;font:800 16px "Noto Sans KR",sans-serif;cursor:pointer}.oBtn[disabled]{opacity:.55;cursor:default}.oBtn.l{flex:0 0 auto;padding:0 16px;background:#fff;color:#294652;border:1.5px solid #294652;font-size:14px}' +
    '.oDone{text-align:center;padding:26px 10px 10px}.oDone .ck{width:56px;height:56px;border-radius:50%;background:#EAF4EE;color:#1E8E5A;font-size:30px;line-height:56px;margin:0 auto 12px}.oDone b{display:block;font-size:18px;color:#14191F;margin-bottom:6px}.oDone p{margin:0;color:#6B7680;font-size:13.5px;line-height:1.6}' +
    '.oIt{border:1px solid #EEE7DA;border-radius:12px;padding:12px 14px;margin-bottom:8px}.oIt .r1{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.oIt .k{font-size:11.5px;font-weight:800;border-radius:6px;padding:2px 7px;background:#EEF3F5;color:#294652}.oIt .k.s{background:#F7EFE2;color:#8A6A35}' +
    '.oIt .st{margin-left:auto;font-size:12px;font-weight:800;border-radius:999px;padding:3px 10px;background:#F1ECE3;color:#6B5A3E}.oIt .st.ad{background:#EAF4EE;color:#1E8E5A}.oIt .st.end{background:#F0F1F2;color:#8A949D}' +
    '.oIt .t{font-weight:800;color:#14191F;margin:6px 0 2px}.oIt .p{color:#46515B;font-size:13px}.oIt .r3{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:12px;color:#98A1AA}.oIt .r3 a{color:#294652;font-weight:700}.oIt .r3 button{margin-left:auto;border:1px solid #D8D0C2;background:#fff;border-radius:8px;padding:5px 10px;font:700 12px "Noto Sans KR",sans-serif;color:#7A4A43;cursor:pointer}' +
    '.oEmpty{text-align:center;color:#6B7680;padding:30px 10px;line-height:1.7}' +
    '.memOwnB{display:block;width:calc(100% - 24px);margin:0 12px 10px;min-height:44px;border-radius:10px;border:1.5px solid #294652;background:#fff;color:#294652;font:800 14px "Noto Sans KR",sans-serif;cursor:pointer}' +
    '.oSf{display:grid;grid-template-columns:1fr;gap:10px}.oSi{border:1px solid #EEE7DA;border-radius:12px;padding:12px 14px}.oSi .r1{display:flex;gap:6px;align-items:baseline;flex-wrap:wrap}.oSi .r1 b{color:#14191F}.oSi .r1 small{margin-left:auto;color:#98A1AA}' +
    '.oSi .ln{font-size:13px;color:#46515B;margin-top:3px;white-space:pre-wrap}.oSi .ph{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}.oSi .ph a{width:84px;height:84px;border-radius:8px;background:#F1ECE3 center/cover;display:block}' +
    '@media (min-width:820px){#ownBox:has(.oCols){width:min(920px,100%)}.oCols{display:grid;grid-template-columns:1fr 1fr;gap:0 26px}.oC1,.oC2{min-width:0}' +
    '#ownBox .oHd{padding:14px 22px 10px}#ownBox .oHd h3{font-size:18px}#ownBox .oBd{padding:12px 22px 10px}#ownBox .oFt{padding:10px 22px 14px}' +
    '.oHdRow{display:flex;align-items:center;gap:16px;padding-right:56px!important}.oHdRow .oTabs{margin:0 0 0 auto!important}.oCols{border-top:0!important}' +
    '.oTabs{display:inline-flex;gap:3px;margin:0 0 4px;padding:4px;border-radius:12px;background:#F1ECE3}.oTabs button{flex:none;min-width:130px;min-height:36px;padding:0 18px;border:0;border-radius:9px;background:transparent;font-size:14.5px;color:#6B5A3E}.oTabs button.on{background:#294652;color:#fff;box-shadow:0 2px 6px rgba(41,70,82,.25)}' +
    '.oCols{border-top:1px solid #EEE7DA;padding-top:0;min-height:396px}.oC2{border-left:1px solid #EEE7DA;padding-left:26px}.oCols{gap:0 26px}.oSec{margin:10px 0 5px}.oG{gap:7px}.oF{gap:3px}.oF>span{font-size:12px}' +
    '.oF input,.oF select,.oF textarea{min-height:38px;padding:7px 10px;font-size:14.5px}.oF textarea{min-height:46px}.oAd button{min-height:38px}' +
    '#ownPost{height:340px}.oPic,.oAddP{width:56px;height:56px}.oAg{margin-top:8px;font-size:12.5px}.oMsg{margin-top:4px}.oBtn{min-height:44px}}' +
    '@media (max-width:560px){#ownBg{padding:0;align-items:flex-end}#ownBox{border-radius:16px 16px 0 0;max-height:94vh}.oG3{grid-template-columns:1fr 1fr}}';
  document.head.appendChild(css);

  function toast(t) { if (M && M.toast) M.toast(t); else alert(t); }
  function box(html) {
    var bg = $('ownBg'); if (!bg) { bg = document.createElement('div'); bg.id = 'ownBg'; bg.innerHTML = '<div id="ownBox" role="dialog" aria-modal="true" aria-labelledby="ownT"></div>'; document.body.appendChild(bg); bg.addEventListener('click', function (e) { if (e.target === bg && !SENDING) close(); }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && bg.classList.contains('open') && !SENDING) close(); }); }
    $('ownBox').innerHTML = '<button type="button" class="oX" aria-label="닫기">×</button>' + html; bg.classList.add('open');
    $('ownBox').querySelector('.oX').onclick = function () { if (!SENDING) close(); };
    return $('ownBox');
  }
  function close() { var bg = $('ownBg'); if (bg) bg.classList.remove('open'); }
  function fmtPh(v) { var x = String(v || '').replace(/\D/g, '').slice(0, 11); if (/^02/.test(x)) return (x.length > 9 ? x.replace(/^(02)(\d{4})(\d{0,4})$/, '$1-$2-$3') : x.replace(/^(02)(\d{0,3})(\d{0,4})$/, '$1-$2-$3')).replace(/-+$/, ''); return (x.length > 10 ? x.replace(/^(\d{3})(\d{4})(\d{0,4})$/, '$1-$2-$3') : x.replace(/^(\d{3})(\d{0,3})(\d{0,4})$/, '$1-$2-$3')).replace(/-+$/, ''); }
  function man(n) { if (n == null || n === '') return ''; n = +n; if (n >= 10000) { var e = Math.floor(n / 10000), r = Math.round(n % 10000); return e + '억' + (r ? ' ' + r.toLocaleString() + '만' : ''); } return n.toLocaleString() + '만'; }

  /* ---------- 열기: 로그인 확인 → 접수 창 ---------- */
  function open(k) {
    if (mgr()) { toast('직원은 매물 리스트 프로그램에서 직접 등록해 주세요'); return; }
    if (!M) { if (window.__intakeOpen) window.__intakeOpen(); return; }
    M.ready().then(function () { if (M.me()) form(k); else M.login({ act: 'sell', k: k || 'rent' }); });
  }

  /* ---------- 접수 창 ---------- */
  function form(k) {
    var kp = String(k || '').split(':'); k = kp[0]; PRE = PRES[kp[1]] ? kp[1] : '';
    KIND = k === 'sale' ? 'sale' : (/buildings/.test(location.pathname) && k !== 'rent' ? 'sale' : 'rent'); PICS = []; ADDR = {};
    var me = (M && M.me()) || {};
    var b = box('<div class="oHd oHdRow"><div class="oHdT"><h3 id="ownT">매물 내놓기' + (PRE ? ' <span style="font-size:13px;font-weight:800;color:#8A4E14;background:#FFF3DF;border:1px solid #E5C995;border-radius:999px;padding:2px 10px;vertical-align:3px">' + PRES[PRE].n + '</span>' : '') + '</h3><p>담당 중개사가 확인한 뒤 연락드리고, 광고 여부를 함께 정합니다.</p></div>' +
      '<div class="oTabs" role="tablist"><button type="button" data-k="rent" role="tab">임대 내놓기</button><button type="button" data-k="sale" role="tab">매매 내놓기</button></div></div>' +
      '<form class="oBd" id="ownF" novalidate>' +
      '<div class="oCols"><div class="oC1">' +
      '<div class="oSec">1. 연락처</div><div class="oG oG3">' +
      '<label class="oF"><span>이름 <b>*</b></span><input name="owner_name" maxlength="30" autocomplete="name" value="' + esc(me.name || '') + '"></label>' +
      '<label class="oF"><span>연락처 <b>*</b></span><input name="owner_phone" type="tel" inputmode="numeric" maxlength="13" autocomplete="tel" placeholder="010-0000-0000" value="' + esc(fmtPh((me.phone || '').replace(/^\+?82/, '0'))) + '"></label>' +
      '<label class="oF"><span>관계</span><select name="relation"><option>소유자</option><option>소유자 가족</option><option>대리인</option><option>임차인 (양도)</option></select></label></div>' +
      '<div class="oSec">2. 위치</div><div class="oG">' +
      '<div class="oF w"><span>주소 <b>*</b></span><div class="oAd"><input name="addr_text" maxlength="120" placeholder="예: 강남구 신사동 578-1"><button type="button" id="ownFind">주소 검색</button></div><div id="ownPost"></div></div>' +
      '<label class="oF w" data-only="sale"><span>건물명</span><input name="building_s" maxlength="60" placeholder="선택"></label></div>' +
      '<div class="oG oG3" data-only="rent" style="margin-top:7px">' +
      '<label class="oF"><span>건물명</span><input name="building_r" maxlength="60" placeholder="선택"></label>' +
      '<label class="oF"><span>층 <b>*</b></span><input name="floor" maxlength="40" placeholder="예: 3층 / 1~2층"></label>' +
      '<label class="oF"><span>호실</span><input name="unit" maxlength="20" placeholder="선택"></label>' +
      '<label class="oF"><span>전용면적</span><span class="oU"><input name="area_py" inputmode="decimal" placeholder="30"><i>평</i></span></label>' +
      '<label class="oF"><span>종류</span><select name="use_kind"><option>상가</option><option>사무실</option><option>상가/사무실</option></select></label></div>' +
      '<div class="oSec" data-only="rent">3. 현재 상태</div><div class="oG" data-only="rent">' +
      '<label class="oF w"><input name="cur_use_r" maxlength="60" placeholder="예: 공실 / 카페 영업 중 / 병원 운영 중" aria-label="현재 상태"></label></div>' +
      '<div class="oSec" data-only="sale">3. 매물 종류</div>' +
      '<div class="oG oG3" data-only="sale">' +
      '<label class="oF"><span>종류</span><select name="use_kind_s"><option value="빌딩/건물">빌딩/건물</option><option value="상가">상가/점포</option></select></label>' +
      '<label class="oF" data-sk="bld"><span>총 층수</span><input name="scale" maxlength="40" placeholder="지하1층~지상5층"></label><span data-sk="bld" aria-hidden="true"></span>' +
      '<label class="oF" data-sk="bld"><span>대지면적</span><span class="oU"><input name="land_py" inputmode="decimal" placeholder="55"><i>평</i></span></label>' +
      '<label class="oF" data-sk="bld"><span>건축면적</span><span class="oU"><input name="bldg_py" inputmode="decimal" placeholder="35"><i>평</i></span></label>' +
      '<label class="oF" data-sk="bld"><span>연면적</span><span class="oU"><input name="floor_py" inputmode="decimal" placeholder="150"><i>평</i></span></label>' +
      '<label class="oF" data-sk="shop"><span>층수</span><input name="floor_s" maxlength="40" placeholder="예: 1층"></label>' +
      '<label class="oF" data-sk="shop"><span>호실</span><input name="unit_s" maxlength="20" placeholder="예: 101호"></label>' +
      '<label class="oF" data-sk="shop"><span>임대면적 (계약)</span><span class="oU"><input name="contract_py" inputmode="decimal" placeholder="40"><i>평</i></span></label>' +
      '<label class="oF" data-sk="shop"><span>전용면적</span><span class="oU"><input name="area_py_s" inputmode="decimal" placeholder="25"><i>평</i></span></label></div>' +
      '</div><div class="oC2">' +
      '<div class="oSec" data-only="rent">4. 임대 조건</div><div class="oG oG3" data-only="rent">' +
      '<label class="oF"><span>보증금</span><span class="oU"><input name="deposit_man" inputmode="decimal" placeholder="5000"><i>만원</i></span></label>' +
      '<label class="oF"><span>월세</span><span class="oU"><input name="rent_man" inputmode="decimal" placeholder="300"><i>만원</i></span></label>' +
      '<label class="oF"><span>관리비</span><span class="oU"><input name="mgmt_text" maxlength="30" placeholder="30"><i>만원</i></span></label>' +
      '<label class="oF"><span>권리금</span><input name="premium" maxlength="40" placeholder="무권리 / 3000만"></label>' +
      '<label class="oF"><span>입주 가능일</span><input name="move_in" maxlength="40" placeholder="즉시 / 협의"></label></div>' +
      '<div class="oSec" data-only="sale">4. 매매 금액</div><div class="oG" data-only="sale">' +
      '<label class="oF w"><span>매매 희망가</span><span class="oU"><input name="price_man" inputmode="decimal" placeholder="예: 1200000 (120억)"><i>만원</i></span></label></div>' +
      '<p id="ownSum" style="margin:4px 0 0;font-size:12.5px;color:#8A6A35"></p>' +
      '<div class="oSec">5. 기타</div><div class="oG">' +
      '<label class="oF w" data-only="sale"><span>현재 상태</span><input name="cur_use_s" maxlength="60" placeholder="예: 공실 / 카페 영업 중 / 사옥 사용 중"></label>' +
      '<label class="oF w"><span>추가 설명</span><textarea name="memo" maxlength="1000" placeholder="주차, 엘리베이터, 연락 가능한 시간 등" aria-label="추가 설명"></textarea></label></div>' +
      '<div class="oSec">6. 사진 <small style="font-weight:600;color:#98A1AA">최대 ' + MAXP + '장 · 선택</small></div><div class="oPics" id="ownPics"></div><input type="file" id="ownFile" accept="image/*" multiple hidden>' +
      '<label class="oAg"><input type="checkbox" name="agree"><span>[필수] 매물 접수를 위한 개인정보(이름·연락처·주소·매물 정보·사진) 수집·이용에 동의합니다. <a href="privacy.html" target="_blank">자세히</a></span></label></div></div>' +
      '<div class="oMsg" id="ownMsg" role="alert"></div></form>' +
      '<div class="oFt"><button type="button" class="oBtn l" id="ownMine">내 접수 목록</button><button type="button" class="oBtn" id="ownGo">매물 내놓기</button></div>');
    var f = $('ownF');
    function kind(x) {
      KIND = x; b.querySelectorAll('.oTabs button').forEach(function (t) { var on = t.getAttribute('data-k') === x; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); });
      vis();
      sum();
    }
    function vis() {
      var sk = f.elements.use_kind_s.value === '상가' ? 'shop' : 'bld';
      b.querySelectorAll('[data-only]').forEach(function (e) { e.style.display = e.getAttribute('data-only') === KIND ? '' : 'none'; });
      b.querySelectorAll('[data-sk]').forEach(function (e) { e.style.display = e.getAttribute('data-sk') === sk ? '' : 'none'; });
    }
    f.elements.use_kind_s.addEventListener('change', vis);
    function sum() {
      var v = function (n) { return (f.elements[n].value || '').replace(/,/g, '').trim(); }, s = '';
      if (KIND === 'rent') { if (v('deposit_man') || v('rent_man')) s = '보증금 ' + (man(v('deposit_man')) || '-') + ' / 월세 ' + (man(v('rent_man')) || '-'); }
      else if (v('price_man')) s = '매매 ' + man(v('price_man'));
      $('ownSum').textContent = /NaN/.test(s) ? '' : s;
    }
    b.querySelector('.oTabs').onclick = function (e) { var t = e.target.closest('[data-k]'); if (t) kind(t.getAttribute('data-k')); };
    f.elements.owner_phone.addEventListener('input', function () { this.value = fmtPh(this.value); });
    ['deposit_man', 'rent_man', 'price_man'].forEach(function (n) { f.elements[n].addEventListener('input', sum); });
    f.elements.addr_text.addEventListener('input', function () { ADDR = {}; });
    f.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid')) e.target.removeAttribute('aria-invalid'); if (e.target.name === 'agree') e.target.closest('label').classList.remove('bad'); });
    f.addEventListener('submit', function (e) { e.preventDefault(); send(); });
    $('ownFind').onclick = findAddr;
    $('ownFile').onchange = function () { addPics(this.files); this.value = ''; };
    $('ownMine').onclick = mine;
    $('ownGo').onclick = send;
    if (PRE) { var pr = PRES[PRE]; f.elements.use_kind.value = pr.use; if (pr.floor) f.elements.floor.value = pr.floor; f.elements.use_kind_s.value = PRE === 'whole' ? '빌딩/건물' : '상가'; }
    pics(); kind(KIND);
    setTimeout(function () { var n = f.elements.owner_name; (n.value ? f.elements.addr_text : n).focus(); }, 60);
  }

  /* 주소 검색 (다음 우편번호 — 무료, 열쇠 필요 없음) */
  function findAddr() {
    var el = $('ownPost');
    (window.daum && daum.Postcode ? Promise.resolve() : new Promise(function (res, rej) { var s = document.createElement('script'); s.src = POST; s.onload = res; s.onerror = rej; document.head.appendChild(s); }))
      .then(function () {
        el.classList.add('on'); el.innerHTML = '';
        new daum.Postcode({ width: '100%', height: '100%', oncomplete: function (d) {
          var jb = d.jibunAddress || d.autoJibunAddress || '', m = /(\S+)$/.exec(jb), f = $('ownF');
          ADDR = { sido: d.sido === '서울' ? '서울특별시' : d.sido, gu: d.sigungu, dong: d.bname, jibun: m && /^(산\s*)?\d/.test(m[1]) ? m[1] : '', building: d.buildingName || '' };
          f.elements.addr_text.value = (jb || d.roadAddress || d.address) + (d.buildingName ? ' (' + d.buildingName + ')' : '');
          var bn = f.elements[KIND === 'sale' ? 'building_s' : 'building_r']; if (d.buildingName && !bn.value) bn.value = d.buildingName;
          f.elements.addr_text.removeAttribute('aria-invalid'); el.classList.remove('on'); el.innerHTML = '';
          f.elements[KIND === 'sale' ? 'building_s' : 'floor'].focus();
        } }).embed(el, { q: ($('ownF').elements.addr_text.value || '').replace(/\(.*?\)/g, ' ').trim(), autoClose: false });   // 적어 둔 주소로 바로 검색
      })
      .catch(function () { toast('주소 검색을 열지 못했습니다. 주소를 직접 적어 주세요'); });
  }
  function parseAddr(t) {   // 직접 적은 주소에서 구·동·번지 뽑기
    t = String(t || '').replace(/\(.*?\)/g, ' ');
    var gu = /(\S+[구군])(?=\s|$)/.exec(t), dong = /(\S+(?:동|가|리)\d*)(?=\s|$)/.exec(t), jb = /(?:^|\s)((?:산\s?)?\d+(?:-\d+)?)(?=\s|$|번지)/.exec(t);
    return { gu: gu ? gu[1] : '', dong: dong ? dong[1] : '', jibun: jb ? jb[1].replace(/\s/g, '') : '' };
  }

  /* 사진: 고르면 휴대폰에서 바로 줄여서(긴 변 1600px) 올림 */
  function shrink(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * s), h = Math.round(im.naturalHeight * s), c = document.createElement('canvas');
        c.width = w; c.height = h; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h); URL.revokeObjectURL(u);
        c.toBlob(function (b) { b ? res({ blob: b, url: URL.createObjectURL(b) }) : rej(new Error('사진 변환 실패')); }, 'image/jpeg', 0.82);
      };
      im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('사진을 읽지 못했습니다')); };
      im.src = u;
    });
  }
  function addPics(files) {
    var L = [].slice.call(files || []).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name); });
    var room = MAXP - PICS.length; if (L.length > room) toast('사진은 ' + MAXP + '장까지 올릴 수 있어요');
    L.slice(0, room).reduce(function (p, f) { return p.then(function () { return shrink(f).then(function (r) { PICS.push(r); pics(); }).catch(function () { toast('읽을 수 없는 사진이 있어 뺐어요 (' + f.name + ')'); }); }); }, Promise.resolve());
  }
  function pics() {
    var w = $('ownPics'); if (!w) return;
    w.innerHTML = PICS.map(function (p, i) { return '<span class="oPic" style="background-image:url(' + p.url + ')"><button type="button" data-rm="' + i + '" aria-label="사진 빼기">×</button></span>'; }).join('') +
      (PICS.length < MAXP ? '<button type="button" class="oAddP" id="ownAdd"><b>+</b>' + PICS.length + ' / ' + MAXP + '</button>' : '');
    w.onclick = function (e) { var r = e.target.closest('[data-rm]'); if (r) { var p = PICS.splice(+r.getAttribute('data-rm'), 1)[0]; try { URL.revokeObjectURL(p.url); } catch (x) { } pics(); return; } if (e.target.closest('#ownAdd')) $('ownFile').click(); };
  }

  /* 보내기 */
  function send() {
    if (SENDING) return;
    var f = $('ownF'), msg = $('ownMsg'), go = $('ownGo'), v = function (n) { return (f.elements[n].value || '').trim(); }, num = function (n) { var x = v(n).replace(/,/g, ''); return /^\d+(\.\d+)?$/.test(x) ? x : ''; };
    var bad = [], first = null, need = function (n, ok, lab) { if (!ok) { f.elements[n].setAttribute('aria-invalid', 'true'); bad.push(lab); first = first || f.elements[n]; } };
    need('owner_name', !!v('owner_name'), '이름');
    need('owner_phone', /^(01[016789]\d{7,8}|0[2-6]\d{6,9})$/.test(v('owner_phone').replace(/\D/g, '')), '연락처');
    need('addr_text', !!v('addr_text'), '주소');
    if (KIND === 'rent') need('floor', !!v('floor'), '층');
    if (!f.elements.agree.checked) { f.elements.agree.closest('label').classList.add('bad'); bad.push('개인정보 동의'); first = first || f.elements.agree; }
    if (bad.length) { msg.textContent = '확인해 주세요: ' + bad.join(', '); first.focus(); return; }
    var pa = ADDR.gu ? ADDR : parseAddr(v('addr_text'));
    var P = { kind: KIND, owner_name: v('owner_name'), owner_phone: v('owner_phone'), relation: v('relation'), addr_text: v('addr_text'), sido: pa.sido || '', gu: pa.gu || '', dong: pa.dong || '', jibun: pa.jibun || '', building: v(KIND === 'sale' ? 'building_s' : 'building_r'),
      cur_use: v(KIND === 'sale' ? 'cur_use_s' : 'cur_use_r'), memo: (PRE && PRES[PRE].tag ? PRES[PRE].tag : '') + v('memo'), photos: [] };
    if (KIND === 'rent') { P.floor = v('floor'); P.unit = v('unit'); P.use_kind = v('use_kind'); P.area_py = num('area_py'); P.deposit_man = num('deposit_man'); P.rent_man = num('rent_man'); P.mgmt_text = v('mgmt_text').replace(/,/g, '').replace(/만\s*원?$/, ''); P.premium = v('premium'); P.move_in = v('move_in'); }
    else { P.use_kind = v('use_kind_s'); P.price_man = num('price_man');
      if (P.use_kind === '상가') { P.floor = v('floor_s'); P.unit = v('unit_s'); P.contract_py = num('contract_py'); P.area_py = num('area_py_s'); }
      else { P.scale = v('scale'); P.land_py = num('land_py'); P.bldg_py = num('bldg_py'); P.floor_py = num('floor_py'); } }
    SENDING = true; go.disabled = true; msg.textContent = '';
    var C;
    M.client().then(function (c) { C = c; return c.auth.getUser(); }).then(function (u) {
      var uid = u && u.data && u.data.user && u.data.user.id; if (!uid) throw new Error('LOGIN');
      var st = Date.now().toString(36);
      return PICS.reduce(function (p, x, i) {
        return p.then(function () {
          go.textContent = '사진 올리는 중 ' + (i + 1) + ' / ' + PICS.length + '…';
          var path = uid + '/' + st + '_' + (i + 1) + '.jpg';
          return C.storage.from('owner-photos').upload(path, x.blob, { contentType: 'image/jpeg', upsert: false }).then(function (r) { if (r.error) throw new Error('사진을 올리지 못했습니다 (' + r.error.message + ')'); P.photos.push(path); });
        });
      }, Promise.resolve());
    }).then(function () {
      go.textContent = '접수 중…';
      return C.rpc('owner_submit', { p: P });
    }).then(function (r) {
      if (r.error) throw new Error(r.error.message);
      window.daumTrack && window.daumTrack('generate_lead', { form: '매물 내놓기', kind: KIND });
      SENDING = false;
      var b = box('<div class="oBd"><div class="oDone"><div class="ck">✓</div><b>접수되었습니다</b><p>담당 중개사가 확인한 뒤 <b style="display:inline;font-size:inherit">' + esc(P.owner_phone) + '</b>로 연락드립니다.<br>진행 상태는 「내 접수 목록」에서 언제든 볼 수 있어요.</p></div></div>' +
        '<div class="oFt"><button type="button" class="oBtn l" id="ownMore">하나 더 내놓기</button><button type="button" class="oBtn" id="ownMine2">내 접수 목록</button></div>');
      $('ownMore').onclick = function () { form(KIND); }; $('ownMine2').onclick = mine;
    }).catch(function (e) {
      SENDING = false; go.disabled = false; go.textContent = '매물 내놓기';
      var t = String(e && e.message || e);
      if (t === 'LOGIN') { close(); M.login({ act: 'sell', k: KIND }); return; }
      msg.textContent = t.replace(/^.*?:\s*(?=[가-힣])/, '') || '접수하지 못했습니다. 02-555-1165로 연락 주세요';
    });
  }

  /* ---------- 내 접수 목록 ---------- */
  function mine() {
    if (!M || !M.me()) { open('rent'); return; }
    var b = box('<div class="oHd"><h3 id="ownT">내 접수 목록</h3><p>담당자가 확인하기 전에는 직접 취소할 수 있어요.</p></div><div class="oBd" id="ownL"><p class="oEmpty">불러오는 중…</p></div>' +
      '<div class="oFt"><button type="button" class="oBtn" id="ownNew">+ 매물 내놓기</button></div>');
    $('ownNew').onclick = function () { form(KIND); };
    M.client().then(function (c) { return c.rpc('owner_sub_list'); }).then(function (r) {
      if (r.error) throw r.error; var L = r.data || [];
      var d8 = function (t) { var x = new Date(t); return isNaN(x) ? '' : (x.getFullYear() % 100) + '.' + (x.getMonth() + 1) + '.' + x.getDate(); };
      $('ownL').innerHTML = L.length ? L.map(function (s) {
        var cls = s.state === '광고 중' ? ' ad' : /취소|종료|완료/.test(s.state) ? ' end' : '';
        var pr = s.kind === 'sale' ? (s.price_man ? '매매 ' + man(s.price_man) : '매매가 협의') : [s.deposit_man != null ? '보 ' + man(s.deposit_man) : '', s.rent_man != null ? '월 ' + man(s.rent_man) : '', s.area_py ? '전용 ' + s.area_py + '평' : ''].filter(Boolean).join(' / ') || '금액 협의';
        var lk = s.listing_id ? '<a href="' + (s.kind === 'sale' ? 'buildings.html' : 'index.html') + '#item/' + encodeURIComponent(s.listing_id) + '">광고 보기</a>' : '';
        return '<div class="oIt"><div class="r1"><span class="k' + (s.kind === 'sale' ? ' s' : '') + '">' + (s.kind === 'sale' ? '매매' : '임대') + '</span><span class="st' + cls + '">' + esc(s.state) + '</span></div>' +
          '<div class="t">' + esc([s.addr, s.building, s.floor].filter(Boolean).join(' · ')) + '</div><div class="p">' + esc(pr) + '</div>' +
          '<div class="r3"><span>' + d8(s.created_at) + ' 접수' + (s.photos ? ' · 사진 ' + s.photos + '장' : '') + '</span>' + lk + (s.can_cancel ? '<button type="button" data-cx="' + s.id + '">접수 취소</button>' : '') + '</div></div>';
      }).join('') + '<p style="font-size:12px;color:#98A1AA;margin:10px 2px 0;line-height:1.6">확인 중 → 확인 완료 → 광고 중 순서로 바뀝니다. 금액·조건을 바꾸려면 02-555-1165로 연락 주세요.</p>'
        : '<p class="oEmpty">아직 내놓은 매물이 없어요.<br>아래 「+ 매물 내놓기」로 접수해 보세요.</p>';
      $('ownL').onclick = function (e) {
        var x = e.target.closest('[data-cx]'); if (!x) return;
        if (!confirm('이 접수를 취소할까요?')) return;
        x.disabled = true;
        M.client().then(function (c) { return c.rpc('owner_sub_cancel', { p_id: +x.getAttribute('data-cx') }); }).then(function (r) { if (r.error) throw r.error; toast(r.data ? '접수를 취소했어요' : '취소할 수 없는 상태입니다'); mine(); })
          .catch(function (er) { x.disabled = false; toast(String(er.message || er).replace(/^.*?:\s*(?=[가-힣])/, '')); });
      };
    }).catch(function () { $('ownL').innerHTML = '<p class="oEmpty">목록을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.</p>'; });
  }

  /* ---------- 매니저 모드: 접수 매물 ---------- */
  function staff(sbc) {
    var b = box('<div class="oHd"><h3 id="ownT">📥 홈페이지 매물 접수</h3><p>최근 60일 · 매물 리스트에는 「체크중 · 출처 홈페이지」로 들어가 있습니다.</p></div><div class="oBd" id="ownS"><p class="oEmpty">불러오는 중…</p></div>');
    var C;
    sbc().then(function (c) { C = c; return c.rpc('owner_sub_staff', { p_days: 60 }); }).then(function (r) {
      if (r.error) throw r.error; var L = r.data || [], paths = [];
      L.forEach(function (s) { (s.photos || []).forEach(function (p) { paths.push(p); }); });
      return (paths.length ? C.storage.from('owner-photos').createSignedUrls(paths, 3600) : Promise.resolve({ data: [] })).then(function (u) {
        var U = {}; (u.data || []).forEach(function (x) { if (x && x.signedUrl) U[x.path] = x.signedUrl; });
        var d8 = function (t) { var x = new Date(t); return isNaN(x) ? '' : (x.getMonth() + 1) + '.' + x.getDate() + ' ' + String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); };
        $('ownS').innerHTML = L.length ? '<div class="oSf">' + L.map(function (s) {
          var pr = s.kind === 'sale' ? [s.price_man ? '매매 ' + man(s.price_man) : '', s.land_py ? '대지 ' + s.land_py + '평' : '', s.bldg_py ? '건축 ' + s.bldg_py + '평' : '', s.floor_py ? '연 ' + s.floor_py + '평' : '', s.area_py ? '전용 ' + s.area_py + '평' : ''] : [s.deposit_man != null ? '보 ' + man(s.deposit_man) : '', s.rent_man != null ? '월 ' + man(s.rent_man) : '', s.mgmt_text ? '관 ' + s.mgmt_text : '', s.area_py ? '전용 ' + s.area_py + '평' : '', s.premium ? '권 ' + s.premium : ''];
          return '<div class="oSi"><div class="r1"><span class="k' + (s.kind === 'sale' ? ' s' : '') + '" style="font-size:11.5px;font-weight:800;border-radius:6px;padding:2px 7px;background:' + (s.kind === 'sale' ? '#F7EFE2' : '#EEF3F5') + '">' + (s.kind === 'sale' ? '매매' : '임대') + ' #' + s.id + '</span><b>' + esc([s.addr_text, s.floor || s.scale].filter(Boolean).join(' · ')) + '</b><small>' + d8(s.created_at) + '</small></div>' +
            '<div class="ln">' + esc(pr.filter(Boolean).join(' / ') || '금액 미기재') + (s.move_in ? ' · 입주 ' + esc(s.move_in) : '') + '</div>' +
            '<div class="ln"><b>' + esc(s.owner_name) + '</b> ' + esc(s.owner_phone) + (s.relation ? ' (' + esc(s.relation) + ')' : '') + (s.member_email ? ' · ' + esc(s.member_email) : '') + '</div>' +
            (s.cur_use ? '<div class="ln">현재: ' + esc(s.cur_use) + '</div>' : '') + (s.memo ? '<div class="ln">' + esc(s.memo) + '</div>' : '') +
            '<div class="ln" style="color:#8A6A35">' + (s.status === '취소' ? '접수자가 취소함' : '매물 리스트 상태: ' + esc(s.l_status || '없음 (삭제됨)')) + (s.listing_id ? ' · ' + esc(s.listing_id) : '') + '</div>' +
            ((s.photos || []).length ? '<div class="ph">' + s.photos.map(function (p) { return U[p] ? '<a href="' + U[p] + '" target="_blank" rel="noopener" style="background-image:url(' + U[p] + ')"></a>' : ''; }).join('') + '</div>' : '') + '</div>';
        }).join('') + '</div><p style="font-size:12px;color:#98A1AA;margin:10px 2px 0">사진 링크는 1시간 동안만 열립니다. 광고하려면 매물 리스트에서 확인 후 상태·광고를 바꿔 주세요.</p>'
          : '<p class="oEmpty">최근 60일 동안 들어온 접수가 없습니다.</p>';
        var n = $('mgOwnN'); if (n) n.textContent = L.filter(function (s) { return s.status !== '취소' && s.l_status === '체크중'; }).length;
      });
    }).catch(function (e) { $('ownS').innerHTML = '<p class="oEmpty">불러오지 못했습니다: ' + esc(e.message || e) + '</p>'; });
  }
  function staffCount(sbc) {
    sbc().then(function (c) { return c.rpc('owner_sub_staff', { p_days: 60 }); }).then(function (r) { var n = $('mgOwnN'); if (!n) return; if (r.error) { n.textContent = '-'; return; } n.textContent = (r.data || []).filter(function (s) { return s.status !== '취소' && s.l_status === '체크중'; }).length; }).catch(function () { });
  }

  /* ---------- 버튼 연결 ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-sell]'); if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation(); open(t.getAttribute('data-sell') || '');
  }, true);
  function hashGo() {
    var q = new URLSearchParams(location.search), h = location.hash;
    if (h === '#intake' || /^#sell(-|$)/.test(h) || q.get('sell')) {
      var hm = /^#sell-(rent|sale)(?:-(\w+))?$/.exec(h), k = hm ? hm[1] + (hm[2] ? ':' + hm[2] : '') : q.get('sell') === 'sale' ? 'sale' : '';
      try { q.delete('sell'); var s = q.toString(); history.replaceState(null, '', location.pathname + (s ? '?' + s : '')); } catch (x) { }   // 주소창의 #sell… 지움
      setTimeout(function () { open(k); }, 350);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hashGo); else hashGo();
  window.addEventListener('message', function (e) { if (e.origin === location.origin && e.data && e.data.gate === 'sell') open(e.data.k || ''); });   // 첫 화면(gate) 버튼

  return { open: open, form: form, mine: mine, staff: staff, staffCount: staffCount };
})();
