/**
 * 부동산다움 홈페이지 ↔ 매물장(구글시트) 연동 스크립트
 * ------------------------------------------------------------
 * ※ 매물목록 프로그램(maemul-map.html)이 쓰는 기존 Apps Script(저장 연결)와는 별개입니다.
 *    기존 스크립트는 절대 지우거나 고치지 마세요. 이 파일은 "새 프로젝트"로 따로 만듭니다.
 *
 * 하는 일
 *  1) 매물 공개 (읽기)
 *     - [임대]상가/사무실 시트에서 "상태=진행" + "광고중" 매물만 골라 홈페이지 지도·추천매물로 내보냅니다.
 *     - 주소 → 좌표는 네이버 지도 주소검색으로 변환합니다(설정 전에는 구글로 임시 변환).
 *     - 절대 내보내지 않는 칸: 연락처, 중개사메모, 지번, (기본값) 건물명
 *  2) 상담 접수 (쓰기)
 *     - 홈페이지 "빠른 상담" 폼 신청을 매물장의 [임차 희망] 시트 맨 아래에 한 줄로 추가합니다.
 *     - 접수 즉시 텔레그램으로 알림을 보냅니다.
 *     - 필수 항목·개인정보 동의 확인, 스팸 차단(숨은 함정칸, 너무 빠른 제출, 같은 번호 반복 접수, 시간당 접수 한도)
 *     - [임차 희망] 시트와, 이 스크립트가 만드는 [홈페이지 추천] 탭 외의 시트는 쓰지 않습니다.
 *  3) 매물 사진 (구글 드라이브 「홈페이지 매물사진」 폴더) · 이달의 추천 매물 선택 ([홈페이지 추천] 탭 체크박스)
 *
 * ─ 설치 방법 (처음 한 번) ─────────────────────────────
 *  1. https://script.google.com → [새 프로젝트] → 이름 "부동산다움 홈페이지 연동"
 *     기본 코드를 지우고 이 파일 내용을 붙여넣기 → 저장
 *     (이미 만들어 둔 프로젝트가 있으면 그 안의 코드를 이 파일로 통째로 바꾸면 됩니다)
 *  2. 텔레그램 알림 봇 만들기
 *     ① 텔레그램 앱에서 @BotFather 검색 → 대화 시작 → /newbot 입력
 *     ② 봇 이름(예: 부동산다움 알림)과 아이디(예: budongdaum_alert_bot, 끝이 bot) 입력
 *     ③ BotFather가 알려주는 토큰(123456789:AAH... 형태)을 복사
 *     ④ 방금 만든 봇을 검색해 대화방을 열고 [시작] 또는 아무 메시지나 보내기
 *        (직원 여러 명이 받으려면: 텔레그램 단체방을 만들고 봇을 초대한 뒤 방에 아무 메시지나 보내기)
 *  3. 아래 TELEGRAM_SETUP_TOKEN = '' 의 따옴표 안에 ③의 토큰을 붙여넣고 저장
 *  4. 위쪽 함수 선택에서 setupTelegram 선택 → [실행] → 권한 승인
 *     → 토큰과 대화방 번호(chat id)가 자동으로 저장되고 텔레그램에 연결 완료 메시지가 옵니다.
 *     → 성공하면 TELEGRAM_SETUP_TOKEN 따옴표 안의 토큰을 다시 지우고 저장 (보안)
 *     ※ 프로젝트 설정의 [스크립트 속성] 화면은 매물 좌표가 많이 저장돼 있으면(50개 초과) 읽기 전용이라
 *       직접 추가할 수 없습니다. 그래서 이 함수로 저장합니다.
 *  5. (선택) telegramTest 실행 → 텔레그램에 테스트 메시지가 한 번 더 오면 정상
 *  6. inquiryTest 실행 → [임차 희망] 시트 맨 아래에 "테스트" 한 줄이 생기고 텔레그램 알림이 오면 성공
 *     (확인 후 테스트 줄은 지워 주세요)
 *  7. [배포] → [새 배포] → 톱니바퀴 [웹 앱] → 실행: 나 / 액세스: 모든 사용자 → [배포]
 *     이미 배포했다면: [배포] → [배포 관리] → 연필 → 버전 "새 버전" → [배포]  (주소는 그대로 유지됨)
 *  8. 홈페이지 파일의 SHEET_URL = '' 따옴표 안에 웹 앱 주소(…/exec)를 붙여넣기
 *     (매물 지도와 상담 접수가 같은 주소를 씁니다)
 *  9. 지도 위치를 네이버 좌표로 (정확도 향상)
 *     ① 네이버클라우드 콘솔(console.ncloud.com) → Services → AI·NAVER API(또는 Maps) → Application
 *        → 매물 프로그램에 쓰는 Application(Client ID: i0aavzp1qg)의 [인증 정보]에서 Client Secret 복사
 *        → 같은 Application의 [변경]에서 Geocoding이 체크돼 있는지 확인
 *     ② 아래 NAVER_SETUP_SECRET = '' 따옴표 안에 붙여넣고 저장 → setupNaver 실행
 *     ③ 성공 로그가 나오면 따옴표 안을 다시 비우고 저장
 *
 * 10. 매물 사진 + 이달의 추천 매물 (처음 한 번)
 *     ① 이 코드로 바꿔 저장 → 함수 선택에서 setupHomepageExtras 실행 → 권한 승인(구글 드라이브 권한이 새로 추가됨)
 *     ② 실행 로그에 나온 대로
 *        - 구글 드라이브에 「홈페이지 매물사진」 폴더가 생깁니다 (링크가 있는 사람 보기 = 홈페이지에 사진 공개용)
 *        - 매물장에 「홈페이지 추천」 탭이 생깁니다 (공개 중인 매물이 전부 들어있고 맨 앞 칸이 체크박스)
 *     ③ [배포] → [배포 관리] → 연필 → 버전 "새 버전" → [배포]
 *
 * 11. (선택) 건축물대장 자동 입력 — 총 층수·사용승인일·건축물 용도·구조·연면적·주차대수
 *     ① 공공데이터포털(data.go.kr) 로그인 → 「국토교통부_건축HUB_건축물대장정보 서비스」 검색 → [활용신청] (보통 자동 승인)
 *     ② 마이페이지 → 개발계정 → 그 서비스의 「일반 인증키(Decoding)」 복사
 *     ③ 아래 BLD_SETUP_KEY = '' 따옴표 안에 붙여넣고 저장 → setupBuilding 실행 → 성공하면 따옴표 안을 다시 비우고 저장
 *     ④ 이후 자동: 새 매물은 홈페이지 목록을 만들 때 조회, 이미 받은 건물은 30일마다 새로 확인
 *
 * 평소 사용
 *  - 이달의 추천 매물: 매물장 「홈페이지 추천」 탭에서 올릴 매물의 [추천] 칸을 체크 → 바로 홈페이지에 반영
 *      · [순서] 칸에 1, 2, 3… 숫자를 적으면 그 순서대로 보입니다 (비우면 최신 매물 순)
 *      · 체크한 매물이 하나도 없으면 홈페이지의 추천 매물 영역이 숨겨집니다
 *      · 탭의 목록은 매물장이 바뀌면 자동으로 다시 정리됩니다 (체크는 매물번호 기준으로 유지)
 *  - 매물 사진: 「홈페이지 매물사진」 폴더에 사진을 올리면 됩니다 (최대 10분 안에 반영, 바로: refreshNow)
 *      · 방법 A) 파일 이름을 매물번호로:  D437367.jpg  /  여러 장이면 D437367-1.jpg, D437367-2.jpg …
 *      · 방법 B) 폴더 안에 매물번호 이름의 폴더를 만들고 사진을 그대로 넣기 (핸드폰 사진 이름 그대로 OK)
 *      · 이름순 첫 사진이 대표 사진이 됩니다. 매물번호는 「홈페이지 추천」 탭의 [매물번호] 칸에서 확인
 *      · 이 폴더의 사진은 누구나 볼 수 있게 공개되니 간판·사람 얼굴·서류가 찍힌 사진은 넣지 마세요
 *  - 매물목록 프로그램에서 매물을 "광고중"으로 저장하면 최대 10분 안에 홈페이지에 반영 (바로: refreshNow 실행)
 *  - 홈페이지 상담은 [임차 희망] 시트에 "컨택=FALSE"로 쌓입니다. 연락한 뒤 컨택을 체크하세요.
 *  - 매물 시트에 홈페이지 / 분류 / 제목 / 키포인트 / 매물번호 열이 있으면 자동으로 사용합니다.
 *
 * 이 스크립트를 수정했다면 [배포] → [배포 관리] → 연필 → 버전 "새 버전" → [배포] 해야 반영됩니다.
 */

const CONFIG = {
  SPREADSHEET_ID: '1EDvSssVATp9fyIQhC99TmZYSDBMAreUEGO4gtFvTIvw',   // 매물장
  SHEET_NAME: '[임대]상가/사무실',
  DEFAULT_GU: '강남구',
  SHOW_BUILDING_NAME: false,   // true로 바꾸면 건물명도 공개 (대략 위치의 의미가 줄어듭니다)
  JITTER_METERS: 0,            // 0 = 정확한 건물 위치. 대략 위치로 공개하려면 30~70 정도로
  NAVER_KEY_ID: 'i0aavzp1qg',  // 네이버클라우드 Maps Application의 Client ID (Client Secret은 setupNaver로 저장)
  CACHE_MINUTES: 10,
  INQUIRY_SHEET: '임차 희망',
  INQUIRY_MIN_SECONDS: 3,      // 폼을 연 뒤 이 시간보다 빨리 제출하면 자동 등록(스팸)으로 보고 버림
  INQUIRY_SAME_PHONE_MIN: 10,  // 같은 연락처로 이 시간(분) 안에 다시 접수하면 중복으로 보고 버림
  INQUIRY_HOURLY_LIMIT: 30,    // 한 시간에 받을 수 있는 최대 접수 수 (폭주 방지)
  GS_SHEET: '공클(미확인)',
  GSS_SHEET: '공클(매매)',          // 매물 추출기(공실클럽 매매정보)에서 보낸 건물 매매 매물 탭
  OUR_SALE_SHEET: '[매매]상가/사무실/건물', //   (예전 이름 '[매매]상가/사무실'도 찾음) 우리 매매 매물 (공클(매매)의 「우리매물」 표시에 씀)        // 매물 추출기(공실매물관)에서 보낸 현장 미확인 매물 탭
  FEATURE_SHEET: '홈페이지 추천',
  SALE_FEATURE_SHEET: '빌딩 추천',   // 빌딩 매매 페이지 「이달의 추천 매물」을 고르는 탭 (스크립트가 자동으로 만들고 정리)   // 이달의 추천 매물을 고르는 탭 (스크립트가 자동으로 만들고 정리)
  PHOTO_FOLDER: '홈페이지 매물사진', // 매물 사진을 올리는 구글 드라이브 폴더 이름
  MAX_PHOTOS: 10,                // 매물 한 건에 내보낼 최대 사진 수 (매물번호-1 ~ 매물번호-10)
  SHOP_NAMES: true               // 매물 상세 「업종현황」에 상호명까지 보여줄지 (false = 층·업종만)
};

/* ---------- 웹 앱 진입점 ---------- */
function doGet(e) {
  const cache = CacheService.getScriptCache();
  // 「다움 매물 리스트」에서 추천을 바꾸면 ?refresh=1 로 호출 → 바로 반영 (10초에 한 번까지만)
  if (e && e.parameter && e.parameter.refresh && !cache.get('refresh_lock')) { cache.put('refresh_lock', '1', 10); cacheClear_(); }
  if (e && e.parameter && e.parameter.refresh && e.parameter.ping) { if (!e.parameter.sa) cacheClear_(); return ContentService.createTextOutput('{"ok":true}').setMimeType(ContentService.MimeType.JSON); }   /* 매니저 추천 변경: 캐시만 비우고 바로 응답 */
  if (e && e.parameter && e.parameter.sa) return saDoGet_(e);   // 상권 분석 페이지 (부동산다움_상권분석.gs)
  if (e && e.parameter && e.parameter.shops) {   // 매물 상세 「업종현황」 (소상공인시장진흥공단 상가업소 정보)
    const id = String(e.parameter.shops).toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 12), ck = 'sh_' + id;
    let j = cache.get(ck);
    if (!j) { let r; try { r = shopsFor_(id); } catch (err) { r = { ok: false, error: '조회 실패' }; } j = JSON.stringify(r); if (r.ok) { try { cache.put(ck, j, 21600); } catch (x) { } } }
    return ContentService.createTextOutput(j).setMimeType(ContentService.MimeType.JSON);
  }
  if (e && e.parameter && e.parameter.bld) {   // 공실매물관 매물 상세: 건축물대장(표제부·층별현황)을 그때그때 불러옴 (지번은 내보내지 않음)
    const id = String(e.parameter.bld).toUpperCase(), ck = 'gb_' + bldVer_() + '_' + id;
    let j = /^G[0-9A-F]{6}$/.test(id) ? cache.get(ck) : JSON.stringify({ ok: false });
    if (!j) { let r; try { r = gsBld_(id); } catch (err) { r = { ok: false, error: '조회 실패' }; } j = JSON.stringify(r); if (r.ok || r.none) { const noFl = r.ok && !(r.b && r.b.reg && r.b.reg.fl && r.b.reg.fl.length); try { cache.put(ck, j, noFl ? 1800 : 21600); } catch (x) { } /* 층별 현황이 비면 30분만 보관 */ } }
    return ContentService.createTextOutput(j).setMimeType(ContentService.MimeType.JSON);
  }
  if (e && e.parameter && e.parameter.sdeals) {   // 상가·사무실 호실 실거래 페이지
    let r = cacheGet_('sd2');
    if (!r) { r = JSON.stringify(sdFeed_()); cachePut_(r, 'sd2'); }
    return ContentService.createTextOutput(r).setMimeType(ContentService.MimeType.JSON);
  }
  if (e && e.parameter && e.parameter.deals) {   // 빌딩 실거래 페이지 (※ 'rt'는 구글 예약어라 쓰면 안 됨)
    let r = cacheGet_('rt');
    if (!r) { r = JSON.stringify(rtFeed_()); cachePut_(r, 'rt'); }
    return ContentService.createTextOutput(r).setMimeType(ContentService.MimeType.JSON);
  }
  if (e && e.parameter && e.parameter.bq) {   // 건축물대장·토지 바로 조회 (Claude·내부용) — 매물 추출기 연결 토큰(INGEST_TOKEN)이 맞아야 함
    let r; try { r = bldQuery_(e.parameter); } catch (err) { r = { ok: false, error: String(err && err.message || err) }; }
    return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
  }
  if (e && e.parameter && e.parameter.sale) {   // 빌딩 매매 목록 (우리 매물 + 공클(매매) 노출 매물, 지번은 내보내지 않음)
    let r = cacheGet_('sale') || cacheGet_('bk_sale');   // 시간이 지나 만료됐으면 직전 목록을 바로 보여 줌 (새 목록은 warmFeeds가 만듦)
    if (!r) { r = JSON.stringify(saleFeed_()); cachePut_(r, 'sale'); }
    return ContentService.createTextOutput(r).setMimeType(ContentService.MimeType.JSON);
  }
  if (e && e.parameter && e.parameter.sbld) {   // 빌딩 매매 상세: 건축물대장 + 토지정보 + 동 실거래 비교 (그때그때)
    const id = String(e.parameter.sbld).toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 10), ck = 'sb4_' + bldVer_() + '_' + id;
    let j = cache.get(ck);
    if (!j) { let r; try { r = saleDetail_(id); } catch (err) { r = { ok: false, error: '조회 실패' }; } j = JSON.stringify(r); if (r.ok) { try { cache.put(ck, j, 21600); } catch (x) { } } }
    return ContentService.createTextOutput(j).setMimeType(ContentService.MimeType.JSON);
  }
  if (e && e.parameter && e.parameter.mgr) {   // 매니저 모드(직원 로그인) 전용: 비공개 매물·지번 — 「다움 매물 리스트」 서버가 로그인 확인 후 연결 토큰으로 호출
    const tok = PropertiesService.getScriptProperties().getProperty('INGEST_TOKEN'), w = String(e.parameter.mgr);
    if (!tok || e.parameter.token !== tok) return ContentService.createTextOutput('{"ok":false,"error":"토큰"}').setMimeType(ContentService.MimeType.JSON);
    if (w === 'cbld') {   // 병의원 탭 건물 상세: 도로명주소 → 지번 → 건축물대장 (직원 전용)
      let r; try { r = hpBldInfo_(String(e.parameter.addr || '').slice(0, 120), String(e.parameter.jb || '').slice(0, 60)); } catch (err) { r = { ok: false, error: String(err && err.message || err) }; }
      return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
    }
    const pre = w === 'gs' ? 'mgg' : w === 'sale' ? 'mgs' : w === 'clinic' ? 'mgc' : 'mgr';
    let r = cacheGet_(pre);
    if (!r) { r = JSON.stringify(w === 'gs' ? gsFeed_(true) : w === 'sale' ? saleFeed_(true) : w === 'clinic' ? hpFeed_() : buildListings_({ priv: true })); cachePut_(r, pre); }
    return ContentService.createTextOutput(r).setMimeType(ContentService.MimeType.JSON);
  }
  if (e && e.parameter && e.parameter.gs) {   // 공실매물관(현장 미확인) 매물은 따로 가볍게 내려줌 (홈페이지가 본 목록을 먼저 그린 뒤 불러옴)
    let g = cacheGet_('gs') || cacheGet_('bk_gs');
    if (!g) { g = JSON.stringify(gsFeed_()); cachePut_(g, 'gs'); }
    return ContentService.createTextOutput(g).setMimeType(ContentService.MimeType.JSON);
  }
  let out = cacheGet_() || cacheGet_('bk_listings');
  if (!out) {
    out = JSON.stringify(buildListings_());
    cachePut_(out);
  }
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- 공개 글 정리: 동까지만 남기고 지번·도로명 번호·휴대폰 번호 제거 ---------- */
function scrubPublic_(text, dong) {
  let s = String(text);
  // "위치: 신사동 523-33" 같은 줄 → 동까지만
  s = s.replace(/^.*(?:위\s*치|소재지|주\s*소)\s*[:：].*$/gm, function (line) {
    return line.replace(/([가-힣]+동)\s*(?:산\s*)?\d+(?:-\d+)?(?:\s*번지)?/g, '$1').replace(/[가-힣0-9]+(?:대로|로|길)\s*\d+(?:-\d+)?/g, '');
  });
  s = s.replace(/([가-힣]{1,6}동)\s*(?:산\s*)?\d{1,4}-\d{1,4}(?:\s*번지)?/g, '$1');      // 신사동 523-33 → 신사동
  s = s.replace(/([가-힣]{1,6}동)\s*(?:산\s*)?\d{1,4}\s*번지/g, '$1');                  // 신사동 520번지 → 신사동
  s = s.replace(/[가-힣0-9]{1,12}(?:대로|로)\s*\d{1,3}\s*길\s*\d{1,4}(?:-\d{1,4})?/g, '');   // 논현로175길 11 → 삭제
  s = s.replace(/([가-힣0-9]{1,12}(?:대로|로|길))\s+\d{1,4}(?:-\d{1,4})?(?![\d층평호대만억년월일%㎡mM분])/g, '$1');   // 압구정로 12 → 압구정로
  s = s.replace(/01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/g, '').replace(/,[ \t]*$/gm, '');   // 휴대폰 번호 제거
  return s.replace(/[ \t]+$/gm, '').trim();
}

/* ---------- 캐시 (상세 설명이 길어져도 저장되도록 나눠서 보관) ---------- */
function cachePut_(json, pre) {
  pre = pre || 'listings';
  const cache = CacheService.getScriptCache(), size = 90000, parts = {};
  const n = Math.ceil(json.length / size);
  for (let i = 0; i < n; i++) parts[pre + '_' + i] = json.slice(i * size, (i + 1) * size);
  parts[pre + '_n'] = String(n);
  try { cache.putAll(parts, CONFIG.CACHE_MINUTES * 60); } catch (e) { /* 캐시 실패 시 매번 새로 만듦 */ }
  if (pre === 'listings' || pre === 'sale' || pre === 'gs') {   // 공개 목록은 6시간짜리 예비본도 둠 (만료 직후 첫 방문자가 기다리지 않게)
    const bk = {}; Object.keys(parts).forEach(function (k) { bk['bk_' + k] = parts[k]; });
    try { cache.putAll(bk, 21600); } catch (e) { }
  }
}
function cacheGet_(pre) {
  pre = pre || 'listings';
  const cache = CacheService.getScriptCache();
  const n = +cache.get(pre + '_n'); if (!n) return null;
  const keys = []; for (let i = 0; i < n; i++) keys.push(pre + '_' + i);
  const got = cache.getAll(keys);
  if (keys.some(function (k) { return got[k] == null; })) return null;
  return keys.map(function (k) { return got[k]; }).join('');
}
function cacheClear_() { CacheService.getScriptCache().removeAll(['listings_n', 'gs_n', 'sale_n', 'mgr_n', 'mgg_n', 'mgs_n', 'bk_listings_n', 'bk_gs_n', 'bk_sale_n', 'phx_n']); }   // 매물을 고치면 예비본·사진 목록도 비움 → 바로 반영

/* ---------- 목록 미리 만들어 두기 (속도) ----------
 * 처음 방문하거나 캐시가 만료된 뒤 들어오면 목록을 새로 만드느라 20초 가까이 걸렸음.
 * warmFeeds가 10분마다 만료된 목록만 미리 만들어 두면, 방문자는 늘 만들어진 목록을 바로 받음.
 * 설치: 함수 목록에서 setupWarm 한 번 실행 */
function warmFeeds() {
  const c = CacheService.getScriptCache();
  // 사진 폴더 확인: 드라이브에 사진을 새로 올리거나 지웠으면 목록을 바로 새로 만듦 (최대 5분 안에 홈페이지 반영)
  try {
    const old = cacheGet_('phx'), now = JSON.stringify(photoIndexScan_());
    if (old !== now) {
      phxPut_(now);
      if (old) c.removeAll(['listings_n', 'gs_n', 'sale_n', 'bk_listings_n', 'bk_gs_n', 'bk_sale_n', 'mgr_n', 'mgg_n', 'mgs_n']);
    }
  } catch (e) { Logger.log('사진 폴더 확인 실패: %s', e); }
  [['listings', function () { return buildListings_(); }], ['sale', function () { return saleFeed_(); }], ['gs', function () { return gsFeed_(); }]].forEach(function (x) {
    if (c.get(x[0] + '_n')) return;   // 아직 살아 있으면 건너뜀
    try { cachePut_(JSON.stringify(x[1]()), x[0]); } catch (e) { Logger.log('%s 미리 만들기 실패: %s', x[0], e); }
  });
}
function setupWarm() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'warmFeeds') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('warmFeeds').timeBased().everyMinutes(5).create();
  warmFeeds();
  Logger.log('✅ 목록 미리 만들기 설치 완료 (5분마다 새 사진 확인 · 만료된 목록만 새로 만듦)');
}

/* ---------- 네이버 주소검색 설정 (지도 위치 정확도) ---------- */
// ↓ 네이버클라우드 콘솔 > Maps > Application > 인증 정보의 Client Secret을 붙여넣고 저장 → setupNaver 실행 → 성공하면 다시 비우고 저장
const NAVER_SETUP_SECRET = '';

/* ---------- 건축물대장 자동 입력 (국토교통부 건축HUB 오픈API) ---------- */
// ↓ 공공데이터포털에서 받은 일반 인증키(Decoding)를 붙여넣고 저장 → setupBuilding 실행 → 성공하면 다시 비우고 저장
const BLD_SETUP_KEY = '';
const BLD_API = 'https://apis.data.go.kr/1613000/BldRgstHubService/getBrTitleInfo';
const BLD_REFRESH_DAYS = 30;     // 한 번 받은 건물 정보는 30일마다 새로 확인
const BLD_PER_BUILD = 25;        // 홈페이지가 목록을 만들 때 새로 조회할 최대 건수 (나머지는 다음 번에)
// 법정동코드 (시군구 5자리 + 법정동 5자리)
const BJD = {
  '강남구': ['11680', { '역삼동': '10100', '개포동': '10300', '청담동': '10400', '삼성동': '10500', '대치동': '10600', '신사동': '10700', '논현동': '10800',
    '압구정동': '11000', '세곡동': '11100', '자곡동': '11200', '율현동': '11300', '일원동': '11400', '수서동': '11500', '도곡동': '11800' }],
  '서초구': ['11650', { '방배동': '10100', '양재동': '10200', '우면동': '10300', '원지동': '10400', '잠원동': '10600', '반포동': '10700', '서초동': '10800',
    '내곡동': '10900', '염곡동': '11000', '신원동': '11100' }]
};
// 층별 현황이 비어 있는 건물만 지금 다시 조회 (함수 목록에서 retryNoFloors 실행)
function retryNoFloors() {
  const props = PropertiesService.getScriptProperties(), all = props.getProperties(), key = all['BLD_KEY'];
  if (!key) { Logger.log('❌ 건축물대장 인증키(BLD_KEY)가 없습니다.'); return; }
  let ok = 0, still = 0; const t0 = Date.now(), upd = {};
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('bld2:') !== 0 || Date.now() - t0 > 270000) return;
    let o; try { o = JSON.parse(all[k]); } catch (e) { return; }
    if (!o || o.none || (o.reg && o.reg.fl && o.reg.fl.length)) return;
    const p = k.slice(5).split(' '), r = bldFetch_(p[0], p[1], p.slice(2).join(' '), key);
    if (r && !r.error && !r.none) { upd[k] = JSON.stringify(r); if (r.reg.fl.length) ok++; else still++; }
  });
  if (Object.keys(upd).length) props.setProperties(upd, false);
  cacheClear_();
  Logger.log('✅ 층별 현황 다시 조회: %s곳 채움, %s곳은 대장에 층별 현황이 없음', ok, still);
}
// 층별 현황 다시 받기 (함수 목록에서 refreshAllFloors 실행) — 예전에는 층별개요를 40줄까지만 저장해서
// 지하가 깊고 층이 많은 건물은 위층이 빠졌음. 저장된 건물 정보를 모두 새로 조회 (4.5분 넘으면 멈춤 → 한 번 더 실행하면 이어서)
function refreshAllFloors() {
  const props = PropertiesService.getScriptProperties(), all = props.getProperties(), key = all['BLD_KEY'];
  if (!key) { Logger.log('❌ 건축물대장 인증키(BLD_KEY)가 없습니다.'); return; }
  const doneAt = +(all['FLR_FIX_AT'] || 0) || Date.now();
  if (!all['FLR_FIX_AT']) props.setProperty('FLR_FIX_AT', String(doneAt));
  let ok = 0, left = 0; const t0 = Date.now(), upd = {};
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('bld2:') !== 0) return;
    let o; try { o = JSON.parse(all[k]); } catch (e) { return; }
    if (!o || o.none || !o.reg || (o.fx || 0) >= doneAt) return;
    if (Date.now() - t0 > 270000) { left++; return; }
    const p = k.slice(5).split(' '); let r; try { r = bldFetch_(p[0], p[1], p.slice(2).join(' '), key); } catch (e) { r = null; }
    if (r && !r.error && !r.none) { r.fx = Date.now(); upd[k] = JSON.stringify(r); ok++; }
  });
  if (Object.keys(upd).length) props.setProperties(upd, false);
  props.setProperty('BLD_VER', String((+props.getProperty('BLD_VER') || 0) + 1));
  CacheService.getScriptCache().remove('bldVer');
  cacheClear_();
  if (left) Logger.log('⏸ %s곳 새로 받음, %s곳 남음 → refreshAllFloors를 한 번 더 실행해 주세요.', ok, left);
  else { props.deleteProperty('FLR_FIX_AT'); Logger.log('✅ 층별 현황 다시 받기 완료: %s곳', ok); }
}
function setupBuilding() {
  const props = PropertiesService.getScriptProperties();
  const key = String(BLD_SETUP_KEY || '').trim() || props.getProperty('BLD_KEY');
  if (!key) { Logger.log('❌ BLD_SETUP_KEY 따옴표 안에 공공데이터포털 인증키를 붙여넣고 저장한 뒤 다시 실행해 주세요.'); return; }
  const t = bldFetch_('강남구', '신사동', '578-1', key);   // 부동산다움 사무소 건물로 시험
  if (!t || t.error) { Logger.log('❌ 건축물대장 조회 실패: %s\n인증키가 맞는지, [국토교통부_건축HUB_건축물대장정보 서비스] 활용신청이 승인됐는지 확인해 주세요. (승인 직후에는 1~2시간 걸릴 수 있음)', t ? t.error : '응답 없음'); return; }
  props.setProperty('BLD_KEY', key);
  Logger.log('✅ 건축물대장 연결 완료 (시험: 신사동 578-1 → %s, 사용승인 %s, 용도 %s)', t.floors, t.approval, t.usage);
  // 공개 매물 전체를 미리 조회
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sh = ss.getSheetByName(CONFIG.SHEET_NAME) || ss.getSheets().filter(function (x) { return x.getName().trim() === CONFIG.SHEET_NAME; })[0];
  const v = sh.getDataRange().getDisplayValues(), h = v[0].map(function (x) { return String(x).trim(); });
  const c = function (n) { return h.indexOf(n); };
  Object.keys(props.getProperties()).forEach(function (k) { if (k.indexOf('bld:') === 0) props.deleteProperty(k); });   // 예전 형식 정리
  const store = bldStore_(); let ok = 0, miss = 0, noFl = 0, stopped = false; const t0 = Date.now(), seen = {};
  for (let r = 1; r < v.length; r++) {
    if (Date.now() - t0 > 270000) { stopped = true; break; }   // 4.5분 넘으면 멈추고 저장 (실행 시간 제한 6분)
    if (String(v[r][c('상태')]).trim() !== '진행') continue;
    const gu = String(v[r][c('구')] || CONFIG.DEFAULT_GU).trim(), dong = String(v[r][c('동')]).replace(/\s+/g, ''), jb = String(v[r][c('지번')]).trim();
    if (!dong || !jb) continue;
    const ak = gu + dong + jb; if (seen[ak]) continue; seen[ak] = 1;
    const info = store.get(gu, dong, jb, 9999);
    if (info && !info.none) { ok++; if (!(info.reg && info.reg.fl && info.reg.fl.length)) noFl++; } else miss++;
  }
  store.flush();
  cacheClear_();
  if (stopped) Logger.log('⏸ 시간이 오래 걸려 여기까지 저장했습니다 (%s건). setupBuilding을 한 번 더 실행하면 이어서 조회합니다.', ok);
  else Logger.log('✅ 건물 %s곳 정보 저장 (층별 현황 없는 건물 %s곳), 대장에서 찾지 못한 지번 %s곳. 이제 BLD_SETUP_KEY 따옴표 안을 비우고 저장해 주세요.', ok, noFl, miss);
}
// 건축HUB 오픈API 한 번 호출 → item 배열 (없으면 [], 오류면 { error })
// 강남·서초 밖의 동: 네이버 주소검색으로 좌표 → 네이버 역지오코딩(법정동)으로 법정동코드 10자리를 찾아 저장 (한 번 찾으면 계속 사용)
//  ※ 네이버클라우드 Maps Application 에 「Reverse Geocoding」도 켜져 있어야 함
function bjdLookup_(gu, dong, jibun) {
  const props = PropertiesService.getScriptProperties(), pk = 'BJD2:' + gu + ' ' + dong;
  let code = props.getProperty(pk);
  if (!code) {
    const secret = props.getProperty('NAVER_SECRET'); if (!secret) return { error: '법정동코드 없음: ' + gu + ' ' + dong + ' (네이버 키 미설정)' };
    const addr = (/시$/.test(gu) || /시 /.test(gu) ? '' : '서울특별시 ') + gu + ' ' + dong + ' ' + String(jibun || '').replace(/\s*외.*$/, '').split(/[,\s]/)[0];
    const pt = naverGeocode_(addr, secret); if (!pt) return { error: '법정동코드 없음: ' + gu + ' ' + dong + ' (주소 검색 실패)' };
    const hosts = ['https://maps.apigw.ntruss.com/map-reversegeocode/v2/gc', 'https://naveropenapi.apigw.ntruss.com/map-reversegeocode/v2/gc'];
    let denied = false;
    for (let i = 0; i < hosts.length && !code; i++) {
      try {
        const r = UrlFetchApp.fetch(hosts[i] + '?coords=' + pt.lng + ',' + pt.lat + '&orders=legalcode&output=json', { muteHttpExceptions: true,
          headers: { 'x-ncp-apigw-api-key-id': CONFIG.NAVER_KEY_ID, 'x-ncp-apigw-api-key': secret } });
        if (r.getResponseCode() === 401 || r.getResponseCode() === 403) { denied = true; continue; }
        if (r.getResponseCode() !== 200) continue;
        const j = JSON.parse(r.getContentText()), it = (j.results || [])[0];
        const id = it && it.code && String(it.code.id || ''), a3 = it && it.region && it.region.area3 && it.region.area3.name;
        if (/^\d{10}$/.test(id) && (!a3 || a3 === dong)) code = id;
      } catch (e) { }
    }
    if (!code) return { error: '법정동코드 없음: ' + gu + ' ' + dong + (denied ? ' (네이버 Maps에서 Reverse Geocoding 사용 설정 필요)' : '') };
    try { props.setProperty(pk, code); } catch (e) { }
  }
  const o = {}; o[dong] = code.slice(5); return [code.slice(0, 5), o];
}
function bldApi_(op, g, dong, m, key) {
  const pad = function (n) { return ('0000' + (n || '0')).slice(-4); };
  const base = BLD_API.replace(/[^\/]+$/, op) + '?serviceKey=' + encodeURIComponent(key) + '&sigunguCd=' + g[0] + '&bjdongCd=' + g[1][dong] +
    '&platGbCd=' + (m[1] ? '1' : '0') + '&bun=' + pad(m[2]) + '&ji=' + pad(m[3]) + '&numOfRows=100&_type=json';
  let all = [];
  for (let pg = 1; pg <= 10; pg++) {   // 층별개요는 층마다 용도가 여러 줄이라 100줄을 넘기도 함 → 끝까지 이어서 받음
    let res;
    try { res = UrlFetchApp.fetch(base + '&pageNo=' + pg, { muteHttpExceptions: true }); } catch (e) { return { error: String(e) }; }
    const txt = res.getContentText();
    if (res.getResponseCode() !== 200) return { error: 'HTTP ' + res.getResponseCode() + ' ' + txt.slice(0, 120) };
    let j; try { j = JSON.parse(txt); } catch (e) { return { error: '응답 형식: ' + txt.slice(0, 160) }; }
    const hd = j.response && j.response.header;
    if (hd && hd.resultCode && hd.resultCode !== '00') return { error: hd.resultCode + ' ' + hd.resultMsg };
    const body = j.response && j.response.body;
    let items = body && body.items && body.items.item;
    if (!items) break;
    if (!Array.isArray(items)) items = [items];
    all = all.concat(items.filter(function (b) { return b && typeof b === 'object'; }));
    const total = +(body.totalCount || 0);
    if (!total || all.length >= total || items.length < 100) break;
  }
  return all;
}
// 지번 → 건축물대장 요약 (표제부 + 층별현황 + 지역지구)
//  ※ 소유자현황·변동현황·구조현황·인증현황·관리현황은 가져오지 않음. 지번·도로명·건물명도 저장하지 않음.
function bldFetch_(gu, dong, jibun, key) {
  const g = (BJD[gu] && BJD[gu][1][dong]) ? BJD[gu] : bjdLookup_(gu, dong, jibun); if (!g || g.error) return { error: (g && g.error) || ('법정동코드 없음: ' + gu + ' ' + dong) };
  // 지번이 여러 필지(예: 722-4, 722-18, 722-19)면 앞에서부터 차례로 찾아 대장이 있는 필지를 씀
  const lots = String(jibun).split(/[,，、\/]+/).map(function (x) { return x.trim(); }).filter(Boolean);
  let m = null, items = [], best = -1;
  const big = function (it) { const mn = it.filter(function (b) { return String(b.mainAtchGbCdNm || '').indexOf('주') === 0; }); return (mn.length ? mn : it).reduce(function (a, b) { return Math.max(a, +b.totArea || 0); }, 0); };
  for (let i = 0; i < lots.length && i < 8; i++) {   // 여러 필지면 모든 필지를 찾아 가장 큰 주건축물이 있는 필지를 씀 (지번 순서를 바꿔도 같은 건물)
    const mm = /^(산)?\s*(\d+)(?:-(\d+))?/.exec(lots[i]); if (!mm) continue;
    const it = bldApi_('getBrTitleInfo', g, dong, mm, key);
    if (it.error) { if (!m) return it; continue; }
    m = m || mm;
    if (it.length) { const a = big(it); if (a > best) { best = a; m = mm; items = it; } if (lots.length === 1) break; }
  }
  if (!m) return { error: '지번 형식' };
  if (!items.length) return { none: true };   // 대장에 건물이 없는 지번 (나대지·미등재 등)
  const main = items.filter(function (b) { return String(b.mainAtchGbCdNm || '').indexOf('주') === 0; });
  const list = (main.length ? main : items).sort(function (a, b) { return (+b.totArea || 0) - (+a.totArea || 0); });
  const b = list[0], n = function (v) { return +v || 0; }, t = function (v) { return String(v == null ? '' : v).trim(); };
  const day = function (v) { const d = t(v); return /^\d{8}$/.test(d) ? d.slice(0, 4) + '.' + d.slice(4, 6) + '.' + d.slice(6, 8) : ''; };
  const r1 = function (v) { return n(v) ? Math.round(n(v) * 100) / 100 : 0; };
  const park = n(b.indrMechUtcnt) + n(b.oudrMechUtcnt) + n(b.indrAutoUtcnt) + n(b.oudrAutoUtcnt);
  const reg = {
    kind: t(b.regstrKindCdNm), purp: t(b.mainPurpsCdNm), etc: t(b.etcPurps).slice(0, 80), strct: t(b.strctCdNm), roof: t(b.roofCdNm || b.etcRoof).slice(0, 30),
    grnd: n(b.grndFlrCnt), ugrnd: n(b.ugrndFlrCnt), heit: r1(b.heit),
    plat: r1(b.platArea), arch: r1(b.archArea), tot: r1(b.totArea), vlTot: r1(b.vlRatEstmTotArea), bc: r1(b.bcRat), vl: r1(b.vlRat),
    pms: day(b.pmsDay), stcns: day(b.stcnsDay), apr: day(b.useAprDay),
    elR: n(b.rideUseElvtCnt), elE: n(b.emgenUseElvtCnt),
    pkIA: n(b.indrAutoUtcnt), pkIM: n(b.indrMechUtcnt), pkOA: n(b.oudrAutoUtcnt), pkOM: n(b.oudrMechUtcnt),
    atch: n(b.atchBldCnt), atchA: r1(b.atchBldArea), hhld: n(b.hhldCnt), fmly: n(b.fmlyCnt), ho: n(b.hoCnt),
    zone: '', fl: [], flTried: true
  };
  // 층별 현황 (같은 동의 주건축물만)
  try {
    let fl = bldApi_('getBrFlrOulnInfo', g, dong, m, key);
    if (fl.error) { Utilities.sleep(800); fl = bldApi_('getBrFlrOulnInfo', g, dong, m, key); }   // 일시 오류면 한 번 더
    if (fl.error) reg.flTried = false;   // 조회 실패 → 다음에 다시 조회 (예전에는 빈 층별 현황이 30일 동안 그대로 남았음)
    if (!fl.error) {
      const dn = t(b.dongNm);
      const fk = function (f) { const gb = String(f.flrGbCd); return gb === '10' ? -n(f.flrNo) : gb === '30' ? 10000 + n(f.flrNo) : n(f.flrNo); };
      const fnm = function (f) { return t(f.flrNoNm) || ((String(f.flrGbCd) === '10' ? '지하' : '') + n(f.flrNo) + '층'); };
      const fuse = function (f) { return (t(f.mainPurpsCdNm) + (t(f.etcPurps) && t(f.etcPurps) !== t(f.mainPurpsCdNm) ? ' (' + t(f.etcPurps) + ')' : '')).slice(0, 50); };
      // 같은 층·같은 용도 줄은 면적을 합쳐 한 줄로 (홈페이지도 같은 용도끼리 합쳐 보여 줌) → 지하 4층~지상 10층처럼 줄이 많아도 모든 층이 들어감
      const groups = {}, order = [];
      fl.filter(function (f) { return (!dn || t(f.dongNm) === dn) && String(f.mainAtchGbCdNm || '주').indexOf('주') === 0 && n(f.area) > 0; })
        .sort(function (a, c) { return fk(a) - fk(c); })   // 지하 깊은 층 → 지상 → 옥탑 순서
        .forEach(function (f) {
          const nm = fnm(f), u = fuse(f), gk = nm.replace(/\s+/g, '');
          if (!groups[gk]) { groups[gk] = { nm: nm, segs: {}, so: [] }; order.push(gk); }
          const g2 = groups[gk];
          if (g2.segs[u] == null) { g2.segs[u] = 0; g2.so.push(u); }
          g2.segs[u] += +f.area || 0;
        });
      // 스크립트 속성 한 칸(9KB)에 들어가도록: 넘치면 층마다 면적 큰 용도부터 남기고 나머지는 「기타」로 합침 (층과 층 면적 합계는 그대로)
      const build = function (maxSeg) {
        const out = [];
        order.forEach(function (gk) {
          const g2 = groups[gk], segs = g2.so.map(function (u) { return [u, g2.segs[u]]; });
          let keep = segs;
          if (segs.length > maxSeg) {
            const sorted = segs.slice().sort(function (a, c) { return c[1] - a[1]; });
            keep = sorted.slice(0, Math.max(1, maxSeg - 1));
            const rest = sorted.slice(keep.length).reduce(function (s2, x) { return s2 + x[1]; }, 0);
            if (rest > 0) keep.push(['기타 (공용부분 등)', rest]);
          }
          keep.forEach(function (x) { out.push([g2.nm, '', x[0], r1(x[1])]); });
        });
        return out;
      };
      let maxSeg = 12; reg.fl = build(maxSeg);
      while (maxSeg > 1 && JSON.stringify(reg.fl).length > 5500) { maxSeg--; reg.fl = build(maxSeg); }
    }
  } catch (e) { /* 층별 실패해도 표제부는 사용 */ }
  // 지역·지구·구역
  try {
    let z = bldApi_('getBrJijiguInfo', g, dong, m, key);
    if (z.error) { Utilities.sleep(800); z = bldApi_('getBrJijiguInfo', g, dong, m, key); }
    if (!z.error) reg.zone = z.map(function (x) { return t(x.jijiguCdNm || x.etcJijigu); }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).slice(0, 4).join(', ');
  } catch (e) { }
  return {
    floors: (reg.grnd ? '지상 ' + reg.grnd + '층' : '') + (reg.ugrnd ? ' / 지하 ' + reg.ugrnd + '층' : ''),
    approval: reg.apr, usage: reg.purp, structure: reg.strct,
    elev: reg.elR + reg.elE, park: park, totArea: reg.tot ? Math.round(reg.tot * 10) / 10 : 0,
    reg: reg, at: Date.now()
  };
}
// 건물 정보 저장소 (스크립트 속성 'bld2:' — 시트에는 쓰지 않음)
// 스크립트 속성 저장 (한도 500KB): 꽉 차면 못 찾은 좌표·건물 없음 기록 등 다시 만들 수 있는 것부터 지우고 다시 저장.
// 그래도 안 되면 6시간 캐시에만 보관 — 저장 실패로 홈페이지 목록 전체가 멈추지 않게 함
function propsSave_(props, added) {
  try { props.setProperties(added, false); return true; } catch (e) { }
  try {
    const all = props.getProperties(), del = [];
    Object.keys(all).forEach(function (k) {
      const v = all[k];
      if (/^n?geo:/.test(k) && v === '0,0') del.push(k);
      else if (/^bld2:/.test(k) && /"none":true/.test(v)) del.push(k);
      else if (/^geo:/.test(k) && all['n' + k]) del.push(k);   // 네이버 좌표가 있으면 구글 좌표는 필요 없음
    });
    del.forEach(function (k) { try { props.deleteProperty(k); } catch (x) { } });
    Logger.log('스크립트 속성 정리: %s개 삭제', del.length);
    props.setProperties(added, false); return true;
  } catch (e) { }
  try { const c = CacheService.getScriptCache(), o = {}; Object.keys(added).forEach(function (k) { if (added[k].length < 90000) o['pc:' + k.slice(0, 240)] = added[k]; }); c.putAll(o, 21600); } catch (e) { }
  Logger.log('⚠ 스크립트 속성 저장 공간이 가득 찼습니다 (새 좌표·건물 정보는 6시간 캐시에만 보관)');
  return false;
}
function propsCache_(keys) { try { return CacheService.getScriptCache().getAll(keys.map(function (k) { return 'pc:' + k.slice(0, 240); })); } catch (e) { return {}; } }
function bldStore_() {
  const props = PropertiesService.getScriptProperties(), all = props.getProperties(), key = all['BLD_KEY'], added = {};
  let budget = BLD_PER_BUILD;
  return {
    get: function (gu, dong, jibun, maxNew) {
      let k = 'bld2:' + gu + ' ' + dong + ' ' + jibun;
      let v = added[k] || all[k], o = null;
      if (!v && /[,，、\/]/.test(jibun)) {   // 여러 필지 지번의 순서만 바뀐 경우: 예전 순서로 저장해 둔 대장을 그대로 씀
        const lotSet = function (x) { return String(x).split(/[,，、\/]+/).map(function (y) { return y.replace(/\s+/g, ''); }).filter(Boolean).sort().join(','); };
        const want = lotSet(jibun), pre = 'bld2:' + gu + ' ' + dong + ' ';
        const alt = Object.keys(added).concat(Object.keys(all)).filter(function (x) { return x.indexOf(pre) === 0 && lotSet(x.slice(pre.length)) === want; })[0];
        if (alt) { v = added[alt] || all[alt]; k = alt; }
      }
      if (!v) { const pc = propsCache_([k])['pc:' + k]; if (pc) v = pc; }   // 속성이 가득 찼을 때 캐시에 둔 대장
      if (v) { try { o = JSON.parse(v); } catch (e) { o = null; } }
      // 예전 형식(층별 정보 없음)은 다시 조회, 대장에 건물이 없는 지번은 30일마다 재확인
      const noFl = o && o.reg && !(o.reg.fl && o.reg.fl.length);   // 층별 현황이 비어 있으면 하루 뒤 다시 확인
      const oldMulti = o && o.none && !o.v2 && /[,，、\/]/.test(jibun);   // 여러 필지 지번은 예전에 첫 필지만 찾아봤음 → 다시 확인
      const fresh = !oldMulti && o && (o.none || (o.reg && ((o.reg.fl && o.reg.fl.length) || o.reg.flTried))) && (Date.now() - (o.at || 0)) < (noFl ? 1 : BLD_REFRESH_DAYS) * 864e5;
      if (fresh || !key) return o;
      const lim = maxNew != null ? maxNew : budget;
      if (lim <= 0) return o;
      if (maxNew == null) budget--;
      let r; try { r = bldFetch_(gu, dong, jibun, key); } catch (e) { r = { error: String(e) }; }
      if (r && !r.error) { added[k] = JSON.stringify(r.none ? { none: true, at: Date.now(), v2: 1 } : r); return r.none ? null : r; }
      return o;   // 조회 실패 시 예전 값 유지
    },
    count: function () { return Object.keys(added).length; },
    flush: function () { if (Object.keys(added).length) propsSave_(props, added); }
  };
}

function setupNaver() {
  var props = PropertiesService.getScriptProperties();
  var secret = String(NAVER_SETUP_SECRET || '').trim() || props.getProperty('NAVER_SECRET');
  if (!secret) { Logger.log('❌ NAVER_SETUP_SECRET 따옴표 안에 Client Secret을 붙여넣고 저장한 뒤 다시 실행해 주세요.'); return; }
  var test = naverGeocode_('서울특별시 강남구 신사동 578-1', secret);
  if (!test) { Logger.log('❌ 네이버 주소검색에 실패했습니다. Client ID(%s)와 Client Secret이 같은 Application의 것인지, 그 Application에 Geocoding이 켜져 있는지 확인해 주세요.', CONFIG.NAVER_KEY_ID); return; }
  props.setProperty('NAVER_SECRET', secret);
  Logger.log('✅ 네이버 주소검색 연결 완료 (신사동 578-1 → %s, %s)', test.lat, test.lng);
  cacheClear_();
  var d = buildListings_();
  cachePut_(JSON.stringify(d));
  Logger.log('✅ 매물 %s건 위치를 네이버 좌표로 다시 계산했습니다. 좌표를 못 찾은 매물: %s', d.count, d.skipped.join(', ') || '없음');
  Logger.log('이제 위의 NAVER_SETUP_SECRET 따옴표 안의 값을 지우고 저장해 주세요.');
}

function naverGeocode_(addr, secret) {
  secret = secret || PropertiesService.getScriptProperties().getProperty('NAVER_SECRET');
  if (!secret) return null;
  var hosts = ['https://maps.apigw.ntruss.com/map-geocode/v2/geocode', 'https://naveropenapi.apigw.ntruss.com/map-geocode/v2/geocode'];
  for (var i = 0; i < hosts.length; i++) {
    try {
      var r = UrlFetchApp.fetch(hosts[i] + '?query=' + encodeURIComponent(addr), {
        muteHttpExceptions: true,
        headers: { 'x-ncp-apigw-api-key-id': CONFIG.NAVER_KEY_ID, 'x-ncp-apigw-api-key': secret, 'Accept': 'application/json' }
      });
      if (r.getResponseCode() !== 200) continue;
      var j = JSON.parse(r.getContentText());
      var a = j.addresses && j.addresses[0];
      return a ? { lat: +a.y, lng: +a.x } : false;   // false = 주소는 조회됐지만 결과 없음
    } catch (e) { /* 다음 주소로 시도 */ }
  }
  return null;
}

/* ---------- 텔레그램 설정 (설치 3~4단계) ---------- */
// ↓ 따옴표 안에 BotFather가 준 토큰을 붙여넣고 저장 → setupTelegram 실행 → 성공하면 다시 비우고 저장
const TELEGRAM_SETUP_TOKEN = '';

function setupTelegram() {
  var props = PropertiesService.getScriptProperties();
  var token = String(TELEGRAM_SETUP_TOKEN || '').trim() || props.getProperty('TELEGRAM_TOKEN');
  if (!/^\d+:[\w-]{20,}$/.test(token || '')) { Logger.log('❌ TELEGRAM_SETUP_TOKEN 따옴표 안에 토큰(숫자:영문 형태)을 붙여넣고 저장한 뒤 다시 실행해 주세요.'); return; }
  var me = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getMe', { muteHttpExceptions: true }).getContentText());
  if (!me.ok) { Logger.log('❌ 토큰이 올바르지 않습니다. BotFather가 준 토큰을 다시 확인해 주세요.'); return; }
  props.setProperty('TELEGRAM_TOKEN', token);
  Logger.log('✅ 토큰 저장 완료 (봇: @%s)', me.result.username);

  var r = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getUpdates', { muteHttpExceptions: true }).getContentText());
  var chats = {};
  (r.result || []).forEach(function (u) {
    var c = (u.message || u.channel_post || (u.my_chat_member || {}) ).chat;
    if (c) chats[c.id] = c.title || [c.first_name, c.last_name].filter(Boolean).join(' ') || String(c.id);
  });
  var ids = Object.keys(chats);
  if (!ids.length) { Logger.log('⚠️ 대화방을 찾지 못했습니다. 텔레그램에서 @%s 봇과 대화방을 열어 [시작]을 누르거나 아무 메시지나 보낸 뒤 setupTelegram을 다시 실행해 주세요.', me.result.username); return; }
  // 단체방(음수 번호)이 있으면 단체방을 우선 사용
  var pick = ids.filter(function (x) { return Number(x) < 0; })[0] || ids[ids.length - 1];
  props.setProperty('TELEGRAM_CHAT_ID', pick);
  ids.forEach(function (x) { Logger.log('대화방: %s (%s)%s', x, chats[x], x === pick ? '  ← 알림 받을 곳으로 저장' : ''); });
  telegramSend_('✅ <b>부동산다움 홈페이지 알림 연결 완료</b>\n이제 홈페이지 상담이 접수되면 여기로 알려드립니다.');
  Logger.log('✅ 텔레그램으로 연결 완료 메시지를 보냈습니다. 이제 위의 TELEGRAM_SETUP_TOKEN 토큰을 지우고 저장해 주세요.');
}
// 다른 대화방으로 바꾸고 싶을 때: 아래 따옴표에 번호를 넣고 실행
function setTelegramChatId() { var id = ''; if (id) { PropertiesService.getScriptProperties().setProperty('TELEGRAM_CHAT_ID', id); Logger.log('저장: %s', id); } else Logger.log('함수 안의 id 따옴표에 대화방 번호를 넣고 실행해 주세요.'); }

/* ---------- 상담 접수 (홈페이지 → 임차 희망 시트 + 텔레그램) ---------- */
function doPost(e) {
  var res;
  try { const d = JSON.parse((e && e.postData && e.postData.contents) || '{}'); res = d && d.type === 'gsIngest' ? gsIngest_(d) : d && d.type === 'gsSync' ? gsSync_(d) : d && d.type === 'gsSaleIngest' ? gssIngest_(d) : d && d.type === 'gsSaleSync' ? gssSync_(d) : d && d.type === 'landPut' ? landPut_(d) : handleInquiry_(d); }
  catch (err) { res = { ok: false, error: '접수 처리 중 오류가 발생했습니다. 전화로 문의해 주세요.' }; console.error(err); }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

function handleInquiry_(d) {
  var clean = function (v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max); };
  // 1) 스팸 차단: 숨은 함정칸이 채워졌거나, 너무 빨리 제출된 경우 → 조용히 성공처럼 응답하고 버림
  if (clean(d.website, 200)) return { ok: true };
  if (!(Number(d.elapsed) >= CONFIG.INQUIRY_MIN_SECONDS * 1000)) return { ok: true };

  var name = clean(d.name, 30), phone = clean(d.phone, 20).replace(/[^\d]/g, '');
  var type = clean(d.type, 20), use = clean(d.use, 30), area = clean(d.area, 60), budget = clean(d.budget, 60);
  var region = clean(d.region, 60), memo = clean(d.memo, 1000), listing = clean(d.listing, 40);

  // 2) 필수 항목 확인 (홈페이지에서도 확인하지만 서버에서 한 번 더)
  if (!name) return { ok: false, field: 'name', error: '이름을 입력해 주세요.' };
  if (!/^(01[016789]\d{7,8}|0[2-6][0-9]?\d{6,8})$/.test(phone)) return { ok: false, field: 'phone', error: '연락처를 정확히 입력해 주세요.' };
  if (d.agree !== true) return { ok: false, field: 'agree', error: '개인정보 수집·이용에 동의해 주세요.' };
  if (/https?:\/\/|www\./i.test(name + ' ' + memo) && memo.length < 20) return { ok: true };   // 링크만 남기는 광고성 글

  // 3) 중복·폭주 방지
  var cache = CacheService.getScriptCache();
  if (cache.get('inq:' + phone)) return { ok: true, dup: true };
  var hourKey = 'inq-hour:' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMddHH');
  var count = Number(cache.get(hourKey) || 0);
  if (count >= CONFIG.INQUIRY_HOURLY_LIMIT) return { ok: false, error: '지금은 접수가 많습니다. 전화(02-555-1165)로 문의해 주세요.' };

  // 4) 시트에 저장
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    var sh = ss.getSheetByName(CONFIG.INQUIRY_SHEET) ||
      ss.getSheets().filter(function (x) { return x.getName().trim() === CONFIG.INQUIRY_SHEET; })[0];
    if (!sh) throw new Error('시트를 찾을 수 없습니다: ' + CONFIG.INQUIRY_SHEET);
    var top = sh.getRange(1, 1, Math.min(5, sh.getLastRow() || 1), sh.getLastColumn() || 1).getDisplayValues();
    var hr = top.findIndex(function (r) { return r.some(function (c) { return String(c).trim() === '성명'; }); });
    if (hr < 0) throw new Error('[임차 희망] 시트에서 "성명" 머리글을 찾지 못했습니다.');
    var head = top[hr].map(function (h) { return String(h).replace(/\s+/g, ' ').trim(); });
    var col = function (re) { for (var i = 0; i < head.length; i++) if (re.test(head[i])) return i; return -1; };

    var now = new Date();
    var dateText = Utilities.formatDate(now, 'Asia/Seoul', 'yyyy. M. d');
    var kind = /매수/.test(type) ? '매수' : /매도/.test(type) ? '매도' : /임대/.test(type) && /의뢰|건물주/.test(type) ? '임대' : '임차';
    var phoneText = phone.replace(/^(02)(\d{3,4})(\d{4})$/, '$1-$2-$3').replace(/^(0\d{2})(\d{3,4})(\d{4})$/, '$1-$2-$3');
    var note = '[홈페이지 ' + Utilities.formatDate(now, 'Asia/Seoul', 'HH:mm') + ' 접수]' + (listing ? ' 매물번호 ' + listing + ' /' : '') + (memo ? ' ' + memo : '');

    var row = new Array(head.length).fill('');
    var put = function (re, v) { var i = col(re); if (i >= 0 && v !== '') row[i] = v; };
    var di = col(/^방문일/); if (di >= 0) row[di] = new Date(Utilities.formatDate(now, 'Asia/Seoul', "yyyy-MM-dd'T'00:00:00"));   // 날짜 형식 열에 맞춰 날짜 값으로 저장
    put(/^구분/, kind);
    put(/^성명/, name);
    put(/^연락처/, phoneText);
    put(/^희망 ?평수/, area);
    put(/^예산/, budget);
    put(/^문의 ?유형/, use);
    put(/^희망 ?위치/, region);
    put(/^특이사항/, note);
    var ci = col(/^컨택/); if (ci >= 0) row[ci] = false;
    row = row.map(function (v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; });   // 수식 삽입 방지

    sh.appendRow(row);
    var last = sh.getLastRow();
    // 표(유형이 지정된 열)로 만든 시트는 체크박스가 자동이라 따로 설정하지 않음
    if (ci >= 0) { try { var cell = sh.getRange(last, ci + 1); if (!cell.getDataValidation()) cell.insertCheckboxes(); } catch (e) { /* 표의 체크박스 열: 자동 적용 */ } }
  } finally { lock.releaseLock(); }

  cache.put('inq:' + phone, '1', CONFIG.INQUIRY_SAME_PHONE_MIN * 60);
  cache.put(hourKey, String(count + 1), 3600);

  // 5) 텔레그램 알림 (실패해도 접수는 유지)
  try {
    telegramSend_([
      '🏢 <b>홈페이지 상담 접수</b>',
      '',
      '이름: ' + esc_(name),
      '연락처: ' + esc_(phoneText),
      '문의: ' + esc_(type || '-') + ' · ' + esc_(use || '-'),
      '희망 지역: ' + esc_(region || '-'),
      '면적·예산: ' + esc_([area, budget].filter(Boolean).join(' / ') || '-'),
      listing ? '매물번호: ' + esc_(listing) : null,
      memo ? '\n' + esc_(memo) : null,
      '',
      '<i>' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'M월 d일 HH:mm') + ' · 매물장 [임차 희망]에 저장됨</i>'
    ].filter(function (x) { return x !== null; }).join('\n'));
  } catch (err) { console.error('텔레그램 알림 실패', err); }

  return { ok: true };
}

function telegramSend_(html) {
  var p = PropertiesService.getScriptProperties();
  var token = p.getProperty('TELEGRAM_TOKEN'), chat = p.getProperty('TELEGRAM_CHAT_ID');
  if (!token || !chat) throw new Error('스크립트 속성에 TELEGRAM_TOKEN / TELEGRAM_CHAT_ID가 없습니다.');
  var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post', muteHttpExceptions: true,
    payload: { chat_id: chat, text: html, parse_mode: 'HTML', disable_web_page_preview: 'true' }
  });
  if (r.getResponseCode() !== 200) throw new Error('텔레그램 응답 ' + r.getResponseCode() + ': ' + r.getContentText());
}
function esc_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

// 설치 4단계: 봇에게 메시지를 보낸 뒤 실행 → 실행 로그에 chat id 표시
function telegramFindChatId() {
  var token = PropertiesService.getScriptProperties().getProperty('TELEGRAM_TOKEN');
  if (!token) { Logger.log('먼저 스크립트 속성에 TELEGRAM_TOKEN을 넣어 주세요.'); return; }
  var r = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getUpdates', { muteHttpExceptions: true }).getContentText());
  var seen = {};
  (r.result || []).forEach(function (u) {
    var c = (u.message || u.channel_post || u.my_chat_member || {}).chat;
    if (c && !seen[c.id]) { seen[c.id] = 1; Logger.log('chat id: %s  (%s)', c.id, c.title || [c.first_name, c.last_name].filter(Boolean).join(' ')); }
  });
  if (!Object.keys(seen).length) Logger.log('대화 기록이 없습니다. 텔레그램에서 봇에게 아무 메시지나 보낸 뒤 다시 실행해 주세요.');
}
// 설치 5단계
function telegramTest() { telegramSend_('✅ <b>부동산다움 홈페이지 알림 연결 완료</b>\n이제 홈페이지 상담이 접수되면 여기로 알려드립니다.'); Logger.log('보냈습니다. 텔레그램을 확인하세요.'); }
// 설치 6단계: 시트 저장 + 알림 전체 테스트
function inquiryTest() {
  CacheService.getScriptCache().remove('inq:01000000000');
  Logger.log(JSON.stringify(handleInquiry_({ name: '테스트', phone: '010-0000-0000', type: '임차 (매물 찾기)', use: '병의원', region: '압구정역', area: '50평', budget: '월 600만', memo: '설치 테스트입니다. 확인 후 이 줄을 지워 주세요.', agree: true, elapsed: 10000, website: '' })));
}

/* ---------- 편집기에서 직접 실행하는 함수 ---------- */
// 홈페이지에 바로 반영 (10분 기다리지 않고)
function refreshNow() {
  try { const n = sharePhotos_(); if (n) Logger.log('사진 %s장을 공개로 바꿨습니다.', n); } catch (e) { /* 사진 폴더 설정 전 */ }
  const data = buildListings_();
  cachePut_(JSON.stringify(data));
  Logger.log('%s건 반영. 좌표를 못 찾은 매물: %s', data.count, data.skipped.join(', ') || '없음');
}
// 홈페이지에 공개될 목록 확인 (실행 로그에 표시)
function previewListings() {
  const d = buildListings_();
  Logger.log('홈페이지 공개 목록 %s건', d.count);
  d.items.forEach(function (i) { Logger.log('[%s] %s | %s / %s | %s', i.id, i.title, i.depText, i.rentText, i.catLabel); });
  if (d.skipped.length) Logger.log('좌표를 못 찾아 빠진 매물: %s', d.skipped.join(', '));
}
// 좌표 저장소 비우기 (주소 변환을 처음부터 다시 하고 싶을 때)
function clearCoords() {
  PropertiesService.getScriptProperties().getKeys().forEach(function (k) {
    if (k.indexOf('geo:') === 0 || k.indexOf('ngeo:') === 0) PropertiesService.getScriptProperties().deleteProperty(k);
  });
  Logger.log('좌표 저장소를 비웠습니다.');
}

/* ---------- 목록 만들기 ---------- */
function buildListings_(opt) {
  opt = opt || {};
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sh = ss.getSheetByName(CONFIG.SHEET_NAME) ||
    ss.getSheets().filter(function (x) { return x.getName().trim() === CONFIG.SHEET_NAME; })[0];
  if (!sh) throw new Error('시트를 찾을 수 없습니다: ' + CONFIG.SHEET_NAME);
  const values = sh.getDataRange().getDisplayValues();
  const head = values[0].map(function (h) { return String(h).trim(); });
  const idx = function (name) { return head.indexOf(name); };
  const C = {};
  ['상태', '날짜', '광고', '홈페이지', '구', '동', '지번', '건물명', '층', '전용', '보증금', '월세', '관리비',
    '권리금', '주차', '엘베', '분류', '제목', '키포인트', '매물번호', '방향', '입주가능일', '화장실', '역거리', '키워드', '특징', '호수', '출처', '종류', '대장층'].forEach(function (k) { C[k] = idx(k); });

  const geo = coordStore_();
  const items = [], skipped = [], usedIds = {}, usedP = {}, jbMap = {}, pmMap = {}, bnMap = {};
  const photos = photoIndex_();
  const bld = bldStore_();
  const addrMap = {};

  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    const get = function (k) { return C[k] >= 0 ? String(row[C[k]] || '').trim() : ''; };
    const st = get('상태'), chk = st === '체크중';   // 체크중: 네이버에서 보낸 확인 전 매물 → 매니저 모드에서만 보임
    if (st !== '진행' && !(opt.priv && chk)) continue;
    const flag = C['홈페이지'] >= 0 ? get('홈페이지') : get('광고');
    const isPub = !chk && /^(TRUE|O|Y|1|예|공개|광고중)$/i.test(flag);
    if (!isPub && !opt.priv) continue;

    const gu = get('구') || CONFIG.DEFAULT_GU;
    const dong = get('동').replace(/\s+/g, '');
    const jibun = get('지번');
    if (!dong || !jibun) continue;
    const addr = '서울특별시 ' + gu + ' ' + dong + ' ' + jibun;
    // 여러 필지 지번(561-16, 561-20)은 주소 전체로 좌표를 못 찾으면 필지 하나씩 찾아봄 (순서를 바꿔도 지도에 그대로 나오게)
    const pt = geo.lookup(addr) || (/[,，、\/]/.test(jibun) ? jibun.split(/[,，、\/]+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4).map(function (l) { return geo.lookup('서울특별시 ' + gu + ' ' + dong + ' ' + l); }).filter(Boolean)[0] || null : null);
    const floor = get('층');
    let id = get('매물번호') || ('D' + shortHash_(addr + '|' + floor).slice(0, 6).toUpperCase());
    // 같은 지번·같은 층 줄이 여러 개일 때: 면적·금액까지 같으면 중복 줄이라 건너뛰고, 다르면(다른 호실) 매물번호 끝에 B, C…를 붙여 구분
    const sig = [dong, jibun, get('호수'), get('전용'), get('보증금'), get('월세')].join('|');   // 「호수」가 다르면 금액이 같아도 다른 매물   // (매물번호 계산 시 한글이 ?로 바뀌어 다른 동끼리 번호가 겹칠 수 있어 동·지번도 비교)
    const U = isPub ? usedIds : usedP;   // 비공개 매물 번호는 공개 매물 번호에 영향을 주지 않게 따로 셈
    if (U[id]) {
      if (U[id].indexOf(sig) >= 0) continue;
      U[id].push(sig);
      id = id + String.fromCharCode(64 + U[id].length);   // 두 번째 → …B, 세 번째 → …C
    } else U[id] = [sig];
    if (opt.priv && isPub) { jbMap[id] = jibun; if (get('권리금')) pmMap[id] = get('권리금'); if (get('건물명')) bnMap[id] = get('건물명'); continue; }   // 매니저 모드: 지번 + 실제 권리금   // 매니저 모드: 공개 매물은 지번만 알려 줌 (본 목록은 공개 피드 그대로)
    if (!isPub && usedIds[id]) id = id + 'P';
    if (!pt) { skipped.push(id); continue; }
    const loc = jitter_(pt, id);
    addrMap['ad_' + id] = gu + '|' + dong + '|' + jibun;   // 업종현황 조회용 (홈페이지로 내보내지 않음)
    const b = bld.get(gu, dong, jibun) || {};

    const area = num_(get('전용'));
    const dep = num_(get('보증금')), rent = num_(get('월세'));
    const prem = get('권리금');
    const noPrem = /무권리/.test(prem) || num_(prem) === 0;
    const cats = categories_(get('분류') || get('종류'), floor);   // 매물장 「종류」(상가·사무실·상가/사무실)
    // 매물장 「키워드」 칸 (예: 병의원, 인테리어, 통임대) → 홈페이지 상세·목록에 표시. 병의원·통임대는 해당 분류에도 보이게
    const tags = (get('키워드') || get('특징')).split(/\s*(?:[,·|]|\/(?!리모델링))\s*/).map(function (x) { return x.trim(); }).filter(function (x, i, a) { return x && x !== '무권리' && a.indexOf(x) === i; }).slice(0, 6);
    tags.forEach(function (t) { const k = /병의원|의원|병원|메디컬/.test(t) ? 'clinic' : (/통임대|사옥/.test(t) ? 'building' : ''); if (k && cats.ids.indexOf(k) < 0) cats.ids.push(k); });

    items.push({
      priv: isPub ? 0 : 1, jb: opt.priv ? jibun : undefined, orig: opt.priv ? (chk ? '체크중' : flag === '비공개' || get('출처') === '비공개' ? '비공개' : '') : undefined,   // 광고 칸 「비공개」 = 매니저 모드 보라 핀
      tags: tags,
      id: id,
      cats: cats.ids,
      catLabel: cats.label,
      title: get('제목') || autoTitle_(dong, floor, area, noPrem, cats.label),
      point: get('키포인트'),
      gu: gu, dong: dong,
      building: CONFIG.SHOW_BUILDING_NAME ? get('건물명') : '', bn: opt.priv ? get('건물명') : undefined,   // bn: 매니저 모드 전용 건물명
      floor: floor, rf: (function (x) { return x && x.replace(/\s+/g, '') !== floor.replace(/\s+/g, '') ? x : undefined; })(get('대장층')),   // 경사지: 건축물대장상 층 (현황층과 다를 때만)
      area: area,
      dep: dep, rent: rent,
      depText: won_(dep), rentText: won_(rent),
      mgmt: tidyMan_(get('관리비')),
      premium: noPrem ? '무권리' : (prem ? '권리금 협의' : ''), pm: opt.priv ? prem : undefined,   // pm: 매니저 모드 전용 실제 권리금
      parking: get('주차').replace(/\?+/g, '').trim(),
      elev: get('엘베'),
      date: get('날짜'),
      // 매물장에 적은 방향·입주가능일·화장실·역거리 (「홈페이지 추천」 탭에 따로 적으면 그 값이 우선)
      direction: get('방향'), moveIn: get('입주가능일'), toilet: get('화장실'), station: get('역거리'),
      // 건축물대장(국토교통부) 기준 — 「홈페이지 추천」 탭에 직접 적으면 그 값이 우선
      totalFloor: b.floors || '', approval: b.approval || '', usage: b.usage || '', structure: b.structure || '',
      totArea: b.totArea || 0, parkTotal: b.park ? b.park + '대' : '', bldElev: b.elev || 0, bldSrc: b.at ? 1 : 0, reg: b.reg || null,
      photos: (photos[id.toUpperCase()] || []).slice(0, CONFIG.MAX_PHOTOS),
      lat: loc.lat, lng: loc.lng
    });
  }
  geo.flush();
  try { CacheService.getScriptCache().putAll(addrMap, 21600); } catch (e) { }
  try { bld.flush(); } catch (e) { /* 저장 공간 부족 등 */ }
  items.sort(function (a, b) { return dateKey_(b.date) - dateKey_(a.date); });
  if (opt.priv) return { updated: new Date().toISOString(), count: items.length, items: items, jb: jbMap, pm: pmMap, bn: bnMap };   // 매니저 모드는 추천 탭을 건드리지 않음
  try {
    const res = syncFeatureSheet_(ss, items);
    items.forEach(function (it) {
      const f = res.feat[it.id]; if (f) { it.featured = true; it.featOrder = f.order; }
      const x = res.extra[it.id];
      if (x) Object.keys(x).forEach(function (k) { if (x[k] !== '') it[k] = x[k]; });   // 제목·특징·상세정보 덮어쓰기
      ['title', 'point', 'desc', 'options', 'station', 'fc'].forEach(function (k) { if (it[k]) it[k] = scrubPublic_(it[k], it.dong); });
    });
  } catch (e) { Logger.log('홈페이지 추천 탭 처리 실패: %s', e); }
  return { updated: new Date().toISOString(), count: items.length, skipped: skipped, items: items };
}

/* ---------- 매물 사진 + 추천 매물 설정 (처음 한 번 실행) ---------- */
function setupHomepageExtras() {
  const props = PropertiesService.getScriptProperties();
  // 1) 사진 폴더
  let folder = photoFolder_();
  if (!folder) { folder = DriveApp.createFolder(CONFIG.PHOTO_FOLDER); Logger.log('✅ 구글 드라이브에 「%s」 폴더를 만들었습니다.', CONFIG.PHOTO_FOLDER); }
  props.setProperty('PHOTO_FOLDER_ID', folder.getId());
  try { folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }
  catch (e) { Logger.log('⚠ 폴더 공개 설정 실패(조직 정책일 수 있음): %s', e); }
  Logger.log('📁 사진 폴더: %s', folder.getUrl());
  // 2) 추천 탭 체크 시 바로 반영되도록 편집 트리거 설치
  const has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'handleFeatureEdit'; });
  if (!has) ScriptApp.newTrigger('handleFeatureEdit').forSpreadsheet(CONFIG.SPREADSHEET_ID).onEdit().create();
  // 3) 목록 다시 만들기 (추천 탭 생성 + 사진 공개 확인)
  sharePhotos_();
  cacheClear_();
  const d = buildListings_();
  cachePut_(JSON.stringify(d));
  const nPhoto = d.items.filter(function (i) { return i.photos.length; }).length;
  const nFeat = d.items.filter(function (i) { return i.featured; }).length;
  Logger.log('✅ 매물장에 「%s」 탭 준비 완료 (매물 %s건). 추천 체크 %s건, 사진 있는 매물 %s건', CONFIG.FEATURE_SHEET, d.count, nFeat, nPhoto);
  Logger.log('이제 [배포] → [배포 관리] → 연필 → 버전 "새 버전" → [배포] 해 주세요.');
}

// 「홈페이지 추천」 탭을 고치면 홈페이지 캐시를 비워 바로 반영 (설치형 트리거가 호출)
function handleFeatureEdit(e) {
  try {
    if (e && e.range && [CONFIG.FEATURE_SHEET, CONFIG.SALE_FEATURE_SHEET].indexOf(e.range.getSheet().getName()) >= 0) cacheClear_();
    if (e && e.range && e.range.getSheet().getName() === HP.SHEET) CacheService.getScriptCache().removeAll(['mgc_n']);   /* 병의원 면적을 직접 고치면 병의원 지도에 바로 반영 */
  } catch (err) { /* 무시 */ }
}

function photoFolder_() {
  const id = PropertiesService.getScriptProperties().getProperty('PHOTO_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* 지워졌으면 이름으로 다시 찾기 */ } }
  const it = DriveApp.getFoldersByName(CONFIG.PHOTO_FOLDER);
  return it.hasNext() ? it.next() : null;
}

// { 매물번호(대문자): [드라이브 파일 ID, …] }  — 이름순 정렬, 첫 장이 대표 사진
function photoIndex_() {   // 드라이브 사진 폴더를 다 훑으면 오래 걸려서 기억해 둠 (새 사진은 warmFeeds가 5분마다 확인)
  const hit = cacheGet_('phx'); if (hit) { try { return JSON.parse(hit); } catch (e) { } }
  const o = photoIndexScan_(); phxPut_(JSON.stringify(o));
  return o;
}
function phxPut_(j) {
  try { const c = CacheService.getScriptCache(), size = 90000, n = Math.ceil(j.length / size), parts = { phx_n: String(n) }; for (let i = 0; i < n; i++) parts['phx_' + i] = j.slice(i * size, (i + 1) * size); c.putAll(parts, 21600); } catch (e) { }
}
function photoIndexScan_() {
  const out = {};
  let folder;
  try { folder = photoFolder_(); } catch (e) { return out; }
  if (!folder) return out;
  const add = function (key, f) { (out[key] = out[key] || []).push({ n: f.getName(), id: f.getId() }); };
  const isImg = function (f) { return /^image\//.test(f.getMimeType()); };
  const files = folder.getFiles();
  while (files.hasNext()) {
    const f = files.next();
    if (!isImg(f)) continue;
    const base = f.getName().replace(/\.[^.]+$/, '').trim();
    const key = base.replace(/(?:[-_ ]\(?\d{1,2}\)?|\s?\(\d{1,2}\))$/, '').trim();   // D437367-1 → D437367
    add(key.toUpperCase(), f);
    if (key !== base) add(base.toUpperCase(), f);   // 매물번호 자체에 -숫자가 있는 경우 대비
  }
  const subs = folder.getFolders();
  while (subs.hasNext()) {
    const sub = subs.next(), key = sub.getName().trim().toUpperCase();
    const fs = sub.getFiles();
    while (fs.hasNext()) { const f = fs.next(); if (isImg(f)) add(key, f); }
  }
  Object.keys(out).forEach(function (k) {
    out[k] = out[k].sort(function (a, b) { return a.n.localeCompare(b.n, 'ko', { numeric: true }); }).map(function (x) { return x.id; });
  });
  return out;
}

// 폴더 안 사진이 공개(링크가 있는 사람 보기)인지 확인하고 아니면 공개로 바꿈
function sharePhotos_() {
  const folder = photoFolder_(); if (!folder) return 0;
  let n = 0;
  const fix = function (f) {
    try { if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK && f.getSharingAccess() !== DriveApp.Access.ANYONE) { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); n++; } } catch (e) { /* 무시 */ }
  };
  const files = folder.getFiles(); while (files.hasNext()) fix(files.next());
  const subs = folder.getFolders();
  while (subs.hasNext()) { const sub = subs.next(); fix(sub); const fs = sub.getFiles(); while (fs.hasNext()) fix(fs.next()); }
  return n;
}

// 「홈페이지 추천」 탭: 공개 매물 목록 + [추천] 체크박스 + [순서] + 홈페이지 상세페이지용 입력 칸(K열부터)
//  - 체크·순서·입력 내용은 매물번호 기준으로 유지됩니다.
//  - 광고가 내려간 매물도 입력 내용이 있으면 맨 아래 "(비공개)" 줄로 남겨 두어 내용을 잃지 않습니다.
// 반환: { feat: { 매물번호: { order } }, extra: { 매물번호: { title, point, desc, … } } }
const FEATURE_HEAD = ['추천', '순서', '매물번호', '분류', '동', '층', '전용(평)', '보증금 / 월세', '자동 제목', '사진'];
const FEATURE_EXTRA = [
  ['홈페이지 제목', 'title'], ['한줄 특징', 'point'], ['상세 설명', 'desc'], ['공급면적(평)', 'supply'],
  ['총 층수', 'totalFloor'], ['건축물 용도', 'usage'], ['사용승인일', 'approval'], ['방향', 'direction'],
  ['입주가능일', 'moveIn'], ['화장실', 'toilet'], ['냉난방', 'hvac'], ['인근 지하철', 'station'], ['옵션(쉼표로 구분)', 'options'],
  ['총 주차대수', 'parkTotal'], ['네이버 링크', 'naverUrl'],
  ['추천 코멘트', 'fc'], ['추천 코멘트 작성', 'fcBy']   // 홈페이지 「이달의 추천 매물」 카드 아래 중개사 코멘트 (다움 매물 리스트 수정창에서 입력)
];
const PRIVATE_EXTRA = {};   // 홈페이지로 내보내지 않는 칸
function syncFeatureSheet_(ss, items) {
  const NB = FEATURE_HEAD.length, NX = FEATURE_EXTRA.length, NC = NB + NX;
  const HEAD = FEATURE_HEAD.concat(FEATURE_EXTRA.map(function (x) { return x[0]; }));
  let sh = ss.getSheetByName(CONFIG.FEATURE_SHEET);
  const fresh = !sh;
  if (!sh) {
    sh = ss.insertSheet(CONFIG.FEATURE_SHEET, ss.getNumSheets());
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 52); sh.setColumnWidth(2, 52); sh.setColumnWidth(3, 90); sh.setColumnWidth(9, 300);
  }
  // 머리글이 예전 버전(10칸)이면 상세 입력 칸 머리글을 추가
  const headNow = sh.getRange(1, 1, 1, NC).getDisplayValues()[0];
  if (headNow.join('|') !== HEAD.join('|')) {
    sh.getRange(1, 1, 1, NB).setValues([FEATURE_HEAD]).setFontWeight('bold').setBackground('#1F3644').setFontColor('#FFFFFF');
    sh.getRange(1, NB + 1, 1, NX).setValues([HEAD.slice(NB)]).setFontWeight('bold').setBackground('#BC975E').setFontColor('#14191F');
    sh.setColumnWidth(NB + 1, 260); sh.setColumnWidth(NB + 2, 220); sh.setColumnWidth(NB + 3, 420);
    try { sh.getRange(1, NB + 3).setNote('홈페이지 매물 상세페이지에 보이는 소개 글입니다. 줄바꿈(Alt+Enter)도 그대로 보입니다.\n연락처·지번·임차인 정보 등 공개하면 안 되는 내용은 적지 마세요.'); } catch (e) {}
  }
  const last = sh.getLastRow();
  const oldV = last > 1 ? sh.getRange(2, 1, last - 1, NC).getValues() : [];
  const oldD = last > 1 ? sh.getRange(2, 1, last - 1, NC).getDisplayValues() : [];
  const keep = {};
  oldV.forEach(function (r, i) {
    const id = String(r[2]).trim(); if (!id) return;
    keep[id] = { on: r[0] === true || /^(TRUE|O|Y|V|1)$/i.test(String(r[0]).trim()), order: r[1], x: oldD[i].slice(NB), row: oldD[i] };
  });
  const seen = {};
  const rows = items.map(function (it) {
    seen[it.id] = true;
    const k = keep[it.id] || { on: false, order: '', x: [] };
    const x = []; for (let c = 0; c < NX; c++) x.push(k.x[c] || '');
    return [k.on, k.order, it.id, it.catLabel, it.dong, it.floor, it.area == null ? '' : Math.round(it.area),
      it.depText + ' / ' + it.rentText, it.title, it.photos.length ? it.photos.length + '장' : ''].concat(x);
  });
  // 광고가 내려간 매물 중 입력해 둔 내용이 있는 줄은 보존
  Object.keys(keep).forEach(function (id) {
    if (seen[id]) return;
    const k = keep[id];
    if (!k.x.some(function (v) { return String(v).trim(); })) return;
    const r = k.row.slice(0, NC); while (r.length < NC) r.push('');
    r[0] = false; r[3] = String(r[3]).indexOf('(비공개)') === 0 ? r[3] : '(비공개) ' + r[3];
    rows.push(r);
  });
  const sig = function (r) { return r.slice(2, NB).join('|'); };
  const changed = fresh || oldV.length !== rows.length || rows.some(function (r, i) { return sig(r) !== sig(oldD[i]); });
  if (changed) {
    if (last > 1) sh.getRange(2, 1, last - 1, NC).clearContent();
    if (rows.length) {
      // 사용자가 입력한 칸(K열~)은 글자 그대로 다시 씀
      sh.getRange(2, 1, rows.length, NC).setValues(rows);
      try { sh.getRange(2, 1, rows.length, 1).insertCheckboxes(); } catch (e) { /* 표 형식 열이면 생략 */ }
    }
  }
  const feat = {}, extra = {};
  rows.forEach(function (r, i) {
    if (!seen[r[2]]) return;
    if (r[0] === true) { const o = parseFloat(r[1]); feat[r[2]] = { order: isFinite(o) ? o : 1000 + i }; }
    const x = {}; let any = false;
    FEATURE_EXTRA.forEach(function (f, c) {
      if (PRIVATE_EXTRA[f[1]]) return;
      const v = String(r[NB + c] == null ? '' : r[NB + c]).trim(); if (v) { x[f[1]] = v.slice(0, f[1] === 'desc' ? 3000 : 400); any = true; }
    });
    if (any) extra[r[2]] = x;
  });
  return { feat: feat, extra: extra };
}

/* ---------- 좌표 저장소 (스크립트 내부 저장, 시트에는 아무것도 쓰지 않음) ---------- */
// 네이버 좌표(ngeo:) 우선, 네이버 설정 전이거나 실패하면 구글 좌표(geo:)로 대신 표시
function coordStore_() {
  const props = PropertiesService.getScriptProperties();
  const all = props.getProperties();
  const added = {};
  const hasNaver = !!all['NAVER_SECRET'];
  let coder = null;
  const parse = function (v) { const p = String(v).split(','); return +p[0] ? { lat: +p[0], lng: +p[1] } : null; };
  return {
    lookup: function (addr) {
      const nk = 'ngeo:' + addr, gk = 'geo:' + addr;
      if (!added[nk] && !all[nk] && !added[gk] && !all[gk]) { const pc = propsCache_([nk, gk]); if (pc['pc:' + nk]) all[nk] = pc['pc:' + nk]; if (pc['pc:' + gk]) all[gk] = pc['pc:' + gk]; }   // 속성이 가득 찼을 때 캐시에 둔 좌표
      if (hasNaver) {
        if (added[nk] || all[nk]) { const p = parse(added[nk] || all[nk]); if (p) return p; }
        else {
          const n = naverGeocode_(addr, all['NAVER_SECRET']);
          if (n !== null) { added[nk] = n ? n.lat + ',' + n.lng : '0,0'; if (n) return n; }
        }
      }
      if (added[gk] || all[gk]) return parse(added[gk] || all[gk]);
      let pt = null;
      try {
        coder = coder || Maps.newGeocoder().setRegion('kr').setLanguage('ko');
        const res = coder.geocode(addr);
        if (res.status === 'OK' && res.results.length) { const g = res.results[0].geometry.location; pt = { lat: g.lat, lng: g.lng }; }
      } catch (e) { return null; }
      added[gk] = pt ? pt.lat + ',' + pt.lng : '0,0';
      return pt;
    },
    count: function () { return Object.keys(added).length; },
    flush: function () { if (Object.keys(added).length) propsSave_(props, added); }
  };
}

/* ---------- 도우미 ---------- */
function num_(s) {
  s = String(s || '').trim();
  if (!s) return null;
  if (/무권리|포함|실비/.test(s)) return 0;
  const m = /([\d,]+(?:\.\d+)?)/.exec(s);
  if (!m) return null;
  let n = parseFloat(m[1].replace(/,/g, ''));
  if (/억/.test(s) && !/만/.test(s)) n *= 10000;
  return n;
}
function won_(n) {
  if (n === null || n === undefined) return '문의';
  if (n >= 10000) {
    const eok = Math.floor(n / 10000), man = Math.round(n % 10000);
    return eok + '억' + (man ? ' ' + man.toLocaleString('ko-KR') + '만' : '');
  }
  const r = Math.round(n * 10) / 10;   // 77.4 → 77.4만 (77만4천원)
  return (r % 1 ? r.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) : Math.round(n).toLocaleString('ko-KR')) + '만';
}
function tidyMan_(s) {
  s = String(s || '').trim();
  if (!s) return '문의';
  if (/포함|실비/.test(s)) return s;
  const n = num_(s);
  return n === null ? s : won_(n);
}
function categories_(raw, floor) {
  const map = [[/병의원|의원|병원|메디컬/, 'clinic', '병의원'], [/사무실|오피스/, 'office', '사무실'],
    [/상가|리테일|점포/, 'shop', '상가'], [/통임대|사옥|건물전체/, 'building', '통임대']];
  const ids = [], labels = [];
  if (raw) map.forEach(function (m) { if (m[0].test(raw)) { ids.push(m[1]); labels.push(m[2]); } });
  if (ids.length && /^통임대/.test(String(floor || '').trim()) && ids.indexOf('building') < 0) ids.push('building');   // 통임대 분류에도 보이게 (이름은 원래 종류 유지)
  if (!ids.length) {
    if (/전체|통/.test(floor)) { ids.push('building'); labels.push('통임대'); }
    else if (/^1층|^지상1층/.test(floor)) { ids.push('shop'); labels.push('상가'); }
    else { ids.push('office'); labels.push('사무실'); }
  }
  return { ids: ids, label: labels.join('·') };
}
function autoTitle_(dong, floor, area, noPrem, cat) {
  return dong + ' ' + (floor || '') + ' 전용 ' + (area ? Math.round(area) + '평 ' : '') + cat + (noPrem ? ' · 무권리' : '');
}
function shortHash_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function jitter_(pt, key) {
  if (!CONFIG.JITTER_METERS) return { lat: +pt.lat.toFixed(6), lng: +pt.lng.toFixed(6) };
  const h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'budongdaum|' + key);
  const ang = ((h[0] & 255) / 255) * 2 * Math.PI;
  const dist = (0.35 + ((h[1] & 255) / 255) * 0.65) * CONFIG.JITTER_METERS;
  const dLat = (dist * Math.cos(ang)) / 111320;
  const dLng = (dist * Math.sin(ang)) / (111320 * Math.cos(pt.lat * Math.PI / 180));
  return { lat: +(pt.lat + dLat).toFixed(5), lng: +(pt.lng + dLng).toFixed(5) };
}
function dateKey_(s) {
  const m = /(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(s || '');
  return m ? (+m[1]) * 10000 + (+m[2]) * 100 + (+m[3]) : 0;
}

// ───────── 건축물대장 자동 채우기 (손님 화면과 따로, 10분마다 백그라운드 실행) ─────────
//  · setupAutoBuilding 을 한 번만 실행하면 예약이 걸립니다. (해제: removeAutoBuilding)
//  · 새로 추가된 매물의 건물 정보를 한 번에 최대 3분 동안 미리 받아 두고, 받은 게 있으면 홈페이지 목록도 바로 새로 만듭니다.
function autoBuilding() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('BLD_KEY')) return;
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sh = ss.getSheetByName(CONFIG.SHEET_NAME) || ss.getSheets().filter(function (x) { return x.getName().trim() === CONFIG.SHEET_NAME; })[0];
  if (!sh) return;
  const v = sh.getDataRange().getDisplayValues(), h = v[0].map(function (x) { return String(x).trim(); });
  const c = function (n) { return h.indexOf(n); };
  const store = bldStore_(), t0 = Date.now(), seen = {};
  for (let r = 1; r < v.length; r++) {
    if (Date.now() - t0 > 180000) break;   // 3분까지만 (나머지는 다음 실행에서)
    if (String(v[r][c('상태')]).trim() !== '진행') continue;
    const gu = String(v[r][c('구')] || CONFIG.DEFAULT_GU).trim(), dong = String(v[r][c('동')]).replace(/\s+/g, ''), jb = String(v[r][c('지번')]).trim();
    if (!dong || !jb) continue;
    const ak = gu + dong + jb; if (seen[ak]) continue; seen[ak] = 1;
    store.get(gu, dong, jb, 9999);
  }
  const n = store.count();
  store.flush();
  if (n) {   // 새로 받은 건물이 있으면 홈페이지 목록을 바로 새로 만들어 둠
    cacheClear_();
    try { cachePut_(JSON.stringify(buildListings_())); } catch (e) { /* 다음 접속 때 다시 만듦 */ }
    Logger.log('건축물대장 %s곳 새로 저장, 홈페이지 목록 갱신', n);
  }
}
function setupAutoBuilding() {
  removeAutoBuilding();
  ScriptApp.newTrigger('autoBuilding').timeBased().everyMinutes(10).create();
  Logger.log('✅ 10분마다 새 매물의 건축물대장을 자동으로 채웁니다. 지금 한 번 바로 실행합니다…');
  autoBuilding();
}
function removeAutoBuilding() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'autoBuilding') ScriptApp.deleteTrigger(t); });
}


/* ---------- 공실매물관(현장 미확인) 매물: 매물 추출기 → 이 스크립트(doPost) → 「공클(미확인)」 탭 → 홈페이지 ----------
 * 처음 한 번: setupIngest() 실행 → 로그에 나온 토큰을 추출기 「다움 연결 설정」에 붙여넣기
 * 「공클(미확인)」 탭의 [노출] 체크를 끄면 홈페이지에서 빠집니다. 같은 동·지번·층이 다움 매물장에 있으면 자동으로 빠집니다.
 */
const GS_HEAD = ['공실번호', '노출', '상태', '구', '동', '지번', '층', '총층', '종류', '거래', '보증금(만)', '월세(만)', '관리비(만)',
  '전용㎡', '공급㎡', '엘베', '주차', '사용승인년', '권리금', '등록일', '건물·호', '위도', '경도', '처음 받은 날', '마지막 받은 날',
  // ↓ 상세 화면에서 읽은 값 (매물 추출기 v1.8 '상세 정보까지') — 앞 25칸 위치는 그대로
  '입주가능일', '관리비 상세', '구조형태', '룸/욕실', '옵션', '용도', '권장업종', '제한업종', '임대기간', '특이사항', '사용승인일', '최종확인일', '상세 받은 날'];
const GS_DT0 = 25;   // 상세 칸 시작 위치
function setupIngest() {
  const props = PropertiesService.getScriptProperties();
  let t = props.getProperty('INGEST_TOKEN');
  if (!t) { t = Utilities.getUuid().replace(/-/g, ''); props.setProperty('INGEST_TOKEN', t); }
  gsSheet_(SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID));
  Logger.log('✅ 매물 추출기 연결 토큰: %s', t);
  Logger.log('추출기 결과 화면 → [다움 연결 설정] → 주소: 이 웹앱 주소(…/exec), 토큰: 위 값');
}
function gsSheet_(ss) {
  let sh = ss.getSheetByName(CONFIG.GS_SHEET);
  if (!sh) {
    sh = ss.insertSheet(CONFIG.GS_SHEET, ss.getNumSheets());
    sh.getRange(1, 1, sh.getMaxRows(), GS_HEAD.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, GS_HEAD.length).setValues([GS_HEAD]).setFontWeight('bold').setBackground('#6F8E96').setFontColor('#FFFFFF');
    sh.setFrozenRows(1); sh.setColumnWidth(1, 90); sh.setColumnWidth(2, 50);
  }
  if (sh.getMaxColumns() < GS_HEAD.length) sh.insertColumnsAfter(sh.getMaxColumns(), GS_HEAD.length - sh.getMaxColumns());
  const hd = sh.getRange(1, 1, 1, GS_HEAD.length).getDisplayValues()[0];
  if (hd[GS_HEAD.length - 1] !== GS_HEAD[GS_HEAD.length - 1]) {   // 상세 칸 머리글이 없으면 추가
    sh.getRange(1, GS_DT0 + 1, 1, GS_HEAD.length - GS_DT0).setValues([GS_HEAD.slice(GS_DT0)]).setFontWeight('bold').setBackground('#8FA9B0').setFontColor('#FFFFFF');
    sh.getRange(2, GS_DT0 + 1, Math.max(1, sh.getMaxRows() - 1), GS_HEAD.length - GS_DT0).setNumberFormat('@');
  }
  return sh;
}
function gsIngest_(body) {
  const out = function (o) { return o; };
  try {
    const tok = PropertiesService.getScriptProperties().getProperty('INGEST_TOKEN');
    if (!tok || body.token !== tok) return out({ ok: false, error: '토큰이 맞지 않습니다 (setupIngest 로그의 토큰을 확인하세요)' });
    const list = (body.items || []).filter(function (x) { return x && x.id; });
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    let added = 0, updated = 0;
    try {
      const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = gsSheet_(ss), N = GS_HEAD.length;
      const last = sh.getLastRow(), cur = last > 1 ? sh.getRange(2, 1, last - 1, N).getDisplayValues() : [];
      const pos = {}; cur.forEach(function (r, i) { if (r[0]) pos[String(r[0]).trim()] = i; });
      const today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
      const v = function (x) { return x === null || x === undefined ? '' : String(x); };
      list.forEach(function (x) {
        const id = String(x.id).trim(), i = pos[id], old = i >= 0 ? cur[i] : null;
        const d = x.dt, oldDt = old ? old.slice(GS_DT0, N) : [];
        while (oldDt.length < N - GS_DT0) oldDt.push('');
        const dtRow = d ? [v(d.moveIn), v(d.mgmt), v(d.structure), v(d.roomBath), v(d.options), v(d.usage), v(d.recommend), v(d.restrict), v(d.term), v(d.note).slice(0, 2000), v(d.approval), v(d.checkAt), today] : oldDt;
        // 공실클럽 특이사항에 '광고금지'가 있으면 처음 받을 때 홈페이지 노출을 끔 (직접 다시 켤 수 있음)
        const expo = d && d.adBan && !(old && old[N - 1]) ? 'FALSE' : (old ? old[1] : 'TRUE');   // 처음 상세를 읽을 때만 (그 뒤엔 직접 바꾼 값 유지)
        const row = [id, expo, old && /종료/.test(old[2]) ? old[2] : '진행', v(x.gu), v(x.dong), v(x.bunji), normFloor_(x.floorText || x.floor, x.rest), v(x.totalFloor),
          v(x.kind), v(x.deal), v(x.deposit), v(x.rent), v(x.mgmt), v(x.excl), v(x.supply), x.elev ? 'O' : '', v(x.park), v(x.builtYear),
          x.keyMoney === 0 ? '무권리' : v(x.keyText), v(x.regDate), v(x.rest), v(x.lat), v(x.lng), old ? old[23] : today, x.seen ? String(x.seen).slice(0, 10) : today].concat(dtRow);
        if (old) { cur[i] = row; updated++; } else { pos[id] = cur.length; cur.push(row); added++; }
      });
      if (cur.length) { const rg = sh.getRange(2, 1, cur.length, N); rg.setNumberFormat('@'); rg.setValues(cur); }
      gsStatusSync_(ss);
      cacheClear_();
    } finally { lock.releaseLock(); }
    return out({ ok: true, added: added, updated: updated });
  } catch (err) { return out({ ok: false, error: String(err && err.message || err) }); }
}
// 층 표기 → [층 번호…] (지하는 음수)
//   "3층"·"지하1층"·"B1"·"3" → 한 층 / "1~2층"·"연층(지하1층~2층)"·"통임대(지하1층~5층)" → 범위의 모든 층
//   범위 없는 "통임대"·"전층" → ['*'] (건물 전체)
function floorSet_(s) {
  s = String(s || '').replace(/\s+/g, '');
  const par = /\(([^)]*\d[^)]*)\)/.exec(s);
  if (par) s = par[1]; else if (/통임대|통건물|전층|건물전체|단독/.test(s)) return ['*'];
  s = s.replace(/^(연층|복층|통임대)/, '').replace(/지상/g, '');
  const one = function (t) { const m = /^(지하|B|b|-)(\d+)/.exec(t); if (m) return -(+m[2]); const n = /(\d+)/.exec(t); return n ? +n[1] : null; };
  const rg = /^((?:지하|B|b|-)?\d+)층?[~∼\-]((?:지하|B|b)?\d+)층?/.exec(s);
  if (rg) { const a = one(rg[1]), b = one(rg[2]), o = []; if (a !== null && b !== null) for (let k = Math.min(a, b); k <= Math.max(a, b); k++) if (k !== 0) o.push(k); return o; }
  const f = one(s); return f === null ? [] : [f];
}
// 층 번호 → 다움 매물장 표기 (-1 → 지하1층, 3 → 3층)
function floorName_(n) { return n < 0 ? '지하' + (-n) + '층' : n + '층'; }
// 공클(미확인) 층 → 다움 매물장과 같은 표기로
//   층 칸에는 시작층만 오고(예: 지하1), 연층·통임대 여부는 「건물·호」 문구에 있음 (예: 그로우파트너스 지하1층~지상5층 (단독))
//   단일층: 3층·지하1층 / 연층: 연층(지하1층~2층) / 통임대(단독·전층): 통임대(지하1층~5층), 범위를 모르면 통임대
function normFloor_(fl, bld) {
  fl = String(fl || '').replace(/\s+/g, ''); bld = String(bld || '');
  if (/^(연층|통임대|복층)/.test(fl)) return fl;   // 이미 바뀐 값
  const b = bld.replace(/\s+/g, '');
  const whole = /\(단독\)|단독|전층|통임대|통건물|건물전체/.test(b) || /통|전층|전체/.test(fl);
  // 건물 이름 끝 숫자와 붙지 않게 (예: 「오아트2 1층~3층」) 앞이 숫자가 아닌 곳에서만 찾음
  const m = /(?:^|[^\d])((?:지하|B)?\s*\d+)\s*층?\s*[~∼]\s*((?:지상|지하|B)?\s*\d+)\s*층/i.exec(bld);
  let range = '';
  if (m) {
    const p1 = floorSet_(m[1].replace(/\s+/g, '').replace(/^B/i, '지하') + '층'), p2 = floorSet_(m[2].replace(/\s+/g, '').replace(/^B/i, '지하').replace('지상', '') + '층');
    if (p1.length === 1 && p2.length === 1 && p1[0] !== p2[0] && p1[0] !== '*' && p2[0] !== '*') { let x = p1[0], y = p2[0]; if ((x > 0 && y > 0 && x > y) || (x > 0 && y < 0)) { const t = x; x = y; y = t; } range = floorName_(x) + '~' + floorName_(y); }   // 지하→지상 순 (지하끼리는 적힌 순서)
  }
  if (whole) return range ? '통임대(' + range + ')' : '통임대';
  if (range) return '연층(' + range + ')';
  const one = floorSet_(fl);
  return one.length === 1 && one[0] !== '*' ? floorName_(one[0]) : fl;
}
// 두 층 목록이 겹치는지 ('*' = 건물 전체)
function floorHit_(set, keys, key) {
  if (keys[key + '|*']) return true;                       // 다움: 범위 없는 통임대
  if (set.indexOf('*') >= 0) return !!keys[key + '|any'];  // 공클: 범위 없는 통임대 → 같은 건물에 다움 매물이 있으면
  return set.some(function (f) { return keys[key + '|' + f]; });
}
// 공클(미확인) 탭의 「층」 칸을 다움 매물장 표기로 한꺼번에 바꿈 (편집기에서 한 번 실행, 원문은 「건물·호」 칸에 그대로)
function normalizeGsFloors() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = ss.getSheetByName(CONFIG.GS_SHEET);
  if (!sh || sh.getLastRow() < 2) return 0;
  const iF = GS_HEAD.indexOf('층'), iB = GS_HEAD.indexOf('건물·호'), n = sh.getLastRow() - 1;
  const fv = sh.getRange(2, iF + 1, n, 1).getDisplayValues(), bv = sh.getRange(2, iB + 1, n, 1).getDisplayValues();
  let changed = 0;
  const out = fv.map(function (r, i) { const v = normFloor_(r[0], bv[i][0]); if (v !== r[0]) changed++; return [v]; });
  if (changed) { const rg = sh.getRange(2, iF + 1, n, 1); rg.setNumberFormat('@'); rg.setValues(out); gsStatusSync_(ss); cacheClear_(); }
  Logger.log('공클 층 표기 변경: ' + changed + '줄 / 전체 ' + n + '줄');
  return changed;
}
// 공실클럽 상세 → 홈페이지 표시용 (특이사항·수수료·연락처는 내보내지 않음)
function shortMoveIn_(s) { s = String(s || '').trim(); if (!s) return ''; if (/공실|즉시/.test(s)) return '즉시 입주'; if (/협의/.test(s)) return '협의'; return s.replace(/\s*입주\s*가능$/, ' 이후').slice(0, 20); }
function gsOpts_(s) { return String(s || '').split(/\s*,\s*/).filter(function (x) { return x && !/번호키|도어록|신발장|붙박이|싱크대|쿡탑|인덕션|전자레인지|세탁기|냉장고|TV|책상|옷장|침대/.test(x); }).slice(0, 8).join(', '); }
function gsItems_(ss, daum, geo, all) {
  const daumKeys = daum.keys || daum, daumCo = daum.coords || {};
  const sh = ss.getSheetByName(CONFIG.GS_SHEET); if (!sh || sh.getLastRow() < 2) return [];
  const V = sh.getRange(2, 1, sh.getLastRow() - 1, Math.min(GS_HEAD.length, sh.getMaxColumns())).getDisplayValues(), out = [], seen = {};
  V.forEach(function (r) {
    const g = function (h) { return String(r[GS_HEAD.indexOf(h)] || '').trim(); };
    const shown = /^(TRUE|O|Y|1|예)$/i.test(g('노출'));
    if ((!shown && !all) || !/^(진행|)$/.test(g('상태'))) return;
    const dong = g('동').replace(/\s+/g, ''), jibun = g('지번').replace(/\s+/g, ''), flText = normFloor_(g('층'), g('건물·호')), fl = floorSet_(flText);
    if (!dong || !jibun) return;
    if (floorHit_(fl, daumKeys, dong + '|' + jibun) && !gsOtherUnit_(daum.units, dong + '|' + jibun, fl, gsHo_(g('건물·호')), parseFloat(g('전용㎡')) / 3.3058,
      { dep: money_(g('보증금(만)')), rent: money_(g('월세(만)')), mg: money_(g('관리비(만)')) }, function () { return gsFloorPy_(ss, g('구') || CONFIG.DEFAULT_GU, dong, g('지번'), fl[0]); })) return;   // 다움 매물 우선 (연층·통임대는 겹치는 층이 하나라도 있으면) — 단, 같은 층이라도 호수나 면적이 분명히 다른 호실이면 둘 다 보임
    const gu = g('구') || CONFIG.DEFAULT_GU;
    let lat = parseFloat(g('위도')), lng = parseFloat(g('경도'));
    const same = daumCo[dong + '|' + jibun];   // 같은 건물(동·지번)에 다움 매물이 있으면 그 위치에 같이 표시 → 지도에서 한 묶음으로 보임
    if (same) { lat = same.lat; lng = same.lng; }
    if (!(lat > 30 && lng > 120)) return;   // 좌표는 매물 추출기가 보내거나 gsAutoGeo(10분마다)가 채움
    const id = 'G' + shortHash_('gs|' + g('공실번호')).slice(0, 6).toUpperCase();
    if (seen[id]) return; seen[id] = 1;
    const floor = flText;   // 3층 · 지하1층 · 연층(지하1층~2층) · 통임대(지하1층~5층)
    const excl = parseFloat(g('전용㎡')), area = excl > 0 ? Math.round(excl / 3.3058 * 10) / 10 : null;
    const dep = num_(g('보증금(만)')), rent = num_(g('월세(만)')), mg = num_(g('관리비(만)'));
    const prem = g('권리금'), noPrem = /무권리/.test(prem);
    const cats = categories_(g('종류'), floor);
    const loc = jitter_({ lat: lat, lng: lng }, id);
    out.push({
      id: id, unv: 1, cats: cats.ids, catLabel: cats.label,
      title: autoTitle_(dong, floor, area, noPrem, cats.label), point: '',
      gu: gu, dong: dong, building: '', floor: floor, area: area,
      dep: dep, rent: rent, depText: won_(dep), rentText: won_(rent),
      mgmt: /관리비\s*없음/.test(g('관리비 상세')) ? '없음' : mg === null ? '' : (mg === 0 ? '없음' : won_(mg)),
      premium: noPrem ? '무권리' : (prem ? '권리금 협의' : ''), pm: all ? prem : '',
      parking: g('주차'), elev: g('엘베'), date: g('등록일') || g('마지막 받은 날'),
      direction: '', moveIn: shortMoveIn_(g('입주가능일')), toilet: '', station: '', options: gsOpts_(g('옵션')),
      totalFloor: g('총층') ? g('총층') + '층' : '', approval: g('사용승인일') || (g('사용승인년') ? g('사용승인년') + '년' : ''), usage: '', structure: '',
      totArea: 0, parkTotal: '', bldElev: 0, bldSrc: 0, reg: null, photos: [], lat: loc.lat, lng: loc.lng,
      _k: dong + '|' + jibun + '|' + floor.replace(/\s+/g, ''), jb: all ? jibun : '', hid: shown ? 0 : 1, ho: gsHo_(g('건물·호')), _b: dong + '|' + jibun, _fs: fl
    });
  });
  return gsCombo_(gsDedupe_(out));
}
// 같은 호실을 여러 중개사가 올린 공클 매물 → 홈페이지에는 한 건만 (매물장에는 모두 그대로)
//   같은 동·지번·층이고 전용면적이 ±15% 안(한쪽이 비어 있으면 같은 것으로 봄)이면 같은 매물로 봄 — 보증금·월세는 중개사마다 조금씩 달라서 보지 않음
//   남기는 건: 등록일이 가장 최근인 것 (같으면 전용면적이 적힌 것)
// 건물·호 글자에서 호수만: 「논현아이파크상가 103동 1층 일부(115호 )」→ 115 · 「B1층 일부(비108 )」→ B108 · 「B116호」→ B116
// 같은 층의 다움 매물과 「다른 호실」인지: 그 층 다움 매물 모두와 호수가 다르거나(둘 다 호수 있을 때), 호수가 없으면 전용면적이 15% 넘게 다를 때
function gsOtherUnit_(units, key, fs, ho, area, pay, flPy) {
  if (!units || !fs || fs.length !== 1 || fs[0] === '*') return false;
  const L = units[key + '|' + fs[0]]; if (!L || !L.length) return false;
  let fa;   // 그 층 건축물대장 면적(평) — 필요할 때만 한 번 읽음
  return L.every(function (u) {
    if (ho && u.ho) return ho !== u.ho;
    const diff = area > 0 && u.area > 0 && Math.abs(area - u.area) > Math.max(area, u.area) * 0.15;
    if (!diff) return false;   // 면적이 비슷하면(±15%) 같은 매물
    // 면적이 15% 넘게 달라도 보증금·월세(·관리비)가 똑같으면 → 두 면적을 합친 값이 대장의 그 층 면적보다 크면 같은 매물(공클이 면적을 크게 적은 것), 작거나 같으면 나뉜 호실로 봄
    if (pay && samePay_(pay, u)) {
      if (fa === undefined) { try { fa = flPy ? flPy() : 0; } catch (e) { fa = 0; } }
      if (fa > 0) return area + u.area <= fa;
    }
    return true;
  });
}
// 보증금·월세가 같고, 관리비는 둘 다 적혀 있으면 그것도 같을 때
function samePay_(a, b) {
  if (!(a.dep > 0) || a.rent == null || a.dep !== b.dep || a.rent !== b.rent) return false;
  return a.mg == null || b.mg == null || a.mg === b.mg;
}
// 금액 글 → 만원 ("2억" → 20000, "2억 5,000" → 25000, "1,500" → 1500, "1,500만" → 1500)
function money_(s) {
  s = String(s == null ? '' : s).replace(/\s+/g, '').replace(/원/g, '');
  if (!s) return null;
  const m = /^([\d,.]+)억([\d,.]*)(천)?/.exec(s);
  if (m) return Math.round(parseFloat(m[1].replace(/,/g, '')) * 10000 + (parseFloat((m[2] || '0').replace(/,/g, '')) || 0) * (m[3] ? 1000 : 1));
  const n = /([\d,]+(?:\.\d+)?)/.exec(s);
  return n ? parseFloat(n[1].replace(/,/g, '')) : null;
}
// 건축물대장 층별 현황에서 그 층 면적 합계(평) — 저장된 대장만 사용 (새로 조회하지 않음)
function gsFloorPy_(ss, gu, dong, jibun, f) {
  if (typeof f !== 'number') return 0;
  const tries = [String(jibun || '').trim(), String(jibun || '').replace(/\s+/g, '')];
  for (let i = 0; i < tries.length; i++) {
    const r = gsBldGet_(ss, gu, dong, tries[i], false), b = r && r.v;
    const fl = b && b.reg && b.reg.fl; if (!fl || !fl.length) continue;
    let sum = 0;
    fl.forEach(function (x) {
      const t = String(x[0] || '').replace(/\s+/g, ''), m = /^(지하|지|B)(\d+)/i.exec(t), k = m ? -(+m[2]) : (/^(\d+)층/.exec(t) || [])[1];
      if (+k === f) sum += +x[3] || 0;
    });
    if (sum > 0) return sum / 3.3058;
  }
  return 0;
}
function gsHo_(s) {
  s = String(s || ''); let m = /([A-Za-z비지0-9\-]*\d)\s*호/.exec(s.replace(/\d+\s*동/g, ' ').replace(/\d+\s*층/g, ' '));
  if (!m) m = /\(\s*([Bb비지]\s*\d{1,4})\s*\)/.exec(s);
  return m ? m[1].replace(/\s+/g, '').replace(/^[비지b]/i, 'B').toUpperCase() : '';
}
// 같은 건물에서 「합친 조건」으로 올라온 공클 매물 빼기 (호실 각자만 남김 · 합산은 홈페이지 「같은 건물 추가 임대」에서 계산)
//  · 같은 층: 다른 호실 2개 이상의 전용면적 합이 이 매물 면적과 ±7% 안이면 (예: 30평 + 37평 = 67평) → 층 전체 조건
//  · 연층·통임대: 이 매물이 걸친 모든 층에 각 층 매물이 따로 있으면 → 연층 조건
function gsCombo_(list) {
  const by = {}; list.forEach(function (x) { (by[x._b] = by[x._b] || []).push(x); });
  const drop = {};
  Object.keys(by).forEach(function (k) {
    const L = by[k]; if (L.length < 3) return;
    const single = L.filter(function (x) { return x._fs && x._fs.length === 1 && x._fs[0] !== '*'; });
    single.forEach(function (x) {
      if (!(x.area > 0)) return;
      const o = single.filter(function (y) { return y !== x && y._fs[0] === x._fs[0] && y.area > 0 && y.area < x.area; }).slice(0, 10);
      for (let m = 1; m < (1 << o.length); m++) {
        let n = 0, sum = 0; for (let i = 0; i < o.length; i++) if (m & (1 << i)) { n++; sum += o[i].area; }
        if (n >= 2 && Math.abs(sum - x.area) <= x.area * 0.07) { drop[x.id] = 1; break; }
      }
    });
    // 다른 층에서 찾은 「층 전체」 면적과 비슷한(±7%) 매물이, 같은 층에 더 작은 호실과 함께 있으면 → 그 층의 층 전체 조건 (한쪽 호실이 공클에 없을 때, 예: 5층 29평 + 70평)
    const tot = single.filter(function (y) { return drop[y.id]; }).map(function (y) { return y.area; });
    if (tot.length) single.forEach(function (x) {
      if (drop[x.id] || !(x.area > 0)) return;
      const smaller = single.some(function (y) { return y !== x && !drop[y.id] && y._fs[0] === x._fs[0] && y.area > 0 && y.area < x.area * 0.8; });
      if (smaller && tot.some(function (t) { return Math.abs(t - x.area) <= t * 0.07; })) drop[x.id] = 1;
    });
    const per = {}; single.forEach(function (y) { if (!drop[y.id]) per[y._fs[0]] = 1; });
    L.forEach(function (x) {
      if (!x._fs || (x._fs.length < 2 && x._fs[0] !== '*')) return;
      const fs = x._fs[0] === '*' ? Object.keys(per).map(Number) : x._fs;
      if (fs.length >= 2 && fs.every(function (f) { return per[f]; })) drop[x.id] = 1;
    });
  });
  return list.filter(function (x) { const keep = !drop[x.id]; delete x._b; delete x._fs; return keep; });
}
function gsDedupe_(list) {
  const by = {}, keep = [];
  list.forEach(function (x) { (by[x._k] = by[x._k] || []).push(x); });
  Object.keys(by).forEach(function (k) {
    const L = by[k].sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || ((b.area ? 1 : 0) - (a.area ? 1 : 0)); }), reps = [];
    L.forEach(function (x) {
      const hit = reps.some(function (r) { if (x.ho && r.ho) return x.ho === r.ho; return !x.area || !r.area || Math.abs(x.area - r.area) <= Math.max(x.area, r.area) * 0.15; });   // 호수가 둘 다 있으면 호수로만 같은 매물 판단
      if (!hit) reps.push(x);
    });
    reps.forEach(function (r) { r.dupN = L.filter(function (x) { if (x.ho && r.ho) return x.ho === r.ho; return !x.area || !r.area || Math.abs(x.area - r.area) <= Math.max(x.area, r.area) * 0.15; }).length; keep.push(r); });
  });
  keep.forEach(function (x) { delete x._k; });
  return keep;
}

// 다움 매물장(상태와 관계없이)의 동·지번·층 목록 → 공실매물 중복 제외용
function daumKeys_(ss) {
  const sh = ss.getSheetByName(CONFIG.SHEET_NAME) || ss.getSheets().filter(function (x) { return x.getName().trim() === CONFIG.SHEET_NAME; })[0];
  const keys = {}, coords = {}, units = {}; if (!sh) return { keys: keys, coords: coords, units: units };
  const v = sh.getDataRange().getDisplayValues(), h = v[0].map(function (x) { return String(x).trim(); });
  const G = h.indexOf('구'), D = h.indexOf('동'), J = h.indexOf('지번'), F = h.indexOf('층'), HO = h.indexOf('호수'), RF = h.indexOf('대장층'), AR = h.indexOf('전용'), DP = h.indexOf('보증금'), RT = h.indexOf('월세'), MG = h.indexOf('관리비');
  const props = PropertiesService.getScriptProperties().getProperties();
  const cached = function (addr) { const x = props['ngeo:' + addr] || props['geo:' + addr]; if (!x) return null; const p = String(x).split(','); return +p[0] ? { lat: +p[0], lng: +p[1] } : null; };
  for (let r = 1; r < v.length; r++) {
    const d0 = String(v[r][D] || '').replace(/\s+/g, ''), j0 = String(v[r][J] || '').replace(/\s+/g, '');
    if (!d0 || !j0) continue;
    const fs0 = floorSet_(v[r][F]);
    // 경사지: 「대장층」(건축물대장상 층, 예: 현황 1층 · 대장 지하1층)이 있으면 공클이 어느 층으로 올려도 같은 매물로 비교
    const rf0 = RF >= 0 && String(v[r][RF] || '').trim() ? floorSet_(v[r][RF]) : [];
    fs0.concat(rf0).forEach(function (f) { keys[d0 + '|' + j0 + '|' + f] = 1; });
    if (fs0.length === 1 && fs0[0] !== '*') (rf0.length === 1 && rf0[0] !== '*' && rf0[0] !== fs0[0] ? [fs0[0], rf0[0]] : [fs0[0]]).forEach(function (f0) { const uk = d0 + '|' + j0 + '|' + f0; (units[uk] = units[uk] || []).push({ ho: HO >= 0 ? gsHo_(String(v[r][HO] || '') + (/호/.test(String(v[r][HO] || '')) ? '' : '호')) : '', area: AR >= 0 ? (parseFloat(String(v[r][AR]).replace(/[^\d.]/g, '')) || 0) : 0, dep: DP >= 0 ? money_(v[r][DP]) : null, rent: RT >= 0 ? money_(v[r][RT]) : null, mg: MG >= 0 ? money_(v[r][MG]) : null }); });
    keys[d0 + '|' + j0 + '|any'] = 1;
    if (!coords[d0 + '|' + j0]) { const gu = String(v[r][G] || CONFIG.DEFAULT_GU).trim(); const pt = cached('서울특별시 ' + gu + ' ' + d0 + ' ' + String(v[r][J]).trim()); if (pt) coords[d0 + '|' + j0] = pt; }
  }
  return { keys: keys, coords: coords, units: units };
}
// 홈페이지용 공실매물 목록(짧은 배열 형식): [id, 분류ids, 분류명, 제목, 구, 동, 층, 전용평, 보증금, 월세, 보증금글, 월세글, 관리비, 권리금, 주차, 엘베, 총층, 사용승인, 등록일, 위도, 경도]
function gsFeed_(all) {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const items = gsItems_(ss, daumKeys_(ss), null, all), rc = all ? gsClinicFlags_(ss, items) : {};
  return { updated: new Date().toISOString(), count: items.length, rows: items.map(function (it) {
    return [it.id, it.cats.join(','), it.catLabel, it.title, it.gu, it.dong, it.floor, it.area, it.dep, it.rent, it.depText, it.rentText, it.mgmt, it.premium,
      it.parking, it.elev, it.totalFloor, it.approval, it.date, Math.round(it.lat * 1e6) / 1e6, Math.round(it.lng * 1e6) / 1e6].concat(all ? [it.jb, it.hid, it.ho || '', it.pm || '', rc[it.id] ? 1 : 0] : [it.ho || '']);   // 매니저: 24번째 실제 권리금   // 호수: 일반 21번째 · 매니저 23번째
  }) };
}
/* 매니저용: 공클 매물 층이 건축물대장상 의원 용도인지 (받아 둔 대장만 봄 · 새로 조회하지 않음) → 홈페이지·병의원 지도의 「병의원」 검색에 공클도 들어가게 */
function gsClinicFlags_(ss, items) {
  const out = {}, props = PropertiesService.getScriptProperties().getProperties(), tab = {};
  try { const sh = ss.getSheetByName(GS_BLD_SHEET); if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) { tab[String(r[0])] = r[1]; }); } catch (e) { }
  const memo = {}, med = /의원|병원|치과|의료|요양|조산원|산후조리/;
  items.forEach(function (it) {
    const jb = String(it.jb || '').replace(/외.*$/, '').trim(); if (!jb) return;
    const k = it.gu + ' ' + it.dong + ' ' + jb;
    if (!(k in memo)) { let o = null; try { o = JSON.parse(props['bld2:' + k] || tab[k] || 'null'); } catch (e) { o = null; } memo[k] = o && o.reg && o.reg.fl ? o.reg.fl : null; }
    const fl = memo[k]; if (!fl) return;
    const want = floorSet_(it.floor); if (!want.length || want[0] === '*') return;
    if (fl.some(function (f) { return med.test(String(f[2] || '')) && floorSet_(f[0]).some(function (n) { return want.indexOf(n) >= 0; }); })) out[it.id] = 1;
  });
  return out;
}
// 좌표가 없는 공실매물 → 지번 주소로 좌표를 찾아 탭의 위도·경도 칸에 적음 (10분마다 자동, 1회 최대 약 4분)
function gsAutoGeo() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = ss.getSheetByName(CONFIG.GS_SHEET); if (!sh || sh.getLastRow() < 2) return;
  try { gsStatusSync_(ss); } catch (e) { }   // 다움 매물장의 '계약' 상태를 공클(미확인) 탭에 반영 (10분마다)
  const N = Math.min(GS_HEAD.length, sh.getMaxColumns()), v = sh.getRange(2, 1, sh.getLastRow() - 1, N).getDisplayValues();
  const iG = GS_HEAD.indexOf('구'), iD = GS_HEAD.indexOf('동'), iJ = GS_HEAD.indexOf('지번'), iLa = GS_HEAD.indexOf('위도'), iLn = GS_HEAD.indexOf('경도');
  const secret = PropertiesService.getScriptProperties().getProperty('NAVER_SECRET');
  const t0 = Date.now(), memo = {}; let n = 0, coder = null;
  for (let r = 0; r < v.length; r++) {
    if (Date.now() - t0 > 240000) break;
    if (v[r][iLa] && v[r][iLn]) continue;
    const dong = String(v[r][iD]).replace(/\s+/g, ''), jb = String(v[r][iJ]).trim(); if (!dong || !jb) continue;
    const addr = '서울특별시 ' + (v[r][iG] || CONFIG.DEFAULT_GU) + ' ' + dong + ' ' + jb;
    let pt = memo[addr];
    if (pt === undefined) {
      pt = null;
      try { if (secret) { const x = naverGeocode_(addr, secret); if (x) pt = x; } } catch (e) { }
      if (!pt) { try { coder = coder || Maps.newGeocoder().setRegion('kr').setLanguage('ko'); const g = coder.geocode(addr); if (g.status === 'OK' && g.results.length) pt = { lat: g.results[0].geometry.location.lat, lng: g.results[0].geometry.location.lng }; } catch (e) { } }
      memo[addr] = pt;
    }
    v[r][iLa] = pt ? String(Math.round(pt.lat * 1e6) / 1e6) : '없음'; v[r][iLn] = pt ? String(Math.round(pt.lng * 1e6) / 1e6) : '없음'; n++;
  }
  if (n) { sh.getRange(2, 1, v.length, N).setValues(v); CacheService.getScriptCache().remove('gs_n'); Logger.log('공실매물 좌표 %s건 채움', n); }
}
function setupGsAutoGeo() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'gsAutoGeo') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('gsAutoGeo').timeBased().everyMinutes(10).create();
  Logger.log('✅ 10분마다 좌표 없는 공실매물의 위치를 채웁니다. 지금 한 번 바로 실행합니다…');
  gsAutoGeo();
}

/* ---------- 빌딩 실거래 (국토교통부 상업업무용 부동산 매매) → 홈페이지 「빌딩 실거래」 페이지 ----------
 * 처음 한 번: 공공데이터포털에서 「국토교통부_상업업무용 부동산 매매 실거래가 자료」 활용신청 (건축물대장과 같은 인증키 사용)
 *            → setupRealDeals 실행 (최근 5년치 강남·서초 거래를 받아 「빌딩 실거래」 탭에 쌓고, 자동 갱신 예약)
 * 이후 자동: 10분마다 최근 3개월 거래를 다시 받아 새 거래·해제(취소)를 반영하고,
 *            건축물대장(대지면적·연면적·사용승인)과 대조해 정확한 지번을 찾아 지도 위치를 채웁니다.
 *  · 국토부는 지번을 「5**」처럼 앞자리만 공개 → 같은 동·같은 번지대 건물 중 면적이 딱 맞는 건물을 찾아 「찾은 지번」에 적음
 *  · 비슷한 건물이 둘 이상이면 찾지 않고 「5**」 그대로 둡니다 (틀린 지번 공개 방지)
 *  · 「빌딩 실거래」 탭의 [공개] 체크를 끄면 그 거래는 홈페이지에서 빠집니다. [찾은 지번]을 직접 고쳐 적으면 그 값이 우선입니다.
 */
const RT = {
  SHEET: '빌딩 실거래',
  IDX: '건축물대장 색인',
  API: 'https://apis.data.go.kr/1613000/RTMSDataSvcNrgTrade/getRTMSDataSvcNrgTrade',
  GU: { '강남구': '11680', '서초구': '11650' },
  MONTHS: 60,                 // 처음에 받을 기간 (개월) — 5년
  RECENT: 3,                  // 자동 갱신 때 다시 받는 최근 개월 수 (늦은 신고·해제 반영)
  DAY_LIMIT: 9500,            // 하루 건축물대장 조회 한도 (개발계정 하루 1만 건 안에서)
  HEAD: ['공개', '키', '구', '동', '지번(공개)', '용도지역', '건물용도', '건축년도', '대지㎡', '연면적㎡', '지분', '계약일', '금액(만)', '거래유형', '중개사소재지',
    '해제', '찾은 지번', '찾기 결과', '위도', '경도', '받은 날'],
  IDX_HEAD: ['번지', '구', '동', '본번', '부번', '대지㎡', '연면적㎡', '사용승인', '주용도', '받은 날'],
  // 상가·사무실 호실(집합건물) 거래 — 빌딩과 섞지 않고 따로 쌓음 (지도는 동 · 지번 앞자리 단위로만 표시)
  JSHEET: '상가 실거래',
  JHEAD: ['공개', '키', '구', '동', '지번(공개)', '층', '전용㎡', '대지권㎡', '건축년도', '건물용도', '용도지역', '계약일', '금액(만)', '거래유형', '지분', '해제', '받은 날']
};
function rtKey_() { const p = PropertiesService.getScriptProperties(); return p.getProperty('RT_KEY') || p.getProperty('BLD_KEY'); }
function rtSheet_(ss, name, head) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name, ss.getNumSheets());
    sh.getRange(1, 1, sh.getMaxRows(), head.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#294652').setFontColor('#FFFFFF');
    sh.setFrozenRows(1);
    if (name === RT.IDX) { try { sh.hideSheet(); } catch (e) { } }
  }
  return sh;
}
// XML 응답 → item 배열 (영문·한글 태그 모두)
function rtXml_(txt) {
  const items = [], re = /<item>([\s\S]*?)<\/item>/g; let m;
  while ((m = re.exec(txt))) {
    const o = {}, fr = /<([A-Za-z가-힣_0-9]+)>([\s\S]*?)<\/\1>/g; let f;
    while ((f = fr.exec(m[1]))) o[f[1]] = f[2].replace(/<!\[CDATA\[|\]\]>/g, '').trim();
    items.push(o);
  }
  const code = (/<resultCode>([^<]*)<\/resultCode>/.exec(txt) || [])[1], msg = (/<resultMsg>([^<]*)<\/resultMsg>/.exec(txt) || [])[1];
  const total = +((/<totalCount>(\d+)<\/totalCount>/.exec(txt) || [])[1] || 0);
  return { items: items, code: code, msg: msg, total: total };
}
function rtPick_(o, keys) { for (let i = 0; i < keys.length; i++) if (o[keys[i]] != null && o[keys[i]] !== '') return String(o[keys[i]]).trim(); return ''; }
// 한 구·한 달 거래 받기
function rtFetchMonth_(lawd, ym, key) {
  const out = []; let page = 1;
  while (page < 20) {
    const url = RT.API + '?serviceKey=' + encodeURIComponent(key) + '&LAWD_CD=' + lawd + '&DEAL_YMD=' + ym + '&pageNo=' + page + '&numOfRows=1000';
    const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    const txt = res.getContentText();
    if (res.getResponseCode() !== 200) throw new Error('실거래 API HTTP ' + res.getResponseCode() + ' ' + txt.slice(0, 120));
    const x = rtXml_(txt);
    if (x.code && !/^0+$/.test(x.code)) throw new Error('실거래 API ' + x.code + ' ' + (x.msg || ''));
    if (!x.code && !x.items.length && /SERVICE_KEY|SERVICE ERROR|returnAuthMsg/i.test(txt)) throw new Error('실거래 API 인증 오류: ' + txt.slice(0, 160));
    x.items.forEach(function (o) { out.push(o); });
    if (!x.items.length || out.length >= x.total || x.items.length < 1000) break;
    page++;
  }
  return out;
}
function rtRow_(o, gu) {
  const P = function (k) { return rtPick_(o, k); };
  const type = P(['buildingType', '유형']);
  if (type && type.indexOf('일반') < 0) return null;   // 집합(호실 단위 상가·오피스) 거래는 빌딩이 아니라서 제외
  const dong = P(['umdNm', '법정동']).replace(/\s+/g, ''), jb = P(['jibun', '지번']).replace(/\s+/g, '');
  const y = P(['dealYear', '년']), mo = ('0' + P(['dealMonth', '월'])).slice(-2), d = ('0' + P(['dealDay', '일'])).slice(-2);
  const date = y + '-' + mo + '-' + d, amt = String(+(P(['dealAmount', '거래금액']).replace(/[^\d]/g, '')) || '');
  const land = P(['plottageAr', '대지면적']), bld = P(['buildingAr', '건물면적']);
  const key = [gu, dong, jb, date, amt, land, bld].join('|');
  const cancel = P(['cdealType', '해제여부']), cday = P(['cdealDay', '해제사유발생일']);
  return { key: key, row: ['TRUE', key, gu, dong, jb, P(['landUse', '용도지역']), P(['buildingUse', '건물주용도', '건축물주용도']), P(['buildYear', '건축년도']),
    land, bld, P(['shareDealingType', '구분']), date, amt, P(['dealingGbn', '거래유형']), P(['estateAgentSggNm', '중개사소재지']),
    (/O|Y/i.test(cancel) || cday) ? '해제' : '', '', '', '', '', Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd')] };
}
// 집합(호실) 거래 한 줄
function rtJRow_(o, gu) {
  const P = function (k) { return rtPick_(o, k); };
  const dong = P(['umdNm', '법정동']).replace(/\s+/g, ''), jb = P(['jibun', '지번']).replace(/\s+/g, '');
  const y = P(['dealYear', '년']), mo = ('0' + P(['dealMonth', '월'])).slice(-2), d = ('0' + P(['dealDay', '일'])).slice(-2);
  const date = y + '-' + mo + '-' + d, amt = String(+(P(['dealAmount', '거래금액']).replace(/[^\d]/g, '')) || ''), fl = P(['floor', '층']);
  const ar = P(['buildingAr', '건물면적', '전용면적']), pl = P(['plottageAr', '대지면적', '대지권면적']);
  const key = [gu, dong, jb, date, amt, fl, ar].join('|'), cancel = P(['cdealType', '해제여부']), cday = P(['cdealDay', '해제사유발생일']);
  return { key: key, row: ['TRUE', key, gu, dong, jb, fl, ar, pl, P(['buildYear', '건축년도']), P(['buildingUse', '건물주용도', '건축물주용도']), P(['landUse', '용도지역']),
    date, amt, P(['dealingGbn', '거래유형']), P(['shareDealingType', '구분']), (/O|Y/i.test(cancel) || cday) ? '해제' : '', Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd')] };
}
// 여러 달 받아서 탭에 합치기 (새 거래 추가, 해제 반영 — 공개 체크·찾은 지번·좌표는 유지)
function rtCollect_(months) {
  const key = rtKey_(); if (!key) throw new Error('인증키가 없습니다. setupBuilding(건축물대장)을 먼저 해 주세요.');
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = rtSheet_(ss, RT.SHEET, RT.HEAD), N = RT.HEAD.length;
  const last = sh.getLastRow(), cur = last > 1 ? sh.getRange(2, 1, last - 1, N).getDisplayValues() : [];
  const pos = {}; cur.forEach(function (r, i) { pos[r[1]] = i; });
  const jsh = rtSheet_(ss, RT.JSHEET, RT.JHEAD), JN = RT.JHEAD.length, jl = jsh.getLastRow(), jcur = jl > 1 ? jsh.getRange(2, 1, jl - 1, JN).getDisplayValues() : [], jpos = {};
  jcur.forEach(function (r, i) { jpos[r[1]] = i; });
  const now = new Date(); let added = 0, cancelled = 0, jadd = 0;
  for (let k = 0; k < months; k++) {
    const dt = new Date(now.getFullYear(), now.getMonth() - k, 1), ym = Utilities.formatDate(dt, 'Asia/Seoul', 'yyyyMM');
    Object.keys(RT.GU).forEach(function (gu) {
      rtFetchMonth_(RT.GU[gu], ym, key).forEach(function (o) {
        if (/집합/.test(rtPick_(o, ['buildingType', '유형']))) {   // 상가·사무실 호실 거래 → 「상가 실거래」 탭
          const j = rtJRow_(o, gu), ji = jpos[j.key];
          if (ji == null) { jpos[j.key] = jcur.length; jcur.push(j.row); jadd++; } else if (j.row[15] && !jcur[ji][15]) jcur[ji][15] = '해제';
          return;
        }
        const r = rtRow_(o, gu); if (!r) return;
        const i = pos[r.key];
        if (i == null) { pos[r.key] = cur.length; cur.push(r.row); added++; }
        else if (r.row[15] && !cur[i][15]) { cur[i][15] = '해제'; cancelled++; }
      });
    });
  }
  cur.sort(function (a, b) { return a[11] < b[11] ? 1 : a[11] > b[11] ? -1 : 0; });   // 최신 계약일이 위로
  if (cur.length) { const rg = sh.getRange(2, 1, cur.length, N); rg.setNumberFormat('@'); rg.setValues(cur); }
  jcur.sort(function (a, b) { return a[11] < b[11] ? 1 : a[11] > b[11] ? -1 : 0; });
  if (jcur.length) { const jr = jsh.getRange(2, 1, jcur.length, JN); jr.setNumberFormat('@'); jr.setValues(jcur); }
  CacheService.getScriptCache().removeAll(['rt_n', 'sd_n', 'sd2_n']);
  return { added: added, cancelled: cancelled, total: cur.length, jadd: jadd, jtotal: jcur.length };
}
// 「5**」 → [500, 599],  「12*」 → [120, 129],  「7」 → [7, 7]
function rtBunRange_(jb) {
  const m = /^(산)?(\d*)(\**)/.exec(String(jb || '').replace(/\s+/g, '')); if (!m || !m[2]) return null;
  const n = m[3].length, lo = +m[2] * Math.pow(10, n), hi = lo + Math.pow(10, n) - 1;
  return { mt: !!m[1], lo: lo, hi: hi };
}
// 건축물대장 표제부: 한 동의 한 본번(부번 전체)
function rtBrByBun_(gu, dong, bun, mt, key) {
  const g = BJD[gu]; if (!g || !g[1][dong]) return { error: '법정동코드 없음' };
  const out = []; let page = 1;
  while (page < 10) {
    const url = BLD_API + '?serviceKey=' + encodeURIComponent(key) + '&sigunguCd=' + g[0] + '&bjdongCd=' + g[1][dong] + '&platGbCd=' + (mt ? '1' : '0') +
      '&bun=' + ('0000' + bun).slice(-4) + '&numOfRows=100&pageNo=' + page + '&_type=json';
    let res; try { res = UrlFetchApp.fetch(url, { muteHttpExceptions: true }); } catch (e) { return { error: String(e) }; }
    if (res.getResponseCode() !== 200) return { error: 'HTTP ' + res.getResponseCode() };
    let j; try { j = JSON.parse(res.getContentText()); } catch (e) { return { error: '형식' }; }
    const hd = j.response && j.response.header; if (hd && hd.resultCode && hd.resultCode !== '00') return { error: hd.resultCode + ' ' + hd.resultMsg };
    const body = j.response && j.response.body || {}; let it = body.items && body.items.item; if (!it) break; if (!Array.isArray(it)) it = [it];
    it.forEach(function (b) { out.push(b); });
    if (out.length >= +(body.totalCount || 0) || it.length < 100) break;
    page++;
  }
  return out;
}
// 하루 조회 수 세기
function rtQuota_(n) {
  const p = PropertiesService.getScriptProperties(), today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd');
  let q = {}; try { q = JSON.parse(p.getProperty('RT_QUOTA2') || '{}'); } catch (e) { }
  if (q.d !== today) q = { d: today, n: 0 };
  if (n) { q.n += n; p.setProperty('RT_QUOTA2', JSON.stringify(q)); }
  return RT.DAY_LIMIT - q.n;
}
// 거래 1건 ↔ 건물 후보 비교 → 점수 (작을수록 비슷)
function rtScore_(deal, c) {
  const land = parseFloat(deal.land), bld = parseFloat(deal.bld), yr = +deal.year;
  if (!(land > 0)) return null;
  if (!(c.plat > 0)) {   // 대장에 대지면적이 비어 있는 건물: 연면적 1% 안 + 건축년도 같아야 인정
    if (!(bld > 0 && c.tot > 0 && yr && c.yr === yr)) return null;
    const d0 = Math.abs(bld - c.tot) / bld; return d0 <= 0.01 ? 0.5 + d0 : null;
  }
  const dl = Math.abs(land - c.plat); if (dl > Math.max(1, land * 0.01)) return null;          // 대지면적은 거의 똑같아야 함
  let s = dl / land;
  if (bld > 0 && c.tot > 0) { const db = Math.abs(bld - c.tot) / bld; if (db > 0.03) return null; s += db; }   // 연면적 3% 안
  else s += 0.02;
  if (yr && c.yr) { if (Math.abs(yr - c.yr) > 1) return null; s += Math.abs(yr - c.yr) * 0.005; }               // 건축년도 ±1년
  return s;
}
// 정확한 지번 찾기
// 동 전체 건축물대장(표제부)을 1,000건씩 받아 「건축물대장 색인2」 탭에 보관 (번지 하나씩 조회하지 않아 하루 한도를 거의 안 씀)
const RT_IDX2 = '건축물대장 색인2';
function rtIndexDong_(ix, gu, dong, key, deadline) {
  const code = BJD[gu]; if (!code || !code[1][dong]) return { error: '법정동코드 없음' };
  const all = [], seen = {}; let size = 100, page = 1, total = -1, tries = 0;   // 서버가 한 번에 100건까지만 줌 → 100건씩 차례로
  while (total < 0 || (page - 1) * size < total) {
    if (Date.now() > deadline) return { timeout: true };
    const url = BLD_API + '?serviceKey=' + encodeURIComponent(key) + '&sigunguCd=' + code[0] + '&bjdongCd=' + code[1][dong] + '&numOfRows=' + size + '&pageNo=' + page + '&_type=json';
    let res; try { res = UrlFetchApp.fetch(url, { muteHttpExceptions: true }); } catch (e) { res = null; }
    rtQuota_(1);
    const txt = res ? res.getContentText() : '', code0 = res ? res.getResponseCode() : 0;
    let j = null; try { j = JSON.parse(txt); } catch (e) { }
    if (!res || code0 === 503 || code0 === 504 || /TIMEOUT/i.test(txt.slice(0, 400))) { if (++tries > 6) return { error: '건축물대장 서버 응답 지연 (나중에 다시)' }; Utilities.sleep(1500); continue; }
    if (code0 !== 200 || !j || !j.response) return { error: (txt.match(/errMsg"?\s*[:>]\s*"?([A-Z_]+)/) || [])[1] || ('HTTP ' + code0 + ' ' + txt.slice(0, 100)) };   // 한도 초과 등
    const hd = j.response.header; if (hd && hd.resultCode && hd.resultCode !== '00') return { error: hd.resultCode + ' ' + hd.resultMsg };
    const body = j.response.body || {}; let it = body.items && body.items.item; it = !it ? [] : (Array.isArray(it) ? it : [it]);
    total = +(body.totalCount || 0);
    if (!total && !all.length) return { error: '조회 결과 0건 (동 전체 조회가 막혔을 수 있음)' };
    if (page === 1 && it.length && it.length < size && it.length < total) size = it.length;   // 서버 한 페이지 크기에 맞춤
    it.forEach(function (x) { const k = x.mgmBldrgstPk || [x.bun, x.ji, x.dongNm, x.mainAtchGbCd, x.totArea].join('|'); if (seen[k]) return; seen[k] = 1; all.push(x); });   // 중복 방지
    if (!it.length) break;
    page++; tries = 0;
  }
  // 같은 지번(산·본번·부번)의 주건축물만 모아 연면적 합계
  const lot = {};
  all.forEach(function (x) {
    if (String(x.mainAtchGbCdNm || '주').indexOf('주') !== 0) return;
    const mt = String(x.platGbCd) === '1', k = (mt ? '산' : '') + (+x.bun) + '-' + (+x.ji);
    if (!(+x.bun)) return;
    const o = lot[k] || (lot[k] = { mt: mt, bun: +x.bun, ji: +x.ji, plat: 0, tot: 0, yr: 0, use: String(x.mainPurpsCdNm || '') });
    o.tot += +x.totArea || 0; o.plat = Math.max(o.plat, +x.platArea || 0);
    const ap = String(x.useAprDay || '').slice(0, 4); if (+ap && (!o.yr || +ap < o.yr)) o.yr = +ap;
  });
  const today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  const rows = Object.keys(lot).map(function (k) { const o = lot[k];
    return [gu + '|' + dong + '|' + (o.mt ? '산' : '') + '|' + o.bun, gu, dong, String(o.bun), String(o.ji), String(o.plat), String(Math.round(o.tot * 100) / 100), String(o.yr || ''), o.use, today]; });
  // 이 동의 예전 줄은 지우고 새로 씀
  const last = ix.getLastRow();
  if (last > 1) {
    const old = ix.getRange(2, 1, last - 1, RT.IDX_HEAD.length).getDisplayValues().filter(function (r) { return !(r[1] === gu && r[2] === dong); });
    ix.getRange(2, 1, last - 1, RT.IDX_HEAD.length).clearContent();
    if (old.length) ix.getRange(2, 1, old.length, RT.IDX_HEAD.length).setValues(old);
  }
  if (rows.length) ix.getRange(ix.getLastRow() + 1, 1, rows.length, RT.IDX_HEAD.length).setNumberFormat('@').setValues(rows);
  return { n: rows.length, raw: all.length };
}
function rtMatch_(maxMs) {
  const key = rtKey_(); if (!key) return { done: 0 };
  const t0 = Date.now(), deadline = t0 + maxMs, ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = rtSheet_(ss, RT.SHEET, RT.HEAD), N = RT.HEAD.length;
  if (sh.getLastRow() < 2) return { done: 0 };
  const V = sh.getRange(2, 1, sh.getLastRow() - 1, N).getDisplayValues();
  const props = PropertiesService.getScriptProperties();
  let idx = {}; try { idx = JSON.parse(props.getProperty('RT_IDX2') || '{}'); } catch (e) { }
  const ix = rtSheet_(ss, RT_IDX2, RT.IDX_HEAD); try { ix.hideSheet(); } catch (e) { }
  if (props.getProperty('RT_IDX_VER') !== '3') {   // 예전(첫 100건만 중복 저장된) 색인은 지우고 처음부터 다시 받기
    idx = {}; props.setProperty('RT_IDX2', '{}'); props.setProperty('RT_IDX_VER', '3');
    if (ix.getLastRow() > 1) ix.getRange(2, 1, ix.getLastRow() - 1, RT.IDX_HEAD.length).clearContent();
    V.forEach(function (row) { if (/^찾음 \(/.test(row[17])) { row[16] = ''; row[17] = ''; row[18] = ''; row[19] = ''; } });   // 예전 색인으로 찾은 결과도 다시 확인 (직접 적은 값은 유지)
  }
  const retry = function (row) { return !row[15] && !row[16] && !/^(찾음|직접)/.test(row[17]) && !/형식/.test(row[17]); };
  // 0) 지번은 찾았는데 지도 좌표가 없는 거래부터 위치 찾기 (실행 시간의 절반까지)
  const secret0 = props.getProperty('NAVER_SECRET'); let geoN = 0, geoFail = 0;
  const geoUntil = t0 + maxMs * 0.5;
  const geocodeRow = function (row) {
    const addr = '서울특별시 ' + row[2] + ' ' + row[3] + ' ' + row[16]; let pt = null;
    try { if (secret0) pt = naverGeocode_(addr, secret0); } catch (e) { }
    if (!pt) { try { const g2 = Maps.newGeocoder().setRegion('kr').setLanguage('ko').geocode(addr); if (g2.status === 'OK' && g2.results.length) pt = { lat: g2.results[0].geometry.location.lat, lng: g2.results[0].geometry.location.lng }; } catch (e) { } }
    if (pt) { row[18] = String(Math.round(pt.lat * 1e6) / 1e6); row[19] = String(Math.round(pt.lng * 1e6) / 1e6); geoN++; } else { row[18] = '없음'; geoFail++; }
  };
  for (let r = 0; r < V.length && Date.now() < geoUntil; r++) { const row = V[r]; if (row[16] && !row[18] && !row[15]) geocodeRow(row); }
  // 1) 거래가 있는 동 중 아직 안 받은(또는 30일 지난) 동의 건축물대장을 거래 많은 동부터 받기
  const need = {};
  V.forEach(function (row) { if (retry(row) && BJD[row[2]] && BJD[row[2]][1][row[3]]) { const k = row[2] + '|' + row[3]; need[k] = (need[k] || 0) + 1; } });
  const stale = function (k) { return !idx[k] || (Date.now() - new Date(idx[k]).getTime()) > 30 * 864e5; };
  const todo = Object.keys(need).filter(stale).sort(function (a, b) { return need[b] - need[a]; });
  let err = '';
  for (let i = 0; i < todo.length; i++) {
    if (Date.now() > deadline - 20000 || rtQuota_(0) <= 0) break;
    const gu = todo[i].split('|')[0], dong = todo[i].split('|')[1];
    const r = rtIndexDong_(ix, gu, dong, key, deadline - 10000);
    if (r.timeout) break;
    if (r.error) { err = dong + ': ' + r.error; Logger.log('건축물대장 받기 실패 %s', err); break; }
    idx[todo[i]] = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'); props.setProperty('RT_IDX2', JSON.stringify(idx));
    Logger.log('%s %s 건축물대장 %s곳 저장 (원본 %s건)', gu, dong, String(r.n), String(r.raw));
  }
  // 2) 받아 둔 동의 거래를 시트 안에서 비교 (조회 없음)
  const cand = {};
  if (ix.getLastRow() > 1) ix.getRange(2, 1, ix.getLastRow() - 1, RT.IDX_HEAD.length).getDisplayValues().forEach(function (r) {
    if (r[3] === '') return; (cand[r[1] + '|' + r[2]] = cand[r[1] + '|' + r[2]] || []).push({ bun: +r[3], ji: +r[4], plat: +r[5], tot: +r[6], yr: +String(r[7]).slice(0, 4), mt: /^산/.test(r[0].split('|')[2]) });
  });
  Object.keys(idx).forEach(function (k) { if (!(cand[k] && cand[k].length)) delete idx[k]; });   // 받았다고 했는데 줄이 없는 동은 다시 받기
  props.setProperty('RT_IDX2', JSON.stringify(idx));
  const today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), secret = props.getProperty('NAVER_SECRET');
  let done = 0, found = 0, land = null, landN = 0;
  for (let r = 0; r < V.length; r++) {
    const row = V[r]; if (!retry(row)) continue;
    const gu = row[2], dong = row[3], rg = rtBunRange_(row[4]);
    if (!rg || !BJD[gu] || !BJD[gu][1][dong]) { row[17] = '없음 (지번 형식)'; continue; }
    if (!idx[gu + '|' + dong]) { row[17] = ''; continue; }   // 아직 이 동 건축물대장을 못 받음 → 다음에
    const deal = { land: row[8], bld: row[9], year: row[7] };
    const list = (cand[gu + '|' + dong] || []).filter(function (c) { return c.bun >= rg.lo && c.bun <= rg.hi && !!c.mt === !!rg.mt; });
    const sc = list.map(function (c) { return { c: c, s: rtScore_(deal, c) }; }).filter(function (x) { return x.s != null; }).sort(function (a, b) { return a.s - b.s; });
    done++;
    // 대지·연면적이 소수점까지 똑같은 건물이 딱 한 곳이면 (비슷한 건물이 근처에 있어도) 그 건물로 인정
    const land0 = parseFloat(row[8]), bld0 = parseFloat(row[9]);
    const same = list.filter(function (c) { return c.plat > 0 && Math.abs(c.plat - land0) <= 0.1 && bld0 > 0 && Math.abs(c.tot - bld0) <= 0.5; });
    if (same.length === 1) sc.splice(0, sc.length, { c: same[0], s: 0 });
    if (sc.length === 1 || (sc.length > 1 && sc[1].s - sc[0].s > 0.01)) {
      const c = sc[0].c, jb = (rg.mt ? '산' : '') + c.bun + (c.ji ? '-' + c.ji : '');
      if (row[16] !== jb) { row[18] = ''; row[19] = ''; }
      row[16] = jb; row[17] = '찾음 (대지·연면적 일치)'; found++;
    } else {
      row[17] = (sc.length ? '여러 건물 ' + sc.length + '곳' : '없음') + ' (' + today + ')';
      // 연면적이 소수점까지(±0.05㎡) 같고 건축년도도 같은 건물이 번지대에 딱 한 곳 → 그 건물 (대장의 대지면적이 옛 값으로 남아 있는 경우 대비, 검증 정확도 99%)
      const yr0 = +row[7] || 0, ty = bld0 > 0 && yr0 ? list.filter(function (c) { return Math.abs(c.tot - bld0) <= 0.05 && c.yr === yr0; }) : [];
      if (ty.length === 1) { const c = ty[0], jb = (rg.mt ? '산' : '') + c.bun + (c.ji ? '-' + c.ji : ''); if (row[16] !== jb) { row[18] = ''; row[19] = ''; } row[16] = jb; row[17] = '찾음 (연면적·건축년도 일치)'; found++; continue; }
      if (land === null) land = rtLandLoad_(ss);
      const lt = land && rtLandTry_(land, row, rg, cand[gu + '|' + dong] || []);
      if (lt) { row[16] = lt.jb; row[17] = '찾음 (토지대장 면적·용도지역 일치)'; row[18] = lt.lat; row[19] = lt.lng; found++; landN++; }
    }
  }
  // 찾았는데 좌표가 없는 거래(시간 부족 등)는 다음 실행에서 좌표만 채움
  for (let r = 0; r < V.length && Date.now() < deadline; r++) { const row = V[r]; if (row[16] && !row[18] && !row[15]) geocodeRow(row); }
  const cur = sh.getRange(2, 1, V.length, N); cur.setNumberFormat('@'); cur.setValues(V); CacheService.getScriptCache().remove('rt_n');
  const remain = V.filter(function (row) { return !row[15] && !row[16] && !row[17]; }).length;
  const noXY = V.filter(function (row) { return row[16] && !row[18] && !row[15]; }).length;
  return { done: done, found: found, landN: landN, quotaLeft: rtQuota_(0), remain: remain, error: err, geo: geoN, geoFail: geoFail, noXY: noXY };
}
// ───────── 토지대장(토지특성정보) 비교 ─────────
// 건축물대장으로 못 찾은 거래를 「토지 색인」 탭의 필지 면적·용도지역과 비교해서 지번을 찾음
// 자료 바꾸기: 새 「토지색인_YYYYMMDD.csv」를 구글 드라이브에 올리고 landImport 를 한 번 실행
const LAND = { SHEET: '토지 색인', HEAD: ['구', '동', '산', '본번', '부번', '면적', '지목', '용도지역1', '용도지역2', '위도', '경도'] };
function landImport() {
  const it = DriveApp.searchFiles("title contains '토지색인_' and trashed = false");
  let f = null;
  while (it.hasNext()) { const x = it.next(); if (/^토지색인_\d{8}\.csv$/.test(x.getName()) && (!f || x.getName() > f.getName())) f = x; }
  if (!f) { Logger.log('❌ 드라이브에서 「토지색인_YYYYMMDD.csv」 파일을 찾지 못했습니다. 파일을 드라이브에 올린 뒤 다시 실행해 주세요.'); return; }
  const rows = Utilities.parseCsv(f.getBlob().getDataAsString('UTF-8'));
  if (!rows.length || rows[0].join(',') !== LAND.HEAD.join(',')) { Logger.log('❌ 파일 형식이 다릅니다: %s', f.getName()); return; }
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  let sh = ss.getSheetByName(LAND.SHEET); if (!sh) sh = ss.insertSheet(LAND.SHEET);
  sh.clear();
  const data = rows.slice(1).filter(function (r) { return r.length === LAND.HEAD.length; });
  if (sh.getMaxRows() < data.length + 1) sh.insertRowsAfter(sh.getMaxRows(), data.length + 1 - sh.getMaxRows());
  if (sh.getMaxColumns() > LAND.HEAD.length) sh.deleteColumns(LAND.HEAD.length + 1, sh.getMaxColumns() - LAND.HEAD.length);
  sh.getRange(1, 1, 1, LAND.HEAD.length).setValues([LAND.HEAD]).setFontWeight('bold');
  sh.getRange(2, 1, data.length, LAND.HEAD.length).setNumberFormat('@');
  for (let i = 0; i < data.length; i += 10000) { const part = data.slice(i, i + 10000); sh.getRange(i + 2, 1, part.length, LAND.HEAD.length).setValues(part); SpreadsheetApp.flush(); }
  const day = f.getName().replace(/\D/g, '');
  PropertiesService.getScriptProperties().setProperty('LAND_DATE', day);
  sh.getRange('A1').setNote('토지특성정보 기준일 ' + day + ' · 파일 ' + f.getName());
  try { sh.hideSheet(); } catch (e) { }
  // 「없음」·「여러 건물」 거래는 자동 실행 때마다 다시 비교하므로 따로 지울 것 없음
  Logger.log('✅ 토지 색인 %s필지 저장 (기준일 %s). 이어서 rtMatchNow 를 실행하면 못 찾은 거래를 다시 비교합니다.', String(data.length), day);
}
function rtLandLoad_(ss) {
  const sh = ss.getSheetByName(LAND.SHEET); if (!sh || sh.getLastRow() < 2) return false;
  const out = {};
  sh.getRange(2, 1, sh.getLastRow() - 1, LAND.HEAD.length).getValues().forEach(function (r) {
    (out[r[0] + '|' + r[1]] = out[r[0] + '|' + r[1]] || []).push({ mt: String(r[2]) === '1', bun: +r[3], ji: +r[4], area: +r[5], jm: String(r[6]), z1: String(r[7]), z2: String(r[8]), lat: String(r[9]), lng: String(r[10]) });
  });
  return out;
}
// 같은 번지대 안에서 면적(0.05㎡ 이내)·용도지역이 같은 필지가 딱 한 곳이고, 그 필지 건물(건축물대장)과도 어긋나지 않을 때만 인정
function rtLandTry_(land, row, rg, bldList) {
  const area = parseFloat(row[8]), bld = parseFloat(row[9]), yr = +row[7] || 0, zone = String(row[5] || '').replace(/지역$/, '').trim();
  if (!(area > 0) || row[10]) return null;   // 지분 거래는 대지면적이 지분만큼이라 비교 불가
  let m = (land[row[2] + '|' + row[3]] || []).filter(function (c) { return c.mt === !!rg.mt && c.bun >= rg.lo && c.bun <= rg.hi && Math.abs(c.area - area) <= 0.05; });
  if (zone) m = m.filter(function (c) { return c.z1 === zone || c.z2 === zone; });
  if (m.length > 1) m = m.filter(function (c) { return c.jm === '대'; });
  if (m.length !== 1) return null;
  const c = m[0], b = bldList.filter(function (x) { return x.bun === c.bun && x.ji === c.ji && !!x.mt === c.mt; })[0];
  if (b) {
    if (bld > 0 && b.tot > 0 && Math.abs(b.tot - bld) / bld > 0.05) return null;
    if (yr && b.yr && Math.abs(yr - b.yr) > 2) return null;
  } else if (yr && yr < new Date().getFullYear() - 3) return null;   // 대장에 건물이 없는 필지는 신축 거래일 때만
  return { jb: (c.mt ? '산' : '') + c.bun + (c.ji ? '-' + c.ji : ''), lat: c.lat, lng: c.lng };
}
// 자동 실행을 10분마다로 바꾸고 바로 한 번 찾기
function rtSpeedUp() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'rtAuto') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('rtAuto').timeBased().everyMinutes(10).create();
  Logger.log('✅ 10분마다 자동으로 이어서 찾습니다. 지금 한 번 바로 실행합니다…');
  rtMatchNow();
}
// 지금 바로 지번 찾기 (편집기에서 실행 · 한 번에 약 5분)
function rtMatchNow() {
  const m = rtMatch_(300000);
  const all = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(RT.SHEET).getRange(2, 18, SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(RT.SHEET).getLastRow() - 1, 1).getDisplayValues();
  const ok = all.filter(function (r) { return /^(찾음|직접)/.test(r[0]); }).length;
  Logger.log('이번에 비교 %s건 · 새로 찾음 %s건(토지대장 ' + (m.landN || 0) + '건 포함) · 지금까지 찾은 거래 %s건 · 아직 건축물대장 대기 %s건 · 지도 위치 이번에 %s건 채움 (실패 %s, 남은 %s건)%s', String(m.done), String(m.found), String(ok), String(m.remain), String(m.geo), String(m.geoFail), String(m.noXY), m.error ? ' · 오류: ' + m.error : '');
}
// 홈페이지용: [계약일, 구, 동, 지번, 찾음(1/0), 용도지역, 건물용도, 건축년도, 대지㎡, 연면적㎡, 금액(만), 지분(1/0), 위도, 경도, 거래유형, 토지대장㎡, 등기확인(지분/일부/전체)]
function rtFeed_() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = ss.getSheetByName(RT.SHEET);
  if (!sh || sh.getLastRow() < 2) return { updated: new Date().toISOString(), rows: [] };
  const V = sh.getRange(2, 1, sh.getLastRow() - 1, RT.HEAD.length).getDisplayValues(), rows = [];
  // '실거래 확인' 시트: 등기부로 직접 확인한 거래(지분/일부/전체) — 추정보다 우선
  const CF = {}; try { const cs = ss.getSheetByName('실거래 확인'); if (cs && cs.getLastRow() > 1) cs.getRange(2, 1, cs.getLastRow() - 1, 5).getDisplayValues().forEach(function (c) { if (c[2] && c[4]) CF[[c[0], c[1], String(c[2]).trim(), String(c[3]).trim().slice(0, 7)].join('|')] = String(c[4]); }); } catch (e) { }
  const cfOf = function (r) { const v = CF[[r[2], r[3], r[16], String(r[11]).slice(0, 7)].join('|')] || CF[[r[2], r[3], r[16], ''].join('|')] || ''; return /지분/.test(v) ? '지분' : /일부|호실|구분/.test(v) ? '일부' : /전체/.test(v) ? '전체' : ''; };
  // 토지대장 면적(토지 색인): 신고 대지면적과 크게 다르면 홈페이지에서 표시 (지번을 찾은 거래만, 여러 필지면 합계)
  let land = null; try { land = rtLandLoad_(ss); } catch (e) { }
  const landArea = function (gu, dong, jbs) {
    if (!land) return 0; const L = land[gu + '|' + dong] || []; let sum = 0, hit = 0;
    String(jbs).split(/\s*[,·]\s*/).forEach(function (j) {
      const m = /^(산)?\s*(\d+)(?:-(\d+))?$/.exec(j.replace(/외.*$/, '').trim()); if (!m) return;
      const c = L.filter(function (x) { return x.mt === !!m[1] && x.bun === +m[2] && x.ji === (+m[3] || 0); })[0];
      if (c && c.area > 0) { sum += c.area; hit++; }
    });
    return hit ? Math.round(sum * 10) / 10 : 0;
  };
  V.forEach(function (r) {
    if (!/^(TRUE|O|Y|1|예)$/i.test(String(r[0]).trim()) || r[15]) return;
    const ok = !!r[16], la = parseFloat(r[18]), ln = parseFloat(r[19]);
    rows.push([r[11], r[2], r[3], ok ? r[16] : r[4], ok ? 1 : 0, r[5], r[6], +r[7] || 0, +r[8] || 0, +r[9] || 0, +r[12] || 0, /지분/.test(r[10]) ? 1 : 0,
      la > 30 ? la : null, ln > 120 ? ln : null, /직거래/.test(r[13]) ? '직거래' : '중개', ok ? landArea(r[2], r[3], r[16]) : 0, ok ? cfOf(r) : '']);
  });
  return { updated: new Date().toISOString(), rows: rows };
}
// 10분마다: 하루 한 번 최근 3개월 다시 받기 + 지번 찾기 (약 4분)
// 상가·사무실 호실 거래 (홈페이지 ?sdeals=1) — 지번은 앞자리 그대로(5**), 지도 위치는 그 번지대 필지들의 가운데
function sdFeed_() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = ss.getSheetByName(RT.JSHEET);
  if (!sh || sh.getLastRow() < 2) return { updated: new Date().toISOString(), rows: [], cent: {} };
  const V = sh.getRange(2, 1, sh.getLastRow() - 1, RT.JHEAD.length).getDisplayValues(), rows = [], need = {};
  V.forEach(function (r) {
    if (!/^(TRUE|O|Y|1|예)$/i.test(String(r[0]).trim()) || r[15]) return;
    const ar = parseFloat(r[6]), amt = +r[12] || 0; if (!(ar > 0) || !amt) return;
    rows.push([r[11], r[2], r[3], r[4], r[5], ar, parseFloat(r[7]) || 0, +r[8] || 0, r[9], r[10], amt, /지분/.test(r[14]) ? 1 : 0, /직거래/.test(r[13]) ? 1 : 0]);
    need[r[2] + '|' + r[3]] = 1; const g = sdGroup_(r[4]); if (g) need[r[2] + '|' + r[3] + '|' + (g.mt ? 1 : 0) + '|' + g.lo + '|' + g.hi] = 1;
  });
  const cent = {}; let land = null; try { land = rtLandLoad_(ss); } catch (e) { }
  if (land) Object.keys(need).forEach(function (k) {
    const p = k.split('|'), L = (land[p[0] + '|' + p[1]] || []).filter(function (c) { return (p.length < 3 ? !c.mt : (c.mt === (p[2] === '1') && c.bun >= +p[3] && c.bun <= +p[4])) && +c.lat > 30 && +c.lng > 120; });
    if (!L.length) return; let a = 0, b = 0; L.forEach(function (c) { a += +c.lat; b += +c.lng; });
    cent[k] = [Math.round(a / L.length * 1e6) / 1e6, Math.round(b / L.length * 1e6) / 1e6, L.length];
  });
  return { updated: new Date().toISOString(), rows: rows, cent: cent };
}
// 번지대 묶음: 본번 첫 자리 + 자릿수 (426·579-3·5** → 4**·5**, 61·6* → 6*, 한 자리 → 1~9) — 홈페이지와 같은 규칙
function sdGroup_(jb) {
  const m = /^(산)?(\d)([\d*]*)/.exec(String(jb || '').replace(/\s+/g, '').split('-')[0]); if (!m) return null;
  const n = m[3].length; if (!n) return { mt: !!m[1], lo: 1, hi: 9 };
  const p = Math.pow(10, n), lo = +m[2] * p; return { mt: !!m[1], lo: lo, hi: lo + p - 1 };
}
// 처음 한 번: 최근 5년치 상가·사무실(호실) 거래 받기 (빌딩 거래도 같이 다시 확인 — 이미 있는 거래는 그대로)
function setupShopDeals() {
  const r = rtCollect_(RT.MONTHS);
  Logger.log('✅ 「%s」 탭: 호실 거래 %s건 (새로 %s건) · 빌딩 거래 새로 %s건. 이후 10분 자동 갱신(rtAuto)에 함께 반영됩니다.', RT.JSHEET, r.jtotal, r.jadd, r.added);
  const d = sdFeed_(), by = {};
  d.rows.forEach(function (x) { const k = x[1] + ' ' + x[2]; by[k] = (by[k] || 0) + 1; });
  Logger.log('동별 건수(해제 제외): %s', Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).map(function (k) { return k + ' ' + by[k]; }).join(' · '));
}
function rtAuto() {
  const p = PropertiesService.getScriptProperties(), today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  const lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return;
  try {
    let hpDid = false;   // 병의원(심평원): 하루 한 번, 새벽 5시 이후 첫 실행 때 받음
    if (hpProps_().getProperty('HP_LAST') !== today && +Utilities.formatDate(new Date(), 'Asia/Seoul', 'H') >= 5) { hpDid = true; try { const h = hpCollect_(); hpProps_().setProperty('HP_LAST', today); Logger.log('병의원 갱신: 운영 %s곳 (새로 %s · 빠짐 %s)', h.live, h.added, h.gone); } catch (e) { Logger.log('병의원 갱신 실패: %s', e.message); } }
    if (hpDid) return;
    const moDone = hpProps_().getProperty('MO_DONE') || '', moAge = moDone ? (new Date(today) - new Date(moDone)) / 864e5 : 99;
    if (hpProps_().getProperty('MO_JOB') || hpProps_().getProperty('MO_READY') === '1' || (hpProps_().getProperty('HP_LAST') === today && moAge >= 7)) {   // 행안부 인허가: 7일마다 새로 받음 · 받는 중이면 시간 상관없이 10분마다 이어서 · 다 받으면 붙임
      try { const r = moisRun_(180000); if (r.applied != null) Logger.log('행안부 인허가 반영: 신고 면적 %s곳', String(r.applied)); } catch (e) { Logger.log('행안부 인허가 받기 실패(다음에 이어서): %s', e.message); }
      return;
    }
    if (p.getProperty('RT_LAST') !== today) { try { const r = rtCollect_(RT.RECENT); p.setProperty('RT_LAST', today); Logger.log('실거래 갱신: 새 거래 %s건, 해제 %s건', r.added, r.cancelled); } catch (e) { Logger.log('실거래 갱신 실패: %s', e); } }
    const m = rtMatch_(270000); if (m.done) Logger.log('지번 찾기 %s건 처리 · 남은 거래 %s건 (오늘 남은 조회 %s)', m.done, m.remain, m.quotaLeft);
  } finally { lock.releaseLock(); }
}
function setupRealDeals() {
  const key = rtKey_(); if (!key) { Logger.log('❌ 건축물대장 인증키가 없습니다. 11번(setupBuilding)을 먼저 해 주세요.'); return; }
  try { rtFetchMonth_('11680', Utilities.formatDate(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1), 'Asia/Seoul', 'yyyyMM'), key); }
  catch (e) { Logger.log('❌ 실거래 API 연결 실패: %s\n공공데이터포털에서 「국토교통부_상업업무용 부동산 매매 실거래가 자료」 활용신청이 승인됐는지 확인해 주세요. (승인 직후에는 1~2시간 걸릴 수 있음)', e); return; }
  // 건축물대장을 본번 단위(부번 전체)로 받을 수 있는지 시험 (신사동 578 → 사무소 건물 578-1이 나와야 함)
  const t = rtBrByBun_('강남구', '신사동', 578, false, key);
  if (t.error) Logger.log('⚠ 건축물대장 본번 조회 시험 실패: %s (지번 찾기가 안 될 수 있음)', t.error);
  else Logger.log('건축물대장 본번 조회 시험: 신사동 578번지 건물 %s곳 (부번: %s)', t.length, t.map(function (x) { return +x.ji; }).join(', '));
  const r = rtCollect_(RT.MONTHS);
  PropertiesService.getScriptProperties().setProperty('RT_LAST', Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'));
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'rtAuto') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('rtAuto').timeBased().everyMinutes(10).create();
  Logger.log('✅ 최근 %s개월 빌딩 거래 %s건을 「%s」 탭에 저장했습니다. 10분마다 자동으로 새 거래를 받고 정확한 지번을 찾습니다 (처음 며칠은 지번 찾기가 진행 중).', RT.MONTHS, r.total, RT.SHEET);
}

/* ---------- 매물 상세 「업종현황」: 소상공인시장진흥공단 상가(상권)정보 · 지번 단위 상가업소 조회 ----------
 * 처음 한 번: 공공데이터포털에서 「소상공인시장진흥공단_상가(상권)정보」 활용신청 (건축물대장과 같은 인증키 사용)
 * 사업자 등록 기준이라 사무실(법인·업무시설)은 대부분 빠지고 상가·병의원 위주로 나오며, 분기마다 갱신됩니다.
 */
const SHOP_API = 'https://apis.data.go.kr/B553077/api/open/sdsc2/storeListInPnu';
// 매물번호 → 구|동|지번 (공개하지 않는 내부 정보)
function itemAddr_(id) {
  if (/^G[0-9A-F]{6}$/.test(id)) {
    const sh = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.GS_SHEET); if (!sh || sh.getLastRow() < 2) return null;
    const V = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getDisplayValues();
    for (let i = 0; i < V.length; i++) if (V[i][0] && 'G' + shortHash_('gs|' + String(V[i][0]).trim()).slice(0, 6).toUpperCase() === id)
      return /^(TRUE|O|Y|1|예)$/i.test(String(V[i][1]).trim()) ? String(V[i][3] || CONFIG.DEFAULT_GU).trim() + '|' + String(V[i][4]).replace(/\s+/g, '') + '|' + String(V[i][5]).replace(/\s+/g, '') : null;
    return null;
  }
  const cache = CacheService.getScriptCache();
  let a = cache.get('ad_' + id);
  if (!a) { try { buildListings_(); } catch (e) { } a = cache.get('ad_' + id); }   // 목록을 다시 만들면서 주소표도 채움
  return a;
}
function shopsFor_(id) {
  const a = itemAddr_(id); if (!a) return { ok: false, error: '매물 없음' };
  const p = a.split('|'), gu = p[0], dong = p[1], jb = p[2], code = BJD[gu];
  const m = /^(산)?\s*(\d+)(?:-(\d+))?/.exec(jb || ''); if (!code || !code[1][dong] || !m) return { ok: false, error: '지번 형식' };
  const pnu = code[0] + code[1][dong] + (m[1] ? '2' : '1') + ('0000' + m[2]).slice(-4) + ('0000' + (m[3] || '0')).slice(-4);
  const props = PropertiesService.getScriptProperties(), key = props.getProperty('SHOP_KEY') || props.getProperty('BLD_KEY');
  if (!key) return { ok: false, error: '인증키 없음' };
  const res = UrlFetchApp.fetch(SHOP_API + '?serviceKey=' + encodeURIComponent(key) + '&key=' + pnu + '&numOfRows=1000&pageNo=1&type=json', { muteHttpExceptions: true });
  const txt = res.getContentText(); let j; try { j = JSON.parse(txt); } catch (e) { return { ok: false, error: (txt.match(/<returnAuthMsg>([^<]+)/) || txt.match(/errMsg"?\s*[:>]\s*"?([A-Z_]+)/) || [])[1] || ('HTTP ' + res.getResponseCode()) }; }
  const hd = j.header || (j.response && j.response.header) || {}, body = j.body || (j.response && j.response.body) || {};
  if (hd.resultCode && hd.resultCode !== '00') return /^0?3$/.test(hd.resultCode) ? { ok: true, ym: '', items: [] } : { ok: false, error: hd.resultCode + ' ' + (hd.resultMsg || '') };
  let it = body.items; if (it && it.item) it = it.item; it = !it ? [] : (Array.isArray(it) ? it : [it]);
  const fk = function (f) { f = String(f || ''); const n = parseInt(f.replace(/[^\d]/g, ''), 10); return !f ? 999 : /^(B|지|지하)/i.test(f) ? -(n || 1) : (n || 999); };
  const items = it.map(function (x) {
    const nm = CONFIG.SHOP_NAMES ? (String(x.bizesNm || '') + (x.brchNm ? ' ' + x.brchNm : '')).trim() : '';
    return [String(x.flrNo || '').trim(), nm, String(x.indsSclsNm || x.indsMclsNm || '').trim(), String(x.indsLclsNm || '').trim()];
  }).sort(function (a, b) { return fk(a[0]) - fk(b[0]); });
  return { ok: true, ym: String(body.stdrYm || j.stdrYm || ''), items: items };
}

/* ---------- 공실매물관 매물의 건축물대장 ----------
 * 홈페이지에서 공클 매물 상세를 열 때 ?bld=매물번호 로 요청 → 그 매물의 구·동·지번으로 건축물대장을 찾아 돌려줌
 *  · 다움 매물과 같은 건물이면 이미 받아 둔 정보를 그대로 사용
 *  · 처음 보는 건물은 건축HUB에서 조회해 「건축물대장(공클)」 탭에 보관 (30일마다 새로 확인). 이 탭은 홈페이지에 공개되지 않습니다.
 *  · (선택) setupGsAutoBuilding 을 한 번 실행하면 1시간마다 공클 매물 건물 정보를 미리 받아 둡니다 → 상세 화면이 더 빨리 열림
 */
const GS_BLD_SHEET = '건축물대장(공클)';
// 홈페이지 상세(건축물대장) 캐시 버전 — 「대장 다시 불러오기」를 하면 올려서 예전 보관본을 모두 무효로
function bldVer_() { const c = CacheService.getScriptCache(); let v = c.get('bldVer'); if (!v) { v = PropertiesService.getScriptProperties().getProperty('BLD_VER') || '0'; c.put('bldVer', v, 21600); } return v; }
// 매니저 「대장 다시 불러오기」: 기다리지 않고 바로 건축HUB에 다시 조회 (실패하면 최대 3번) → 공클 건물 탭·다움 건물 저장소에 저장 → 홈페이지 캐시 비움
function bldRefresh_(ss, gu, dong, jb, key) {
  const k = gu + ' ' + dong + ' ' + jb, props = PropertiesService.getScriptProperties();
  let r = null;
  for (let i = 0; i < 3; i++) {
    if (i) Utilities.sleep(1500);
    try { r = bldFetch_(gu, dong, jb, key); } catch (e) { r = { error: String(e) }; }
    if (r && !r.error && (r.none || (r.reg && r.reg.flTried))) break;   // 층별 조회까지 성공하면 끝
  }
  if (!r || r.error) return { error: (r && r.error) || '조회 실패' };
  const keep = r.none ? { none: true, at: Date.now(), v2: 1 } : r, today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  const sh = gsBldSheet_(ss), lock = LockService.getScriptLock();
  if (lock.tryLock(10000)) {
    try {
      let row = 0;
      if (sh.getLastRow() > 1) { const f = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(k).matchEntireCell(true).findNext(); if (f) row = f.getRow(); }
      if (row) sh.getRange(row, 1, 1, 3).setValues([[k, JSON.stringify(keep), today]]); else sh.appendRow([k, JSON.stringify(keep), today]);
    } finally { lock.releaseLock(); }
  }
  try { props.setProperty('bld2:' + k, JSON.stringify(keep)); } catch (e) { }
  const v = String((+props.getProperty('BLD_VER') || 0) + 1); props.setProperty('BLD_VER', v);
  try { CacheService.getScriptCache().put('bldVer', v, 21600); } catch (e) { }
  cacheClear_();
  return { ok: true, none: !!r.none, fl: !!(r.reg && r.reg.fl && r.reg.fl.length) };
}
function gsBldSheet_(ss) {
  let sh = ss.getSheetByName(GS_BLD_SHEET);
  if (!sh) {
    sh = ss.insertSheet(GS_BLD_SHEET, ss.getNumSheets());
    sh.getRange(1, 1, 1, 3).setValues([['건물(구 동 지번)', '건축물대장(자동)', '받은 날']]).setFontWeight('bold').setBackground('#6F8E96').setFontColor('#FFFFFF');
    sh.setFrozenRows(1); sh.setColumnWidth(1, 200); sh.setColumnWidth(2, 400);
    try { sh.hideSheet(); } catch (e) { }
  }
  return sh;
}
// 구·동·지번 → 건축물대장 요약 (없으면 null). allowFetch=false 면 저장된 것만 확인
function gsBldGet_(ss, gu, dong, jibun, allowFetch) {
  const k = gu + ' ' + dong + ' ' + jibun, props = PropertiesService.getScriptProperties();
  const fresh = function (o) { if (o && o.none && !o.v2 && /[,，、\/]/.test(jibun)) return false; const noFl = o && !o.none && !(o.reg && o.reg.fl && o.reg.fl.length), failed = noFl && o.reg && o.reg.flTried === false;   // 층별 조회가 실패했던 건물은 1시간 뒤 다시 조회
    return o && (Date.now() - (o.at || 0)) < (failed ? 1 / 24 : noFl ? 1 : BLD_REFRESH_DAYS) * 864e5; };
  // ① 다움 매물 건물 저장소
  try { const d = props.getProperty('bld2:' + k); if (d) { const o = JSON.parse(d); if (fresh(o)) return { hit: true, v: o.none ? null : o }; } } catch (e) { }
  // ② 공클 건물 탭
  const sh = gsBldSheet_(ss); let row = 0, old = null;
  if (sh.getLastRow() > 1) {
    const f = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(k).matchEntireCell(true).findNext();
    if (f) { row = f.getRow(); try { old = JSON.parse(sh.getRange(row, 2).getValue()); } catch (e) { old = null; } }
  }
  if (fresh(old)) return { hit: true, v: old.none ? null : old };
  const key = props.getProperty('BLD_KEY');
  if (!allowFetch || !key) return { hit: false, v: old && !old.none ? old : null };
  // ③ 건축HUB 조회 → 탭에 보관
  let r; try { r = bldFetch_(gu, dong, jibun, key); } catch (e) { r = { error: String(e) }; }
  if (!r || r.error) return { hit: false, v: old && !old.none ? old : null, error: r && r.error };
  const keep = r.none ? { none: true, at: Date.now(), v2: 1 } : r, today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  const lock = LockService.getScriptLock();
  if (lock.tryLock(10000)) {
    try {
      if (!row && sh.getLastRow() > 1) { const f2 = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(k).matchEntireCell(true).findNext(); if (f2) row = f2.getRow(); }
      if (row) sh.getRange(row, 1, 1, 3).setValues([[k, JSON.stringify(keep), today]]);
      else sh.appendRow([k, JSON.stringify(keep), today]);
    } finally { lock.releaseLock(); }
  }
  return { hit: true, v: r.none ? null : r };
}
// 공클 매물번호(G……) → 공개해도 되는 건축물대장 정보만
function gsBld_(id) {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = ss.getSheetByName(CONFIG.GS_SHEET);
  if (!sh || sh.getLastRow() < 2) return { ok: false, error: '매물 없음' };
  const V = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getDisplayValues();   // 공실번호·노출·상태·구·동·지번
  let hit = null;
  for (let i = 0; i < V.length; i++) {
    if (!V[i][0]) continue;
    if ('G' + shortHash_('gs|' + String(V[i][0]).trim()).slice(0, 6).toUpperCase() === id) { hit = V[i]; break; }
  }
  if (!hit || !/^(TRUE|O|Y|1|예)$/i.test(String(hit[1]).trim())) return { ok: false, error: '매물 없음' };
  const gu = String(hit[3] || CONFIG.DEFAULT_GU).trim(), dong = String(hit[4]).replace(/\s+/g, ''), jb = String(hit[5]).replace(/\s+/g, '');
  if (!dong || !jb) return { ok: false, none: true };
  const g = gsBldGet_(ss, gu, dong, jb, true), b = g.v;
  if (!b) return g.hit ? { ok: false, none: true } : { ok: false, error: g.error ? '건축물대장 조회 실패' : '건축물대장 연결 전' };
  return { ok: true, b: { floors: b.floors || '', approval: b.approval || '', usage: b.usage || '', structure: b.structure || '', elev: b.elev || 0, park: b.park || 0, totArea: b.totArea || 0, reg: b.reg || null } };
}
// (선택) 1시간마다 공클 매물 건물 정보를 미리 받아 둠 — 한 번에 최대 4분
function gsAutoBuilding() {
  if (!PropertiesService.getScriptProperties().getProperty('BLD_KEY')) return;
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = ss.getSheetByName(CONFIG.GS_SHEET); if (!sh || sh.getLastRow() < 2) return;
  const V = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getDisplayValues(), t0 = Date.now(), seen = {};
  const bs = gsBldSheet_(ss), have = {};
  if (bs.getLastRow() > 1) bs.getRange(2, 1, bs.getLastRow() - 1, 3).getDisplayValues().forEach(function (r) { have[r[0]] = r[2]; });
  let n = 0;
  for (let i = 0; i < V.length; i++) {
    if (Date.now() - t0 > 240000) break;
    if (!/^(TRUE|O|Y|1|예)$/i.test(String(V[i][1]).trim()) || !/^(진행|)$/.test(String(V[i][2]).trim())) continue;
    const gu = String(V[i][3] || CONFIG.DEFAULT_GU).trim(), dong = String(V[i][4]).replace(/\s+/g, ''), jb = String(V[i][5]).replace(/\s+/g, '');
    if (!dong || !jb || !BJD[gu] || !BJD[gu][1][dong]) continue;
    const k = gu + ' ' + dong + ' ' + jb; if (seen[k] || have[k]) continue; seen[k] = 1;
    gsBldGet_(ss, gu, dong, jb, true); n++;
  }
  if (n) Logger.log('공클 매물 건물 %s곳 건축물대장 저장', n);
}
function setupGsAutoBuilding() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'gsAutoBuilding') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('gsAutoBuilding').timeBased().everyHours(1).create();
  Logger.log('✅ 1시간마다 공클 매물의 건축물대장을 미리 받아 둡니다. 지금 한 번 바로 실행합니다…');
  gsAutoBuilding();
}

// 이번에 보낸 지역(구·동) 정리: 그 지역에서 이번에 없던 공실매물은 상태를 '내려감'으로 (다시 받으면 '진행'으로 돌아옴)
function gsSync_(body) {
  const tok = PropertiesService.getScriptProperties().getProperty('INGEST_TOKEN');
  if (!tok || body.token !== tok) return { ok: false, error: '토큰이 맞지 않습니다' };
  const areas = {}, ids = {};
  (body.dongs || []).forEach(function (a) { areas[String(a).replace(/\s+/g, '')] = 1; });
  (body.ids || []).forEach(function (i) { ids[String(i).trim()] = 1; });
  if (!Object.keys(areas).length) return { ok: true, down: 0 };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = gsSheet_(ss), N = GS_HEAD.length;
    if (sh.getLastRow() < 2) return { ok: true, down: 0 };
    const v = sh.getRange(2, 1, sh.getLastRow() - 1, N).getDisplayValues();
    const iS = GS_HEAD.indexOf('상태'), iG = GS_HEAD.indexOf('구'), iD = GS_HEAD.indexOf('동');
    let down = 0;
    v.forEach(function (r) {
      const area = (String(r[iG]) + '|' + String(r[iD])).replace(/\s+/g, '');
      if (areas[area] && !ids[String(r[0]).trim()] && /^(진행|계약|)$/.test(String(r[iS]).trim())) { r[iS] = '내려감'; down++; }
    });
    if (down) sh.getRange(2, 1, v.length, N).setValues(v);
    gsStatusSync_(ss);
    cacheClear_();
    return { ok: true, down: down };
  } finally { lock.releaseLock(); }
}
// 다움 매물장에서 같은 동·지번·층이 '계약'이면 공클(미확인) 탭도 '계약'으로, 계약이 풀리면 다시 '진행'으로
function gsStatusSync_(ss) {
  const sh = ss.getSheetByName(CONFIG.GS_SHEET); if (!sh || sh.getLastRow() < 2) return 0;
  const ds = ss.getSheetByName(CONFIG.SHEET_NAME) || ss.getSheets().filter(function (x) { return x.getName().trim() === CONFIG.SHEET_NAME; })[0];
  if (!ds) return 0;
  const dv = ds.getDataRange().getDisplayValues(), h = dv[0].map(function (x) { return String(x).trim(); });
  const S = h.indexOf('상태'), D = h.indexOf('동'), J = h.indexOf('지번'), F = h.indexOf('층'), RF = h.indexOf('대장층'), ct = {};
  for (let r = 1; r < dv.length; r++) {
    if (String(dv[r][S]).trim() !== '계약') continue;
    const d0 = String(dv[r][D] || '').replace(/\s+/g, ''), j0 = String(dv[r][J] || '').replace(/\s+/g, '');
    if (d0 && j0) floorSet_(dv[r][F]).concat(RF >= 0 && String(dv[r][RF] || '').trim() ? floorSet_(dv[r][RF]) : []).forEach(function (f) { ct[d0 + '|' + j0 + '|' + f] = 1; });   // 대장층(경사지)도 같은 층으로
  }
  const N = Math.min(GS_HEAD.length, sh.getMaxColumns()), v = sh.getRange(2, 1, sh.getLastRow() - 1, N).getDisplayValues();
  const iS = GS_HEAD.indexOf('상태'), iD = GS_HEAD.indexOf('동'), iJ = GS_HEAD.indexOf('지번'), iF = GS_HEAD.indexOf('층');
  let n = 0;
  v.forEach(function (r) {
    const st = String(r[iS]).trim(), key = String(r[iD]).replace(/\s+/g, '') + '|' + String(r[iJ]).replace(/\s+/g, '');
    const fs = floorSet_(r[iF]), hit = ct[key + '|*'] || (fs.length > 0 && fs.indexOf('*') < 0 && fs.every(function (f) { return ct[key + '|' + f]; }));
    if (hit && /^(진행|)$/.test(st)) { r[iS] = '계약'; n++; }
    else if (!hit && st === '계약') { r[iS] = '진행'; n++; }
  });
  if (n) { sh.getRange(2, 1, v.length, N).setValues(v); CacheService.getScriptCache().remove('gs_n'); }
  return n;
}


/* ---------- 공클(매매): 매물 추출기(공실클럽 매매정보) → 이 스크립트(doPost) → 「공클(매매)」 탭 ----------
 * 토큰은 공클(미확인)과 같은 INGEST_TOKEN 을 씁니다 (추출기 「다움 연결 설정」 그대로).
 * [노출]은 처음에 FALSE 로 들어옵니다. 매도인·전속 중개사에게 광고 동의를 받은 매물만 TRUE 로 바꿔 주세요.
 * [우리매물]: 「[매매]상가/사무실」 탭에 같은 동·번지가 있으면 O.
 */
const GSS_HEAD = ['공클번호', '노출', '상태', '우리매물', '구', '동', '지번', '건물명', '매매가(만)', '대지㎡', '대지평', '연면적㎡', '연면적평',
  '대지평당(만)', '연면적평당(만)', '규모', '준공', '용도지역', '건폐율', '용적률', '보증금(만)', '월세(만)', '수익률(%)', '주차', '엘베',
  '특징', '광고금지', '등록일', '확인일', '이전가격(만)', '처음 받은 날', '마지막 받은 날', '상세'];
// 시트 1행의 칸 이름 → 위치 (사용자가 칸 순서를 바꿔도 이름으로 찾음, 없는 칸은 맨 뒤에 추가)
function gssCols_(sh) {
  const n = Math.max(sh.getLastColumn(), 1), h = sh.getRange(1, 1, 1, n).getDisplayValues()[0].map(function (x) { return String(x).trim(); });
  const miss = GSS_HEAD.filter(function (k) { return h.indexOf(k) < 0; });
  if (miss.length) {
    if (sh.getMaxColumns() < h.length + miss.length) sh.insertColumnsAfter(sh.getMaxColumns(), h.length + miss.length - sh.getMaxColumns());
    sh.getRange(1, h.length + 1, 1, miss.length).setValues([miss]).setFontWeight('bold').setBackground('#294652').setFontColor('#FFFFFF');
    miss.forEach(function (k) { h.push(k); });
  }
  const at = {}; h.forEach(function (k, i) { if (k && !(k in at)) at[k] = i; });
  return { at: at, n: h.length };
}
function gssSheet_(ss) {
  let sh = ss.getSheetByName(CONFIG.GSS_SHEET);
  if (!sh) {
    sh = ss.insertSheet(CONFIG.GSS_SHEET, ss.getNumSheets());
    sh.getRange(1, 1, sh.getMaxRows(), GSS_HEAD.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, GSS_HEAD.length).setValues([GSS_HEAD]).setFontWeight('bold').setBackground('#294652').setFontColor('#FFFFFF');
    sh.setFrozenRows(1);
  }
  return sh;
}
// 우리 매매 매물 탭 (이름이 바뀌어도 찾음) + 구·동 읽기 (「구시」「동」 칸, 없으면 예전 「소재지」 칸을 나눔)
function ourSaleSheet_(ss) { return ss.getSheetByName(CONFIG.OUR_SALE_SHEET) || ss.getSheetByName('[매매]상가/사무실'); }
function ourLoc_(h, r) {
  const iG = h.indexOf('구시'), iD = h.indexOf('동');
  if (iG >= 0 && iD >= 0) return { gu: String(r[iG]).trim(), dong: String(r[iD]).trim() };
  const iL = h.indexOf('소재지'); if (iL < 0) return { gu: '', dong: '' };
  const loc = String(r[iL]).trim().split(/\s+/); return { gu: loc[0] || '', dong: loc[loc.length - 1] || '' };
}
// 번지 칸에 여러 필지 ("532-11, 532-12" · 쉼표/공백/슬래시 구분) → ['532-11','532-12'] (첫 번째가 대표 지번)
function jbList_(v) {
  return String(v || '').split(/[,，\/·\s]+/).map(function (x) { return x.replace(/번지$/, '').trim(); }).filter(function (x) { return /^(산)?\d+(-\d+)?$/.test(x); }).slice(0, 5);
}
// 우리 매매 매물의 동·번지 모음 ("신사동|600-4")
function ourSaleKeys_(ss) {
  const sh = ourSaleSheet_(ss), keys = {};
  if (!sh || sh.getLastRow() < 2) return keys;
  const v = sh.getDataRange().getDisplayValues(), h = v[0].map(function (x) { return String(x).trim(); });
  const iB = h.indexOf('번지'); if (iB < 0) return keys;
  v.slice(1).forEach(function (r) { const dong = ourLoc_(h, r).dong; if (dong) jbList_(r[iB]).forEach(function (b) { keys[dong + '|' + b] = 1; }); });
  return keys;
}
function gssIngest_(body) {
  try {
    const tok = PropertiesService.getScriptProperties().getProperty('INGEST_TOKEN');
    if (!tok || body.token !== tok) return { ok: false, error: '토큰이 맞지 않습니다 (setupIngest 로그의 토큰을 확인하세요)' };
    const list = (body.items || []).filter(function (x) { return x && x.id; });
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    let added = 0, updated = 0;
    try {
      const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = gssSheet_(ss), C = gssCols_(sh), N = C.n, ours = ourSaleKeys_(ss);
      const last = sh.getLastRow(), raw = last > 1 ? sh.getRange(2, 1, last - 1, N).getDisplayValues() : [];
      const toStd = function (r) { return GSS_HEAD.map(function (k) { return r[C.at[k]]; }); };       // 시트 줄 → 기본 순서
      const toSheet = function (r, base) { const o = base ? base.slice() : new Array(N).fill(''); GSS_HEAD.forEach(function (k, j) { o[C.at[k]] = r[j]; }); return o; };
      const cur = raw.map(toStd);
      const pos = {}; cur.forEach(function (r, i) { if (r[0]) pos[String(r[0]).trim()] = i; });
      const today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
      const v = function (x) { return x === null || x === undefined ? '' : String(x); };
      const H = function (k) { return GSS_HEAD.indexOf(k); };
      list.forEach(function (x) {
        const id = String(x.id).trim(), i = pos[id], old = i >= 0 ? cur[i] : null;
        const bj = String(x.bunji || '').replace(/\s+/g, '').replace(/외.*$/, '');
        const row = [id, old ? old[1] : 'TRUE', old && /종료|계약/.test(old[2]) ? old[2] : '진행', ours[String(x.dong || '') + '|' + bj] ? 'O' : '',
          v(x.gu), v(x.dong), v(x.bunji), v(x.bname), v(x.price), v(x.landM2), v(x.landPy), v(x.bldM2), v(x.bldPy),
          v(x.pLand), v(x.pBld), v(x.scale), v(x.builtYear), v(x.zone), v(x.bcr), v(x.far), v(x.dep), v(x.rent), v(x.yieldPct),
          v(x.park), v(x.elev), v(x.feature).slice(0, 1000), x.noAd ? 'O' : '', v(x.regAt).slice(0, 10), v(x.checkAt).slice(0, 10),
          x.prevPrice ? v(x.prevPrice) : (old ? old[H('이전가격(만)')] : ''), old ? old[H('처음 받은 날')] : today, x.seen ? String(x.seen).slice(0, 10) : today, x.detail ? v(x.detail).slice(0, 3000) : (old ? old[H('상세')] : '')];
        if (old && old[H('매매가(만)')] && old[H('매매가(만)')] !== row[H('매매가(만)')]) row[H('이전가격(만)')] = old[H('매매가(만)')];
        if (old) { cur[i] = row; updated++; } else { pos[id] = cur.length; cur.push(row); added++; }
      });
      const out = cur.map(function (r, i) { return toSheet(r, raw[i]); });   // 시트에만 있는 다른 칸(직접 추가한 메모 등)은 그대로 둠
      if (out.length) { const rg = sh.getRange(2, 1, out.length, N); rg.setNumberFormat('@'); rg.setValues(out); }
    } finally { lock.releaseLock(); }
    return { ok: true, added: added, updated: updated };
  } catch (err) { return { ok: false, error: String(err && err.message || err) }; }
}
/** 한 번만 실행: 「공클(매매)」에 이미 들어와 있는 매물의 [노출]을 모두 켬 (종료·계약·내려감 상태는 건드리지 않음) */
function gssExposeAll() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = gssSheet_(ss), C = gssCols_(sh), N = C.n;
  if (sh.getLastRow() < 2) return;
  const rg = sh.getRange(2, C.at['노출'] + 1, sh.getLastRow() - 1, 1), st = sh.getRange(2, C.at['상태'] + 1, sh.getLastRow() - 1, 1).getDisplayValues();
  const v = rg.getDisplayValues(); let n = 0;
  v.forEach(function (r, i) { if (/^(진행|)$/.test(String(st[i][0]).trim()) && !/^(true|o|y|1|노출)$/i.test(String(r[0]).trim())) { r[0] = 'TRUE'; n++; } });
  rg.setValues(v); cacheClear_();
  Logger.log('노출을 켠 매물: ' + n + '건');
}
// 이번에 보낸 구(예: 강남구·서초구)에서 이번 목록에 없던 매물 → 상태 '내려감'
function gssSync_(body) {
  const tok = PropertiesService.getScriptProperties().getProperty('INGEST_TOKEN');
  if (!tok || body.token !== tok) return { ok: false, error: '토큰이 맞지 않습니다' };
  const gus = {}, ids = {};
  (body.gus || []).forEach(function (g) { gus[String(g).trim()] = 1; });
  (body.ids || []).forEach(function (i) { ids[String(i).trim()] = 1; });
  if (!Object.keys(gus).length) return { ok: true, down: 0 };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = gssSheet_(ss), C = gssCols_(sh), N = C.n;
    if (sh.getLastRow() < 2) return { ok: true, down: 0 };
    const v = sh.getRange(2, 1, sh.getLastRow() - 1, N).getDisplayValues(), iS = C.at['상태'], iG = C.at['구'], iI = C.at['공클번호'];
    let down = 0, back = 0;
    v.forEach(function (r) {
      const id = String(r[iI]).trim(), st = String(r[iS]).trim();
      if (!gus[String(r[iG]).trim()]) return;
      if (!ids[id] && /^(진행|)$/.test(st)) { r[iS] = '내려감'; down++; }
      else if (ids[id] && st === '내려감') { r[iS] = '진행'; back++; }
    });
    if (down || back) sh.getRange(2, 1, v.length, N).setValues(v);
    return { ok: true, down: down, back: back };
  } finally { lock.releaseLock(); }
}


/* ---------- 홈페이지 「빌딩 매매」 ----------
 * 목록(?sale=1): 「[매매]상가/사무실」 중 [노출] TRUE · 매물종류 빌딩/건물 · 강남구/서초구  +  「공클(매매)」 중 [노출] TRUE · 상태 진행 (공클 광고금지 표시가 있어도 노출을 켜면 홈페이지에 나옴)
 * 상세(?sbld=ID): 건축물대장(공클 매물과 같은 저장소 사용) + 토지특성 + 그 동 최근 1년 실거래 대지 평당가 중간값
 * 지번·건물명·연락처·중개사메모·특징 문구는 홈페이지로 내보내지 않습니다 (지도 좌표는 정확히 보냄).
 */
const SALE_STATIONS = [['압구정역', 37.5270, 127.0285], ['신사역', 37.5163, 127.0203], ['압구정로데오역', 37.5274, 127.0405], ['청담역', 37.5190, 127.0535],
  ['강남구청역', 37.5172, 127.0412], ['학동역', 37.5143, 127.0317], ['논현역', 37.5110, 127.0216], ['신논현역', 37.5046, 127.0250],
  ['강남역', 37.4979, 127.0276], ['역삼역', 37.5006, 127.0365], ['선릉역', 37.5045, 127.0490], ['삼성역', 37.5088, 127.0631],
  ['언주역', 37.5072, 127.0340], ['선정릉역', 37.5103, 127.0437], ['삼성중앙역', 37.5130, 127.0530], ['봉은사역', 37.5143, 127.0602],
  ['잠원역', 37.5129, 127.0112], ['고속터미널역', 37.5049, 127.0049], ['반포역', 37.5081, 127.0116], ['교대역', 37.4934, 127.0142],
  ['서초역', 37.4918, 127.0076], ['양재역', 37.4842, 127.0346], ['매봉역', 37.4869, 127.0467], ['도곡역', 37.4909, 127.0554], ['한티역', 37.4962, 127.0529],
  // 아래는 추가 역 (좌표 약식 — 확인 필요)
  ['남부터미널역', 37.4850, 127.0163], ['방배역', 37.4815, 126.9976], ['내방역', 37.4877, 126.9935], ['사평역', 37.5045, 127.0016], ['신반포역', 37.5034, 126.9958],
  ['구반포역', 37.5015, 126.9875], ['대치역', 37.4945, 127.0636], ['학여울역', 37.4967, 127.0717], ['대청역', 37.4935, 127.0796], ['일원역', 37.4837, 127.0843],
  ['수서역', 37.4873, 127.1018], ['개포동역', 37.4892, 127.0663], ['구룡역', 37.4868, 127.0590], ['양재시민의숲역', 37.4704, 127.0384], ['종합운동장역', 37.5110, 127.0736]];
// 토지특성정보(국토교통부 AL_D194, 2026.5.20 파일 · 개별공시지가 2026.1.1) — 현재 매매 매물 필지만. [지목, 면적㎡, 용도지역1, 용도지역2, 이용상황, 지형높이, 지형형상, 도로접면, 공시지가(원/㎡), 기준일, 위도, 경도]
const SALE_LAND = {"강남구|논현동|66-8":["대",216.3,"제3종일반주거지역","","주거기타","평지","세로장방","세로한면(불)",9328000,"2026.01.1",37.51879,127.029233],"강남구|신사동|522-1":["대",861.5,"제2종일반주거지역","","상업용","평지","세로장방","소로한면",17120000,"2026.01.1",37.52049,127.02013],"강남구|역삼동|694-30":["대",114.4,"제3종일반주거지역","","상업용","평지","세로장방","광대로한면",18650000,"2026.01.1",37.507385,127.046098],"강남구|역삼동|603-3":["대",400.6,"제3종일반주거지역","","상업용","평지","사다리형","소로각지",13300000,"2026.01.1",37.50531,127.029578],"강남구|역삼동|741-6":["대",217.8,"제2종일반주거지역","","단독","평지","자루형","세로한면(가)",8018000,"2026.01.1",37.497388,127.034169],"강남구|논현동|191-6":["대",781.6,"제3종일반주거지역","","업무용","평지","부정형","세로한면(가)",10150000,"2026.01.1",37.508845,127.032512],"서초구|서초동|1640-17":["대",222.6,"제2종일반주거지역","","상업기타","평지","자루형","소로한면",10590000,"2026.01.1",37.494132,127.019392],"강남구|청담동|26-36":["대",274.3,"제1종일반주거지역","","단독","평지","세로장방","세로한면(가)",10800000,"2026.01.1",37.519392,127.043849],"강남구|논현동|16-25":["대",254.6,"제3종일반주거지역","","단독","평지","가로장방","세로한면(가)",10800000,"2026.01.1",37.515398,127.021697],"강남구|역삼동|621-19":["대",292.3,"제1종전용주거지역","","주거기타","평지","정방형","세로한면(가)",8866000,"2026.01.1",37.501584,127.028064],"서초구|방배동|866-27":["대",196.2,"제3종일반주거지역","","단독","평지","자루형","세로한면(가)",6074000,"2026.01.1",37.486188,126.984973],"강남구|역삼동|624-17":["대",484.7,"제1종전용주거지역","","주거기타","평지","사다리형","세로한면(가)",8434000,"2026.01.1",37.503892,127.031022],"강남구|신사동|562-8":["대",104.7,"제2종일반주거지역","","단독","평지","자루형","세로한면(가)",8697000,"2026.01.1",37.520566,127.027125],"서초구|양재동|103-9":["대",552.8,"제2종일반주거지역","","주거기타","평지","사다리형","중로각지",10120000,"2026.01.1",37.474555,127.032742],"강남구|역삼동|691-4":["대",330.5,"제1종일반주거지역","","주거기타","평지","세로장방","세로한면(가)",8717000,"2026.01.1",37.506238,127.042791],"강남구|논현동|177":["대",116.3,"제2종일반주거지역","","주거기타","평지","가로장방","세로각지(가)",10070000,"2026.01.1",37.508755,127.03],"서초구|잠원동|30-4":["대",203.3,"제2종일반주거지역","","상업용","평지","세로장방","소로각지",14950000,"2026.01.1",37.512944,127.017823],"강남구|논현동|154-5":["대",182.7,"제1종일반주거지역","","주거기타","평지","세로장방","세로한면(가)",8416000,"2026.01.1",37.510888,127.030514],"강남구|삼성동|45-5":["대",590.7,"제3종일반주거지역","","상업기타","평지","세로장방","소로한면",15970000,"2026.01.1",37.512626,127.049629],"강남구|논현동|242-1":["대",249.2,"제2종일반주거지역","","주상기타","평지","가로장방","세로한면(가)",12470000,"2026.01.1",37.515797,127.040212],"강남구|신사동|518-19":["대",211.5,"제2종일반주거지역","","다세대","평지","자루형","세로한면(가)",8966000,"2026.01.1",37.519492,127.021678],"서초구|서초동|1435-1":["대",162.0,"제2종일반주거지역","","상업용","평지","사다리형","소로각지",9839000,"2026.01.1",37.484819,127.023839],"강남구|삼성동|153-30":["대",141.1,"제2종일반주거지역","","상업용","평지","세로장방","광대로한면",35460000,"2026.01.1",37.511175,127.057258],"강남구|도곡동|193-18":["대",335.0,"제2종일반주거지역","","상업기타","평지","사다리형","소로한면",12640000,"2026.01.1",37.487256,127.045157],"서초구|반포동|741-8":["대",260.3,"제2종일반주거지역","","상업용","평지","사다리형","중로한면",15700000,"2026.01.1",37.504377,127.020832],"강남구|청담동|12-22":["대",188.0,"제2종일반주거지역","","단독","평지","사다리형","세로한면(불)",9866000,"2026.01.1",37.522771,127.046365],"강남구|개포동|1167-7":["대",264.6,"제2종일반주거지역","","주거기타","평지","세로장방","세로한면(가)",6309000,"2026.01.1",37.473358,127.052766],"서초구|방배동|781-22":["대",192.7,"제2종일반주거지역","","단독","평지","자루형","세로한면(가)",7453000,"2026.01.1",37.493097,126.984126],"서초구|서초동|1515-21":["대",165.4,"제2종일반주거지역","","주거기타","평지","세로장방","세로한면(가)",8948000,"2026.01.1",37.486406,127.004931],"강남구|삼성동|153-31":["대",225.4,"제2종일반주거지역","","상업용","평지","자루형","세로한면(가)",14370000,"2026.01.1",37.511101,127.057082],"강남구|도곡동|948-23":["대",284.4,"제2종일반주거지역","","주거기타","평지","사다리형","세로한면(가)",7905000,"2026.01.1",37.487931,127.03389],"강남구|역삼동|725-12":["대",522.2,"제1종일반주거지역","","주상기타","평지","세로장방","세로각지(가)",11090000,"2026.01.1",37.499356,127.039424],"서초구|잠원동|35-28":["대",134.3,"제2종일반주거지역","","상업용","평지","사다리형","소로한면",12540000,"2026.01.1",37.512213,127.018735],"강남구|신사동|549-4":["대",138.9,"제3종일반주거지역","","상업용","평지","세로장방","광대로한면",35790000,"2026.01.1",37.524619,127.023818],"서초구|방배동|454-19":["대",220.5,"제2종일반주거지역","","주상기타","평지","세로장방","세로한면(가)",11130000,"2026.01.1",37.479446,126.98369],"강남구|대치동|916-27":["대",348.8,"제2종일반주거지역","","다세대","평지","세로장방","세로각지(가)",9229000,"2026.01.1",37.501136,127.056536],"서초구|잠원동|43-1":["대",253.0,"제2종일반주거지역","","주상용","평지","사다리형","세로각지(가)",8951000,"2026.01.1",37.511704,127.017472],"강남구|논현동|131-24":["대",176.0,"제3종일반주거지역","","단독","평지","자루형","세로한면(가)",8034000,"2026.01.1",37.511909,127.030305],"서초구|방배동|781-32":["대",170.3,"제2종일반주거지역","","주상용","평지","세로장방","세로각지(가)",10090000,"2026.01.1",37.492791,126.98433],"서초구|양재동|9-54":["대",236.1,"제2종일반주거지역","","주거기타","평지","세로장방","세로한면(가)",9212000,"2026.01.1",37.482809,127.039978],"강남구|역삼동|752-36":["대",269.6,"제2종일반주거지역","","주거기타","평지","가로장방","세로한면(가)",8915000,"2026.01.1",37.494817,127.033924],"강남구|청담동|126-4":["대",336.6,"제2종일반주거지역","","주상기타","평지","사다리형","세로각지(가)",16940000,"2026.01.1",37.525823,127.051274],"강남구|신사동|561-30":["대",665.1,"일반상업지역","제3종일반주거지역","상업용","평지","부정형","광대세각",37140000,"2026.01.1",37.51915,127.02576],"강남구|역삼동|689-12":["대",896.4,"일반상업지역","제3종일반주거지역","상업용","평지","사다리형","광대세각",34580000,"2026.01.1",37.505306,127.041968],"강남구|논현동|21-3":["대",429.3,"제3종일반주거지역","","주거기타","평지","세로장방","세로각지(가)",13830000,"2026.01.1",37.514596,127.021103],"서초구|양재동|17-43":["대",165.3,"제2종일반주거지역","","주상용","평지","세로장방","소로한면",10020000,"2026.01.1",37.482145,127.039327],"강남구|역삼동|672-17":["대",245.3,"제1종일반주거지역","","주상기타","평지","가로장방","세로각지(가)",12560000,"2026.01.1",37.503955,127.039182],"강남구|역삼동|697-19":["대",225.4,"제2종일반주거지역","","주거기타","평지","가로장방","세로각지(가)",10260000,"2026.01.1",37.505898,127.045482],"강남구|삼성동|34-4":["대",241.7,"제2종일반주거지역","","단독","평지","자루형","세로한면(가)",9477000,"2026.01.1",37.513242,127.043203],"강남구|역삼동|788-23":["대",434.2,"제3종일반주거지역","","상업기타","평지","사다리형","중로한면",12460000,"2026.01.1",37.493532,127.041642],"강남구|역삼동|689-20":["대",377.0,"제3종일반주거지역","","주거기타","평지","세로장방","세로한면(가)",9746000,"2026.01.1",37.505735,127.042062],"강남구|삼성동|39-22":["대",297.5,"제2종일반주거지역","","주상용","평지","정방형","세로한면(가)",12830000,"2026.01.1",37.512763,127.044905],"강남구|율현동|536":["대",714.6,"제2종일반주거지역","","상업용","평지","사다리형","중로각지",12060000,"2026.01.1",37.474184,127.115345],"강남구|역삼동|770-1":["대",208.5,"제2종일반주거지역","","상업용","평지","사다리형","중로한면",16080000,"2026.01.1",37.496426,127.040794],"강남구|신사동|512-5":["대",321.1,"제2종일반주거지역","","주상기타","평지","세로장방","세로한면(가)",13180000,"2026.01.1",37.517708,127.0207],"강남구|신사동|569-18":["대",185.8,"제2종일반주거지역","","상업용","평지","세로장방","세로각지(가)",15310000,"2026.01.1",37.523625,127.026854],"강남구|역삼동|781-3":["대",305.2,"제2종일반주거지역","","주거기타","평지","가로장방","세로한면(가)",8598000,"2026.01.1",37.494666,127.041169],"강남구|역삼동|733-31":["대",173.3,"제2종일반주거지역","","주상기타","평지","세로장방","소로한면",11180000,"2026.01.1",37.497275,127.040603],"강남구|논현동|16-3":["대",469.0,"제3종일반주거지역","","상업용","평지","세로장방","세로한면(가)",13050000,"2026.01.1",37.515688,127.02102],"강남구|논현동|205-5":["대",752.5,"일반상업지역","제3종일반주거지역","업무용","평지","세로장방","광대세각",35890000,"2026.01.1",37.506808,127.031154],"서초구|원지동|416-2":["대",391.0,"제1종일반주거지역","","상업용","평지","사다리형","세로한면(가)",5621000,"2026.01.1",37.442879,127.055988],"서초구|서초동|1695-19":["대",346.5,"제3종일반주거지역","","업무용","평지","정방형","중로한면",24950000,"2026.01.1",37.494787,127.014499],"서초구|서초동|1302-34":["대",201.3,"제3종일반주거지역","","주상용","평지","세로장방","세로한면(가)",11470000,"2026.01.1",37.502693,127.022595],"강남구|도곡동|412-8":["대",253.8,"제2종일반주거지역","","상업용","평지","정방형","세로각지(가)",11350000,"2026.01.1",37.485086,127.043346],"강남구|대치동|905-6":["대",251.7,"제2종일반주거지역","","주거기타","평지","정방형","세로한면(가)",8585000,"2026.01.1",37.502147,127.05426],"강남구|신사동|566-5":["대",227.3,"제2종일반주거지역","","주거기타","평지","자루형","세로한면(가)",8986000,"2026.01.1",37.522638,127.026169],"강남구|도곡동|950-6":["대",225.8,"제2종일반주거지역","","상업용","평지","세로장방","소로한면",12430000,"2026.01.1",37.486685,127.035651],"서초구|방배동|938-2":["대",161.9,"제2종일반주거지역","","상업용","평지","부정형","광대로한면",12980000,"2026.01.1",37.486884,126.991976],"서초구|서초동|1637-4":["대",332.0,"제2종일반주거지역","","상업용","평지","세로장방","소로한면",12130000,"2026.01.1",37.494475,127.020271],"강남구|역삼동|795-37":["대",261.8,"제2종일반주거지역","","주상기타","평지","가로장방","세로각지(가)",11910000,"2026.01.1",37.493239,127.038586],"강남구|신사동|560-15":["대",223.8,"제2종일반주거지역","","주상기타","평지","사다리형","세로한면(가)",12130000,"2026.01.1",37.519788,127.024828],"강남구|신사동|553-12":["대",158.6,"제2종일반주거지역","","주거기타","평지","정방형","세로한면(가)",12570000,"2026.01.1",37.522372,127.025585],"서초구|잠원동|10-4":["대",219.1,"제2종일반주거지역","","다세대","평지","부정형","세로한면(가)",7317000,"2026.01.1",37.516991,127.016906],"서초구|서초동|1359-19":["대",215.7,"제3종일반주거지역","","주거기타","평지","사다리형","세로한면(불)",7678000,"2026.01.1",37.486151,127.030787],"강남구|삼성동|92-12":["대",197.3,"제2종일반주거지역","","주거기타","평지","세로장방","세로한면(가)",13060000,"2026.01.1",37.516556,127.062318],"서초구|서초동|1556-6":["대",301.6,"제3종일반주거지역","","상업용","평지","사다리형","소로한면",14140000,"2026.01.1",37.491465,127.011254],"강남구|신사동|561-24":["대",251.2,"제3종일반주거지역","","주상용","평지","사다리형","세로한면(불)",12190000,"2026.01.1",37.519438,127.025761],"강남구|역삼동|789-4":["대",365.3,"제2종일반주거지역","","상업용","평지","세로장방","중로한면",17860000,"2026.01.1",37.494593,127.035781],"강남구|논현동|167-15":["대",229.5,"제2종일반주거지역","","주거기타","평지","세로장방","세로각지(가)",11710000,"2026.01.1",37.507899,127.025537],"강남구|논현동|32-19":["대",363.7,"제1종일반주거지역","","주거기타","평지","사다리형","세로한면(가)",9724000,"2026.01.1",37.51734,127.027101],"강남구|역삼동|826-3":["대",230.9,"일반상업지역","","상업용","평지","세로장방","소로한면",39590000,"2026.01.1",37.496427,127.029192],"강남구|역삼동|630-4":["대",232.9,"제1종전용주거지역","","단독","평지","가로장방","세로한면(가)",8699000,"2026.01.1",37.502957,127.032335],"강남구|역삼동|621-27":["대",280.1,"제1종전용주거지역","","단독","평지","정방형","세로각지(가)",9638000,"2026.01.1",37.501814,127.028827],"서초구|반포동|731-30":["대",228.1,"제2종일반주거지역","","주거기타","평지","사다리형","세로한면(가)",8682000,"2026.01.1",37.505189,127.019589],"서초구|서초동|1451-18":["대",171.5,"제3종일반주거지역","","주상기타","평지","정방형","세로한면(가)",8341000,"2026.01.1",37.483446,127.01277],"서초구|양재동|15-22":["대",218.0,"제3종일반주거지역","","주상기타","평지","사다리형","소로한면",10510000,"2026.01.1",37.481748,127.037932],"강남구|역삼동|790-8":["대",365.1,"제3종일반주거지역","","상업용","평지","가로장방","광대로한면",19980000,"2026.01.1",37.49545,127.039159],"강남구|논현동|107-3":["대",89.3,"제2종일반주거지역","","단독","평지","정방형","세로한면(가)",10280000,"2026.01.1",37.518414,127.036872],"강남구|역삼동|732-15":["대",262.4,"제2종일반주거지역","","상업용","평지","사다리형","소로각지",13110000,"2026.01.1",37.498416,127.042934],"강남구|역삼동|724-31":["대",212.4,"제2종일반주거지역","","주거기타","평지","가로장방","세로각지(가)",9907000,"2026.01.1",37.499626,127.042304],"강남구|신사동|594-22":["대",175.8,"제2종일반주거지역","","주상기타","평지","정방형","세로각지(가)",14530000,"2026.01.1",37.522132,127.030488],"강남구|역삼동|664-33":["대",197.3,"제2종일반주거지역","","주상기타","평지","가로장방","세로한면(가)",11460000,"2026.01.1",37.505544,127.040191],"서초구|잠원동|41-4":["대",571.7,"제3종일반주거지역","","상업용","평지","부정형","광대로한면",16950000,"2026.01.1",37.510551,127.01844],"서초구|서초동|1640-6":["대",181.2,"제2종일반주거지역","","업무용","평지","세로장방","소로한면",11640000,"2026.01.1",37.493537,127.019093],"강남구|청담동|1-25":["대",321.2,"제3종일반주거지역","","상업용","평지","세로장방","중로한면",23630000,"2026.01.1",37.521946,127.040157],"강남구|역삼동|656-11":["대",241.9,"제2종일반주거지역","","주거기타","평지","세로장방","세로한면(가)",9825000,"2026.01.1",37.50638,127.037826],"강남구|삼성동|9-17":["대",192.5,"제3종일반주거지역","","주거기타","평지","세로장방","세로한면(가)",11960000,"2026.01.1",37.514505,127.043081],"강남구|청담동|123-10":["대",241.9,"제2종일반주거지역","","주거기타","평지","세로장방","세로한면(불)",11800000,"2026.01.1",37.526108,127.050786],"강남구|역삼동|612-9":["대",287.6,"제1종전용주거지역","","주거기타","평지","가로장방","세로한면(가)",8699000,"2026.01.1",37.504629,127.031546],"강남구|논현동|108-6":["대",221.4,"제2종일반주거지역","","주상기타","평지","세로장방","세로각지(가)",12090000,"2026.01.1",37.518214,127.038231],"강남구|역삼동|606-10":["대",332.4,"제3종일반주거지역","","상업용","평지","정방형","소로한면",15440000,"2026.01.1",37.506212,127.033356],"서초구|양재동|110":["대",295.5,"제2종일반주거지역","","상업나지","평지","가로장방","소로각지",9304000,"2026.01.1",37.476447,127.036912],"서초구|서초동|1432-19":["대",193.9,"제2종일반주거지역","","주거기타","평지","가로장방","세로각지(가)",8015000,"2026.01.1",37.483715,127.02223],"강남구|대치동|958-10":["대",255.2,"제2종일반주거지역","","다세대","평지","자루형","소로한면",8428000,"2026.01.1",37.504821,127.059053],"강남구|논현동|238-12":["대",245.9,"제3종일반주거지역","","상업용","평지","세로장방","광대로한면",24030000,"2026.01.1",37.515531,127.03672],"강남구|역삼동|623-1":["대",243.9,"제1종전용주거지역","","주거기타","평지","세로장방","세로각지(가)",9797000,"2026.01.1",37.504171,127.029904],"강남구|역삼동|638-12":["대",222.0,"제2종일반주거지역","","주거기타","평지","사다리형","세로각지(가)",10020000,"2026.01.1",37.502109,127.033062],"강남구|역삼동|681-21":["대",172.0,"제3종일반주거지역","","주상기타","평지","세로장방","소로각지",12720000,"2026.01.1",37.508714,127.041107],"강남구|역삼동|720-15":["대",331.0,"일반상업지역","","상업용","평지","가로장방","세로각지(가)",21340000,"2026.01.1",37.501844,127.042292],"강남구|대치동|911-15":["대",233.7,"제2종일반주거지역","","주상용","평지","가로장방","소로각지",11410000,"2026.01.1",37.501874,127.05683],"서초구|서초동|1360-45":["대",135.1,"제3종일반주거지역","","상업기타","평지","세로장방","소로한면",14650000,"2026.01.1",37.48604,127.03149],"강남구|신사동|581-5":["대",142.7,"제3종일반주거지역","","상업용","평지","가로장방","광대로한면",42860000,"2026.01.1",37.525734,127.02817],"강남구|논현동|262-16":["대",237.7,"제2종일반주거지역","","주거기타","평지","세로장방","세로각지(가)",9135000,"2026.01.1",37.511758,127.037581],"강남구|신사동|556-7":["대",209.0,"제2종일반주거지역","","주거기타","평지","가로장방","세로각지(가)",12570000,"2026.01.1",37.521359,127.025464],"강남구|신사동|569-11":["대",192.6,"제2종일반주거지역","","상업용","평지","정방형","세로한면(가)",12940000,"2026.01.1",37.523887,127.026719],"강남구|신사동|569-4":["대",182.4,"제2종일반주거지역","","상업용","평지","정방형","세로한면(가)",12940000,"2026.01.1",37.523897,127.026525],"서초구|잠원동|10-23":["대",313.7,"제2종일반주거지역","","주거기타","평지","사다리형","세로한면(가)",8280000,"2026.01.1",37.516613,127.017687],"강남구|논현동|113-23":["대",173.6,"제2종일반주거지역","","주거기타","평지","정방형","세로한면(가)",10280000,"2026.01.1",37.517434,127.037889],"강남구|신사동|523-32":["대",216.1,"제2종일반주거지역","","주상기타","평지","가로장방","세로한면(가)",13590000,"2026.01.1",37.521663,127.020625],"강남구|신사동|569-14":["대",189.6,"제2종일반주거지역","","상업용","평지","정방형","세로한면(가)",12940000,"2026.01.1",37.523759,127.026712],"서초구|서초동|1697-32":["대",198.1,"제3종일반주거지역","","주거기타","평지","사다리형","세로한면(가)",8370000,"2026.01.1",37.496503,127.014537],"강남구|일원동|666-1":["대",361.5,"제2종일반주거지역","","상업용","평지","세로장방","소로한면",9877000,"2026.01.1",37.489794,127.083529],"강남구|청담동|112-20":["대",167.4,"제2종일반주거지역","","주거기타","평지","가로장방","세로한면(가)",15280000,"2026.01.1",37.527451,127.049485],"강남구|신사동|525-12":["대",314.9,"제2종일반주거지역","","주상기타","평지","세로장방","세로한면(가)",14310000,"2026.01.1",37.52249,127.021039],"강남구|역삼동|766-23":["대",200.4,"제3종일반주거지역","","상업용","평지","가로장방","광대로한면",18730000,"2026.01.1",37.495712,127.050445],"서초구|양재동|337-8":["대",146.1,"제2종일반주거지역","","주상용","평지","가로장방","세로각지(가)",9060000,"2026.01.1",37.46927,127.043027],"강남구|청담동|18-35":["대",214.7,"제2종일반주거지역","","주거기타","평지","정방형","세로한면(가)",13900000,"2026.01.1",37.522058,127.04441],"강남구|신사동|654-12":["대",250.7,"제2종일반주거지역","","상업용","평지","세로장방","세로한면(가)",17030000,"2026.01.1",37.524065,127.038064],"강남구|역삼동|671-31":["대",298.4,"제1종일반주거지역","","상업용","평지","사다리형","소로각지",13940000,"2026.01.1",37.504436,127.038318],"서초구|방배동|2732-10":["대",319.0,"제1종일반주거지역","","주거기타","평지","가로장방","세로한면(가)",5043000,"2026.01.1",37.468076,126.988724],"강남구|논현동|234-15":["대",173.1,"제3종일반주거지역","","주거기타","평지","자루형","소로한면",8887000,"2026.01.1",37.508122,127.03441],"서초구|서초동|1668-13":["대",205.0,"제3종일반주거지역","","업무용","평지","세로장방","소로각지",12990000,"2026.01.1",37.493265,127.018601],"서초구|반포동|708":["대",285.3,"제2종일반주거지역","","상업용","평지","가로장방","소로각지",15180000,"2026.01.1",37.510108,127.020251],"강남구|논현동|255-1":["대",157.8,"제1종일반주거지역","","주거기타","평지","정방형","세로각지(가)",10950000,"2026.01.1",37.513869,127.040179],"서초구|양재동|115":["대",203.9,"제2종일반주거지역","","주거기타","평지","정방형","세로각지(가)",9179000,"2026.01.1",37.475358,127.035391],"강남구|역삼동|683-7":["대",302.7,"제3종일반주거지역","","주거기타","평지","세로장방","세로한면(가)",9158000,"2026.01.1",37.508294,127.04387],"서초구|반포동|730-26":["대",191.1,"제2종일반주거지역","","주거기타","평지","정방형","세로각지(가)",9020000,"2026.01.1",37.505219,127.019077],"강남구|역삼동|673-33":["대",487.3,"제2종일반주거지역","","상업용","평지","세로장방","세로각지(가)",13580000,"2026.01.1",37.50387,127.040102],"강남구|역삼동|674-42":["대",265.8,"제2종일반주거지역","","상업용","평지","정방형","세로각지(가)",13840000,"2026.01.1",37.50527,127.040473],"강남구|논현동|99-1":["대",336.5,"제2종일반주거지역","","상업용","평지","가로장방","중로한면",18340000,"2026.01.1",37.521096,127.037825],"강남구|신사동|629-41":["대",232.7,"제3종일반주거지역","","상업용","평지","세로장방","중로한면",19690000,"2026.01.1",37.521543,127.03158],"서초구|양재동|342-4":["대",165.1,"제2종일반주거지역","","단독","평지","정방형","세로한면(가)",8111000,"2026.01.1",37.468998,127.044528],"서초구|잠원동|8-18":["대",178.4,"제3종일반주거지역","","상업기타","평지","사다리형","세로한면(가)",11510000,"2026.01.1",37.518083,127.017825],"강남구|논현동|169-3":["대",209.4,"제1종일반주거지역","","상업용","평지","사다리형","중로각지",15170000,"2026.01.1",37.508525,127.027172],"강남구|논현동|230-15":["대",250.8,"제2종일반주거지역","","상업용","평지","가로장방","소로각지",12810000,"2026.01.1",37.509178,127.035575],"강남구|논현동|61-13":["대",181.4,"제3종일반주거지역","","상업용","평지","정방형","중로한면",17350000,"2026.01.1",37.519974,127.031335],"서초구|양재동|377":["대",382.8,"제2종일반주거지역","","상업용","평지","세로장방","중로각지",12010000,"2026.01.1",37.471627,127.045289],"강남구|개포동|1232":["대",201.6,"제2종일반주거지역","","상업용","평지","사다리형","소로각지",7809000,"2026.01.1",37.477934,127.047258],"강남구|신사동|600-4":["대",388.0,"제2종일반주거지역","","상업용","평지","세로장방","소로한면",18120000,"2026.01.1",37.523654,127.030027],"강남구|신사동|545-12":["대",351.7,"제2종일반주거지역","","주상기타","평지","사다리형","소로한면",14840000,"2026.01.1",37.520749,127.023244],"서초구|양재동|314-2":["대",231.0,"제2종일반주거지역","","상업용","평지","정방형","소로한면",9104000,"2026.01.1",37.471616,127.03961],"강남구|신사동|550-3":["대",286.1,"제2종일반주거지역","","상업용","평지","사다리형","소로한면",20510000,"2026.01.1",37.52361,127.023367]};
// 매매 매물번호: 'S' + MD5(UTF-8) 앞 6자리 — 「다움 매물 리스트」와 같은 규칙 (한글 동 이름까지 구분)
function saleHash_(s) { return 'S' + Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('').slice(0, 6).toUpperCase(); }
function saleDist_(a, b, c, d) { const R = 6371000, r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2); return 2 * R * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y)); }
function saleStations_(lat, lng) {
  if (!(lat > 30 && lng > 120)) return [];
  return SALE_STATIONS.map(function (s) { const d = saleDist_(lat, lng, s[1], s[2]); return [s[0], Math.round(d / 10) * 10, Math.max(1, Math.round(d * 1.3 / 67))]; })
    .sort(function (a, b) { return a[1] - b[1]; }).slice(0, 3);
}
const saleNum_ = function (v) { const m = String(v == null ? '' : v).replace(/,/g, '').match(/-?\d+(?:\.\d+)?/); return m ? +m[0] : 0; };

/* ---------- 토지특성 저장 (매니저 화면 → 홈페이지) ----------
 * 브이월드는 구글 서버 접속을 막아 홈페이지가 직접 못 받음 → 매니저 화면(국내 PC)이 받은 토지특성을 여기로 보내 「토지특성 저장」 탭에 보관
 * 홈페이지 매매 상세의 지목·이용상황·도로·지형·공시지가는 이 탭 → (없으면) 토지 색인 순서로 채움
 */
const LAND_SHEET = '토지특성 저장', LAND_HEAD = ['키', '지목', '면적㎡', '용도지역1', '용도지역2', '이용상황', '지형높이', '지형형상', '도로접면', '공시지가(원/㎡)', '기준년월', '받은 날'];
function landStoreLoad_(ss) {
  const hit = cacheGet_('lst1'); if (hit) { try { return JSON.parse(hit); } catch (e) { } }
  const sh = ss.getSheetByName(LAND_SHEET), o = {};
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, LAND_HEAD.length).getDisplayValues().forEach(function (r) {
    const k = String(r[0]).trim(); if (k) o[k] = [r[1], +r[2] || 0, r[3], r[4], r[5], r[6], r[7], r[8], +String(r[9]).replace(/[^\d]/g, '') || 0, r[10]]; });
  try { cachePut_(JSON.stringify(o), 'lst1'); } catch (e) { }
  return o;
}
function landPut_(d) {
  const tok = PropertiesService.getScriptProperties().getProperty('INGEST_TOKEN');
  if (!tok || d.token !== tok) return { ok: false, error: '토큰이 맞지 않습니다' };
  const gu = String(d.gu || '').trim(), dong = String(d.dong || '').trim(), jb = String(d.jb || '').replace(/\s+/g, '').replace(/외.*$/, ''), x = d.x || {};
  if (!/^[가-힣]+(구|시|군)$/.test(gu) || !dong || !/^(산)?\d+(-\d+)?$/.test(jb) || !x.jm) return { ok: false, error: '형식' };
  const k = gu + '|' + dong + '|' + jb, cl = function (v, n) { return String(v == null ? '' : v).slice(0, n || 40); };
  const row = [k, cl(x.jm), +x.area || '', cl(x.z1), cl(x.z2), cl(x.use), cl(x.hgt), cl(x.shp), cl(x.road), +x.price || '', cl(x.ym, 12), Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd')];
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    let sh = ss.getSheetByName(LAND_SHEET);
    if (!sh) { sh = ss.insertSheet(LAND_SHEET, ss.getNumSheets()); sh.getRange(1, 1, 1, LAND_HEAD.length).setValues([LAND_HEAD]).setFontWeight('bold').setBackground('#294652').setFontColor('#FFFFFF'); sh.setFrozenRows(1); }
    const n = sh.getLastRow(), keys = n > 1 ? sh.getRange(2, 1, n - 1, 1).getDisplayValues().map(function (r) { return r[0]; }) : [], i = keys.indexOf(k);
    const at = i >= 0 ? i + 2 : n + 1, old = i >= 0 ? sh.getRange(at, 1, 1, LAND_HEAD.length).getDisplayValues()[0] : null;
    if (old && old.slice(1, 11).join('|') === row.slice(1, 11).map(String).join('|')) return { ok: true, same: true };
    sh.getRange(at, 1, 1, LAND_HEAD.length).setNumberFormat('@').setValues([row.map(String)]);
    try { CacheService.getScriptCache().removeAll(['lst1_n']); } catch (e) { }
    const props = PropertiesService.getScriptProperties(), v = String((+props.getProperty('BLD_VER') || 0) + 1); props.setProperty('BLD_VER', v);   // 매매 상세 캐시도 새로
    try { CacheService.getScriptCache().put('bldVer', v, 21600); } catch (e) { }
    cacheClear_();
    return { ok: true, saved: true };
  } finally { lock.releaseLock(); }
}

// 매물 목록 (공개용 + 내부용 지번) — 상세에서도 같은 목록으로 매물을 찾음
function saleItems_(ss, skipBld, all) {
  const out = [], on = function (v) { return /^(TRUE|O|Y|1|예)$/i.test(String(v).trim()); };
  let LST;    // 「토지특성 저장」 탭 (매니저가 브이월드에서 받아 보낸 값)
  let LIDX;   // 토지 색인(강남·서초 전체 필지) — SALE_LAND(미리 받아 둔 토지특성)에 없는 새 매물은 여기서 면적·지목·용도지역·좌표만
  const land = function (gu, dong, jb) {
    const j = String(jb).replace(/\s+/g, '').replace(/외.*$/, ''), k = gu + '|' + dong + '|' + j;
    if (SALE_LAND[k]) return SALE_LAND[k];
    const m = /^(산)?(\d+)(?:-(\d+))?$/.exec(j); if (!m) return null;
    if (LST === undefined) { try { LST = landStoreLoad_(ss); } catch (e) { LST = {}; } }
    if (LIDX === undefined) { try { LIDX = rtLandLoad_(ss) || null; } catch (e) { LIDX = null; } }
    const st = LST[k];
    if (st) { const c0 = LIDX && (LIDX[gu + '|' + dong] || []).filter(function (x) { return x.mt === !!m[1] && x.bun === +m[2] && x.ji === (+m[3] || 0); })[0], la0 = c0 ? +c0.lat : 0, ln0 = c0 ? +c0.lng : 0;
      return st.concat([la0 > 30 ? la0 : 0, ln0 > 120 ? ln0 : 0]); }   // 매니저 화면이 브이월드에서 받아 저장해 둔 토지특성 (공시지가·이용상황·도로 포함)
    if (LIDX === undefined) { try { LIDX = rtLandLoad_(ss) || null; } catch (e) { LIDX = null; } }
    const c = LIDX && (LIDX[gu + '|' + dong] || []).filter(function (x) { return x.mt === !!m[1] && x.bun === +m[2] && x.ji === (+m[3] || 0); })[0];
    if (!c) return null;
    const la = +c.lat, ln = +c.lng;
    return [c.jm || '', c.area || 0, c.z1 || '', c.z2 || '', '', '', '', '', 0, '', la > 30 ? la : 0, ln > 120 ? ln : 0];
  };
  // ① 공클(매매)
  const g = ss.getSheetByName(CONFIG.GSS_SHEET);
  if (g && g.getLastRow() > 1) {
    const v = g.getDataRange().getDisplayValues(), h = v[0].map(function (x) { return String(x).trim(); }), c = function (k) { return h.indexOf(k); };
    v.slice(1).forEach(function (r) {
      const id = String(r[c('공클번호')]).trim(), shown = on(r[c('노출')]); if (!id || (!shown && !all) || !/^(진행|)$/.test(String(r[c('상태')]).trim())) return;
      const gu = String(r[c('구')]).trim(), dong = String(r[c('동')]).trim(), jb = String(r[c('지번')]).trim(), L = land(gu, dong, jb);
      const sc = String(r[c('규모')]), bf = (sc.match(/지하\s*(\d+)/) || [])[1], ff = (sc.match(/지상\s*(\d+)/) || [])[1];
      out.push({ id: saleHash_('sale|gc|' + id), src: 'gc', gu: gu, dong: dong, jb: jb,
        price: saleNum_(r[c('매매가(만)')]), land: saleNum_(r[c('대지㎡')]) || (L ? L[1] : 0), bld: saleNum_(r[c('연면적㎡')]),
        bf: bf ? +bf : 0, ff: ff ? +ff : 0, yr: saleNum_(r[c('준공')]) || 0, zone: (L && L[2]) || String(r[c('용도지역')]).trim(),
        park: String(r[c('주차')]).trim(), elev: String(r[c('엘베')]).trim(), date: String(r[c('확인일')] || r[c('등록일')]).trim(), L: L, priv: shown ? 0 : 1, jbt: jb, bn: c('건물명') >= 0 ? String(r[c('건물명')]).trim() : '' });
    });
  }
  // ② 우리 매물 (「[매매]상가/사무실」에 「노출」 칸이 있고 TRUE 인 줄만)
  const o = ourSaleSheet_(ss);
  if (o && o.getLastRow() > 1) {
    const v = o.getDataRange().getDisplayValues(), h = v[0].map(function (x) { return String(x).trim(); }), c = function (k) { return h.indexOf(k); };
    if (c('노출') >= 0) v.slice(1).forEach(function (r) {
      const shown = on(r[c('노출')]);
      if ((!shown && !all) || !/빌딩|건물|상가|점포/.test(r[c('매물종류')])) return;
      const shop = /상가|점포/.test(r[c('매물종류')]);   // 상가점포(호실) 매매 — 지도 핀 색을 달리하고 상세는 대장 정보만
      if (c('진행') >= 0 && /완료|종료|보류|취소/.test(r[c('진행')])) return;   // 「진행」 칸이 완료·종료면 홈페이지에서 내림
      const lo = ourLoc_(h, r), gu = lo.gu, dong = lo.dong, jbs = jbList_(r[c('번지')]), jb = jbs[0] || '';
      if (!/^[가-힣]+(구|시|군)$/.test(gu) || !dong || !jb) return;   // 강남·서초 밖 매물도 홈페이지에 (토지 색인이 없으면 네이버 주소검색으로 위치만)
      let L = land(gu, dong, jb);
      if (!L || !L[10]) { const p = saleGeo_(gu, dong, jb); if (p) { L = L || []; L[10] = p.lat; L[11] = p.lng; } }
      let la = 0; if (jbs.length > 1) jbs.forEach(function (j) { const x = land(gu, dong, j); if (x) la += +x[1] || 0; });   // 여러 필지면 대지면적 합계
      const unit = shop ? '|' + String(r[c('층')] || '').trim() + '|' + String(r[c('호수')] || '').trim() : '';   // 같은 지번 여러 호실 구분 (매니저와 같은 규칙)
      out.push({ id: saleHash_('sale|our|' + gu + '|' + dong + '|' + jb + unit), src: 'our', gu: gu, dong: dong, jb: jb, kind: shop ? 'shop' : '',
        fl: shop ? String(r[c('층')] || '').trim() : '', ex: shop ? saleNum_(r[c('전용면적')]) : 0, ct: shop ? saleNum_(r[c('계약면적')]) : 0,
        price: saleNum_(r[c('매매가')]), land: shop ? 0 : (saleNum_(r[c('대지면적')]) || la || (L && L[1]) || 0), bld: shop ? 0 : saleNum_(r[c('연면적')]), bf: 0, ff: 0, yr: 0,
        zone: (L && L[2]) || '', park: '', elev: '', date: String(r[c('등록일')]).trim(), L: L, priv: shown ? 0 : 1, jbt: String(r[c('번지')]).trim(), bn: c('건물명') >= 0 ? String(r[c('건물명')]).trim() : '', orig: String(r[c('노출')]).trim() === '비공개' ? '비공개' : '' });
    });
  }
  // 건축물대장 저장본(있으면)으로 규모·준공 채우기 — 새로 조회는 상세를 열 때
  if (!skipBld) out.forEach(function (it) {
    if (it.bf || it.ff) return;
    try { const b = gsBldGet_(ss, it.gu, it.dong, it.jb.replace(/외.*$/, ''), false).v; if (b && b.reg) { it.ff = b.reg.grnd || 0; it.bf = b.reg.ugrnd || 0; it.yr = it.yr || saleNum_(String(b.approval).slice(0, 4)); if (!it.bld && it.kind !== 'shop') it.bld = b.totArea || 0; } } catch (e) { }
  });
  return out;
}
// 토지 색인 밖 매물 위치: 네이버 주소검색 결과를 스크립트 속성에 저장해 두고 재사용
function saleGeo_(gu, dong, jb) {
  const props = PropertiesService.getScriptProperties(), k = 'SGEO:' + gu + ' ' + dong + ' ' + jb, hit = props.getProperty(k);
  if (hit) { const a = hit.split(','); return { lat: +a[0], lng: +a[1] }; }
  const p = naverGeocode_((/(시|군)$/.test(gu) ? '' : '서울특별시 ') + gu + ' ' + dong + ' ' + jb);
  if (p && p.lat) { try { props.setProperty(k, p.lat + ',' + p.lng); } catch (e) { } return p; }
  return null;
}
function saleFeed_(all) {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), items = saleItems_(ss, false, all);
  let ph = {}; try { ph = photoIndex_(); } catch (e) { }
  let ft = {}; if (!all) { try { ft = syncSaleFeature_(ss, items, ph); } catch (e) { Logger.log('빌딩 추천 탭 처리 실패: %s', e); } }
  return { updated: new Date().toISOString(), count: items.length, rows: items.map(function (it) {
    const L = it.L, la = L && L[10] ? Math.round(L[10] * 1e6) / 1e6 : null, ln = L && L[11] ? Math.round(L[11] * 1e6) / 1e6 : null;   // 지도·거리뷰는 정확한 위치 (지번 글자만 내보내지 않음)
    return { id: it.id, src: it.src, gu: it.gu, dong: it.dong, kind: it.kind || '', fl: it.fl || '', ex: it.ex || 0, ct: it.ct || 0, price: it.price, land: it.land, bld: it.bld, bf: it.bf, ff: it.ff, yr: it.yr, zone: it.zone,
      park: it.park, elev: it.elev, date: it.date, lat: la, lng: ln, st: L ? saleStations_(L[10], L[11]) : [], jiga: L ? L[8] : 0,
      photos: (ph[it.id] || []).slice(0, CONFIG.MAX_PHOTOS), feat: ft[it.id] ? 1 : 0, fo: ft[it.id] ? ft[it.id].order : 0, priv: all ? it.priv : undefined, jb: all ? it.jbt : undefined, bn: all && it.bn ? it.bn : undefined, orig: all ? it.orig : undefined };
  }) };
}
// 「빌딩 추천」 탭: 빌딩 매매 매물 목록 + 추천 체크 (처음 만들 때는 사진 있는 매물을 미리 체크)
function syncSaleFeature_(ss, items, ph) {
  const HEAD = ['추천', '순서', '매물번호', '구', '동', '규모', '대지(평)', '매매가(억)', '사진'];
  let sh = ss.getSheetByName(CONFIG.SALE_FEATURE_SHEET); const fresh = !sh;
  if (!sh) { sh = ss.insertSheet(CONFIG.SALE_FEATURE_SHEET, ss.getNumSheets()); sh.setFrozenRows(1); sh.setColumnWidth(1, 52); sh.setColumnWidth(2, 52); sh.setColumnWidth(3, 90); }
  sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold').setBackground('#1F3644').setFontColor('#FFFFFF');
  const last = sh.getLastRow(), old = last > 1 ? sh.getRange(2, 1, last - 1, HEAD.length).getValues() : [], keep = {};
  old.forEach(function (r) { const id = String(r[2]).trim(); if (id) keep[id] = { on: r[0] === true || /^(TRUE|O|Y|V|1)$/i.test(String(r[0]).trim()), order: r[1] }; });
  const rows = items.map(function (it) {
    const n = (ph[it.id] || []).length, k = keep[it.id] || { on: fresh && n > 0, order: '' };
    const sc = it.ff ? (it.bf ? '지하' + it.bf + '~' : '') + '지상' + it.ff + '층' : '';
    return [k.on, k.order, it.id, it.gu, it.dong, sc, it.land ? Math.round(it.land / 3.3058) : '', it.price ? Math.round(it.price / 100) / 100 : '', n ? n + '장' : ''];
  });
  const sig = function (r) { return r.slice(2).join('|'); }, oldD = last > 1 ? sh.getRange(2, 1, last - 1, HEAD.length).getDisplayValues() : [];
  if (fresh || old.length !== rows.length || rows.some(function (r, i) { return !oldD[i] || sig(r) !== sig(oldD[i]) || r[0] !== (oldD[i][0] === 'TRUE'); })) {
    if (last > 1) sh.getRange(2, 1, last - 1, HEAD.length).clearContent();
    if (rows.length) { sh.getRange(2, 1, rows.length, HEAD.length).setValues(rows); try { sh.getRange(2, 1, rows.length, 1).insertCheckboxes(); } catch (e) { } }
  }
  const out = {}; rows.forEach(function (r, i) { if (r[0] === true) { const o = parseFloat(r[1]); out[r[2]] = { order: isFinite(o) ? o : 1000 + i }; } });
  return out;
}
// 그 동 최근 1년 실거래 대지 평당가 중간값 (만원/평) — 지분·호실 단위 거래 제외, 같은 날·같은 지번 분할 신고는 합산 안 함(약식)
function saleDongMedian_(gu, dong) {
  let r = cacheGet_('rt'); if (!r) { r = JSON.stringify(rtFeed_()); cachePut_(r, 'rt'); }
  const rows = JSON.parse(r).rows || [], cut = Utilities.formatDate(new Date(Date.now() - 365 * 864e5), 'Asia/Seoul', 'yyyy-MM-dd'), v = [];
  rows.forEach(function (x) { if (x[1] === gu && x[2] === dong && x[0] >= cut && !x[11] && x[8] >= 33 && x[9] >= 33 && x[10] > 0) v.push(x[10] / (x[8] / 3.3058)); });
  if (!v.length) return { n: 0, med: 0 };
  v.sort(function (a, b) { return a - b; });
  const m = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
  return { n: v.length, med: Math.round(m) };
}
// 이 매물 주변 실거래 대지 평당가 중간값 — 최근 5년 · 반경 200m → 300m → 500m 순으로 넓혀 10건 이상이면 사용
// 신축·준신축(거래 때 준공 5년 이내)과 구축을 나눠 함께 돌려줌 (신축 매각가와 구축 매도가의 차이를 보려고)
// 지분·일부 거래(등기 확인/추정)와 신고 대지면적이 토지대장의 절반도 안 되는 거래는 뺌
function saleNearMedian_(lat, lng, zone) {
  if (!(lat > 30 && lng > 120)) return { n: 0, med: 0 };
  let r = cacheGet_('rt'); if (!r) { r = JSON.stringify(rtFeed_()); cachePut_(r, 'rt'); }
  const rows = JSON.parse(r).rows || [], cut = Utilities.formatDate(new Date(Date.now() - 5 * 365.25 * 864e5), 'Asia/Seoul', 'yyyy-MM-dd');
  const dist = function (a, b) { const k = Math.PI / 180, x = (b - lng) * k * Math.cos(lat * k), y = (a - lat) * k; return Math.sqrt(x * x + y * y) * 6371000; };
  const med = function (v) { if (!v.length) return 0; v = v.slice().sort(function (a, b) { return a - b; }); return Math.round(v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2); };
  const cand = [], znorm = function (v) { return String(v || '').replace(/\s/g, '').replace(/지역$/, ''); };
  rows.forEach(function (x) {
    if (x[0] < cut || x[11] || !(x[12] > 30 && x[13] > 120) || !(x[8] >= 33 && x[9] >= 33 && x[10] > 0)) return;
    if (/지분|일부/.test(x[16] || '') || (x[15] > 0 && x[8] < x[15] * 0.5)) return;
    const y = +String(x[0]).slice(0, 4), b = +x[7] || 0;
    cand.push({ d: dist(x[12], x[13]), p: x[10] / (x[8] / 3.3058), y: y, nw: b > 0 && y - b <= 5, z: znorm(x[5]) });
  });
  const radii = [200, 300, 500], zk = znorm(zone);
  /* 같은 용도지역: 5건 이상 모일 때까지 200→300→500m, 500m에서도 5건 미만이면 있는 만큼 (화면에 「표본 적음」) */
  let zn = null;
  if (zk) for (let j = 0; j < radii.length; j++) {
    const Z = cand.filter(function (c) { return c.d <= radii[j] && c.z === zk; });
    if (Z.length >= 5 || j === radii.length - 1) { zn = { z: zk, r: radii[j], n: Z.length, med: med(Z.map(function (c) { return c.p; })) }; break; }
  }
  for (let i = 0; i < radii.length; i++) {
    const L = cand.filter(function (c) { return c.d <= radii[i]; });
    if (L.length >= 10 || i === radii.length - 1) {
      if (!L.length) return { n: 0, med: 0 };
      const by = {}; L.forEach(function (c) { by[c.y] = (by[c.y] || 0) + 1; });
      const ys = Object.keys(by).sort(), nw = L.filter(function (c) { return c.nw; }), od = L.filter(function (c) { return !c.nw; });
      return { n: L.length, med: med(L.map(function (c) { return c.p; })), r: radii[i], yrs: 5, from: ys[0], to: ys[ys.length - 1], by: by,
        nw: { n: nw.length, med: med(nw.map(function (c) { return c.p; })) }, old: { n: od.length, med: med(od.map(function (c) { return c.p; })) }, zn: zn };
    }
  }
  return { n: 0, med: 0 };
}
function saleDetail_(id) {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), it = saleItems_(ss, true, true).filter(function (x) { return x.id === id; })[0];
  if (!it) return { ok: false, error: '매물 없음' };
  const out = { ok: true, L: it.L && (it.L[0] || it.L[1]) ? it.L.slice(0, 10) : null, deal: it.kind === 'shop' ? null : saleDongMedian_(it.gu, it.dong) };   // 상가점포는 빌딩 시세 비교를 하지 않음
  try { if (it.kind !== 'shop' && it.L && it.L[10]) out.near = saleNearMedian_(+it.L[10], +it.L[11], it.L[2] || it.zone || ''); } catch (e) { }
  try {
    const g = gsBldGet_(ss, it.gu, it.dong, it.jb.replace(/외.*$/, ''), true), b = g.v;
    if (b) out.b = { floors: b.floors || '', approval: b.approval || '', usage: b.usage || '', structure: b.structure || '', elev: b.elev || 0, park: b.park || 0, totArea: b.totArea || 0, reg: b.reg || null };
    else out.bErr = g.hit ? '건축물대장에 건물 정보가 없습니다' : '건축물대장 조회 실패';
  } catch (e) { out.bErr = '건축물대장 조회 실패'; }
  return out;
}


/* ---------- 건축물대장·토지 바로 조회 (?bq=1&token=…&gu=서초구&dong=서초동&jb=1576-7) ----------
 * 실거래 지번 확인·매물 검토용. 토큰은 매물 추출기 「다움 연결 설정」과 같은 INGEST_TOKEN. 하루 조회 한도는 건축물대장 키를 함께 씀.
 * 돌려주는 값: 표제부(대지·건축면적·연면적·건폐율·용적률·주용도·구조·층수·사용승인·승강기·주차) + 층별개요 + 토지 색인(면적·지목·용도지역·좌표)
 */
function bldQuery_(q) {
  const tok = PropertiesService.getScriptProperties().getProperty('INGEST_TOKEN');
  if (!tok || q.token !== tok) return { ok: false, error: '토큰이 맞지 않습니다' };
  const gu = String(q.gu || '').trim(), dong = String(q.dong || '').trim(), jb = String(q.jb || '').replace(/\s+/g, '').replace(/번지$/, '');
  if (!/^[가-힣]+(구|시|군)$/.test(gu) || !dong || !/^(산)?\d+(-\d+)?$/.test(jb)) return { ok: false, error: '구·동·지번 형식을 확인하세요 (예: 서초구 / 서초동 / 1576-7)' };
  const key = rtKey_(); if (!key) return { ok: false, error: '건축물대장 인증키가 없습니다' };
  const out = { ok: true, gu: gu, dong: dong, jb: jb };
  const ss0 = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  try {
    if (q.force) { const fr = bldRefresh_(ss0, gu, dong, jb, key); if (fr.error) out.refreshErr = fr.error; else out.refreshed = true; }   // 매니저 「대장 다시 불러오기」
    if (q.cache || q.force) {   // 매니저: 저장본 우선(30일) → 없으면 바로 조회
      const g = gsBldGet_(ss0, gu, dong, jb, true);
      if (g.v) out.bld = g.v;
      else if (g.hit) out.bldErr = '건축물대장에 건물 정보가 없습니다 (나대지·미등재 등)';
      else { const r = bldFetch_(gu, dong, jb, key); if (r && !r.error) { if (r.none) out.bldErr = '건축물대장에 건물 정보가 없습니다 (나대지·미등재 등)'; else out.bld = r; } else out.bldErr = '건축물대장 조회 실패 — ' + String((r && r.error) || g.error || '응답 없음').slice(0, 120); }
    }
    else out.bld = bldFetch_(gu, dong, jb, key);
  } catch (err) { out.bldErr = String(err && err.message || err); }
  try { const sl = SALE_LAND[gu + '|' + dong + '|' + jb] || landStoreLoad_(ss0)[gu + '|' + dong + '|' + jb]; if (sl) out.landX = { jm: sl[0], area: sl[1], z1: sl[2], z2: sl[3], use: sl[4], hgt: sl[5], shp: sl[6], road: sl[7], price: sl[8], ym: sl[9] }; } catch (err) { }
  try {
    const land = rtLandLoad_(ss0), m = /^(산)?(\d+)(?:-(\d+))?$/.exec(jb);
    const c = land && (land[gu + '|' + dong] || []).filter(function (x) { return x.mt === !!m[1] && x.bun === +m[2] && x.ji === (+m[3] || 0); })[0];
    if (c) out.land = c;
  } catch (err) { out.landErr = String(err && err.message || err); }
  if (!out.landX) { try { out.pnu = pnuOf_(gu, dong, jb); } catch (err) { } }   // 토지 색인(면적·지목·용도지역만)에 있어도 공시지가 등은 매니저 화면에서 브이월드로 채움   // 매니저 화면(국내 PC)에서 브이월드에 직접 물을 때 쓰는 필지번호
  if (!out.land && !out.landX) { try { const v = vworldLand_(gu, dong, jb); if (v && !v.error) out.landX = v; else if (v && v.error) out.landErr = v.error; } catch (err) { } }   // 토지 색인 밖(강남·서초 외) → 브이월드 토지특성정보로 바로 조회
  return out;
}
// 브이월드 토지특성정보 (지목·면적·용도지역·이용상황·지형·도로접면·공시지가) — 키는 스크립트 속성 VWORLD_KEY (setupVworld 로 저장)
const VWORLD_SETUP_KEY = '';      // ← 브이월드 인증키를 붙여넣고 저장 → setupVworld 실행 → 성공하면 다시 비우고 저장
const VWORLD_SETUP_DOMAIN = '';   // ← 인증키 발급 때 적은 서비스 URL(도메인). 비워 두면 r-daum.com
function setupVworld() {
  const props = PropertiesService.getScriptProperties(), k = String(VWORLD_SETUP_KEY || '').trim() || props.getProperty('VWORLD_KEY');
  if (!k) { Logger.log('❌ VWORLD_SETUP_KEY 따옴표 안에 브이월드 인증키를 붙여넣고 저장한 뒤 다시 실행해 주세요.'); return; }
  props.setProperty('VWORLD_KEY', k); if (String(VWORLD_SETUP_DOMAIN || '').trim()) props.setProperty('VWORLD_DOMAIN', String(VWORLD_SETUP_DOMAIN).trim());
  const t = vworldLand_('종로구', '명륜2가', '216-3', true);
  Logger.log(t && !t.error ? '✅ 브이월드 연결 완료 (종로구 명륜2가 216-3 → ' + t.jm + ' ' + t.area + '㎡ · ' + t.z1 + ')' : '❌ 조회 실패: ' + (t && t.error) + ' — 인증키·도메인(서비스 URL)을 확인해 주세요.');
  Logger.log('이제 위의 VWORLD_SETUP_KEY 따옴표 안의 값을 지우고 저장해 주세요.');
}
function pnuOf_(gu, dong, jb) {
  const g = (BJD[gu] && BJD[gu][1][dong]) ? BJD[gu] : bjdLookup_(gu, dong, jb); if (!g || g.error) return '';
  const m = /^(산)?\s*(\d+)(?:-(\d+))?/.exec(String(jb || '').trim()); if (!m) return '';
  return g[0] + g[1][dong] + (m[1] ? '2' : '1') + ('0000' + m[2]).slice(-4) + ('0000' + (m[3] || '0')).slice(-4);
}
function vworldLand_(gu, dong, jb, noCache) {
  const props = PropertiesService.getScriptProperties(), key = props.getProperty('VWORLD_KEY'); if (!key) return { error: '토지 색인에 없는 지번입니다 (브이월드 키 미설정)' };
  const g = (BJD[gu] && BJD[gu][1][dong]) ? BJD[gu] : bjdLookup_(gu, dong, jb); if (!g || g.error) return { error: (g && g.error) || '법정동코드 없음' };
  const m = /^(산)?\s*(\d+)(?:-(\d+))?/.exec(String(jb || '').trim()); if (!m) return { error: '지번 형식' };
  const pnu = g[0] + g[1][dong] + (m[1] ? '2' : '1') + ('0000' + m[2]).slice(-4) + ('0000' + (m[3] || '0')).slice(-4);
  const C = CacheService.getScriptCache(), ck = 'vwl_' + pnu, hit = noCache ? null : C.get(ck); if (hit) return JSON.parse(hit);
  if (!noCache && C.get('vw_block')) return { error: '브이월드 조회 실패: 브이월드 서버가 구글 서버 접속을 받지 않습니다 (해외 접속 차단)' };   // 막혀 있으면 6시간 동안 다시 시도하지 않음 (화면이 느려지지 않게)
  const dom = props.getProperty('VWORLD_DOMAIN') || 'r-daum.com', y = new Date().getFullYear();
  let f = null, err = '';
  for (let yy = y; yy >= y - 2 && !f; yy--) {
    try {
      const r = UrlFetchApp.fetch('https://api.vworld.kr/ned/data/getLandCharacteristics?format=json&numOfRows=10&pageNo=1&key=' + encodeURIComponent(key) + '&domain=' + encodeURIComponent(dom) + '&pnu=' + pnu + '&stdrYear=' + yy, { muteHttpExceptions: true });
      const tx = String(r.getContentText() || '').trim(); let j = null;
      try { j = JSON.parse(tx); } catch (pe) {   // 자료가 없으면 「null」 같은 글자만 오거나, 오류 문구가 글자로 옴 → 다음 해로 다시 시도
        if (/key|인증|ERROR|INCORRECT|UNREGIST|DOMAIN/i.test(tx)) { err = tx.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 80); break; }
        continue; }
      const w = j && (j.landCharacteristicss || j.landCharacteristics);
      if (j && j.response && j.response.status === 'ERROR') { err = (j.response.error && (j.response.error.text || j.response.error.code)) || '브이월드 오류'; break; }
      const fl = w && w.field; f = Array.isArray(fl) ? fl[0] : fl || null;
    } catch (e) { err = /Address unavailable|DNS|timed out|Timeout/i.test(String(e)) ? '브이월드 서버가 구글 서버 접속을 받지 않습니다 (해외 접속 차단)' : String(e && e.message || e).split('http')[0].slice(0, 60); break; }   // 인증키가 들어간 주소는 화면에 내보내지 않음
  }
  if (!f && /해외 접속 차단/.test(err)) { try { C.put('vw_block', '1', 21600); } catch (e) { } }
  if (!f) return { error: err ? '브이월드 조회 실패: ' + err : '토지특성정보가 없는 지번입니다' };
  const o = { jm: f.lndcgrCodeNm || '', area: +f.lndpclAr || 0, z1: f.prposArea1Nm || '', z2: (f.prposArea2Nm && f.prposArea2Nm !== '지정되지않음') ? f.prposArea2Nm : '', use: f.ladUseSittnNm || '', hgt: f.tpgrphHgCodeNm || '', shp: f.tpgrphFrmCodeNm || '', road: f.roadSideCodeNm || '', price: +f.pblntfPclnd || 0, ym: String(f.stdrYear || '') + (f.stdrMt ? '.' + f.stdrMt : ''), src: 'vworld' };
  try { C.put(ck, JSON.stringify(o), 21600); } catch (e) { }
  return o;
}


/* ===================== 병의원 (건강보험심사평가원 병원정보서비스) =====================
   강남구·서초구 운영 병의원을 하루 한 번 받아 「병의원(심평원)」 탭에 쌓음 → 홈페이지 매니저 모드 「병의원」 탭이 읽음 (직원 전용)
   · 인증키: 건축물대장과 같은 공공데이터포털 키(BLD_KEY) — 포털에서 「건강보험심사평가원_병원정보서비스」 활용신청 필요
   · 목록에서 빠진 병원은 지우지 않고 상태를 「목록에서 빠짐(날짜)」로 남김 (폐업·이전 추정) */
const HP = {
  SHEET: '병의원(심평원)',
  HEAD: ['요양기호', '이름', '종별', '구', '동', '주소', '층', '전화', '개설일', '의사수', '경도', '위도', '홈페이지', '처음 확인', '마지막 확인', '상태', '건물명', '신고면적', '인허가일', '진료과목', '면적(직접 입력㎡)', '지번'],
  APIS: ['https://apis.data.go.kr/B551182/hospInfoServicev2/getHospBasisList', 'https://apis.data.go.kr/B551182/hospInfoService1/getHospBasisList1'],
  GU: ['강남구', '서초구'], SIDO: '110000'
};
/* 병의원 탭에 칸이 모자라면 맨 끝에 붙이고 제목 줄을 맞춤 (새 칸은 항상 맨 뒤) */
function hpCols_(sh, head) {
  const N = head.length; if (sh.getMaxColumns() < N) sh.insertColumnsAfter(sh.getMaxColumns(), N - sh.getMaxColumns());
  if (sh.getRange(1, N).getValue() !== head[N - 1]) sh.getRange(1, 1, 1, N).setValues([head]).setFontWeight('bold').setBackground('#294652').setFontColor('#FFFFFF');
  return N;
}
/* 행안부 지번주소 「서울특별시 강남구 신사동 576-5 (외 1필지)」 → 「신사동 576-5」 (동 + 번지만) */
function moisLot_(t) {
  const m = /([가-힣0-9]+(?:동|가))\s+(산\s*)?(\d+)(?:\s*번지)?(?:\s*-\s*(\d+)|\s+(\d+)\s*호)?/.exec(String(t || ''));
  if (!m) return '';
  const ji = m[4] || m[5]; return m[1] + ' ' + (m[2] ? '산' : '') + (+m[3]) + (ji && +ji ? '-' + (+ji) : '');
}
/* 병의원 설정값(구 코드·API 주소·마지막 갱신일)은 사용자 속성에 둠 — 스크립트 속성은 주소 좌표 기억으로 용량이 꽉 차 있음 */
function hpProps_() { return PropertiesService.getUserProperties(); }
function hpGet_(params, key) {
  const p = hpProps_(), saved = p.getProperty('HP_API'), list = saved ? [saved].concat(HP.APIS.filter(function (u) { return u !== saved; })) : HP.APIS;
  let lastErr = '';
  for (let i = 0; i < list.length; i++) {
    const url = list[i] + '?serviceKey=' + encodeURIComponent(key) + '&' + Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
    let res; try { res = UrlFetchApp.fetch(url, { muteHttpExceptions: true }); } catch (e) { lastErr = e.message; continue; }
    const txt = res.getContentText();
    if (res.getResponseCode() !== 200) { lastErr = 'HTTP ' + res.getResponseCode() + ' ' + txt.slice(0, 120); continue; }
    const x = rtXml_(txt);
    if ((x.code && !/^0+$/.test(x.code)) || (!x.code && /SERVICE_KEY|SERVICE ERROR|returnAuthMsg|Unauthorized|ACCESS DENIED/i.test(txt))) { lastErr = (x.code || '') + ' ' + (x.msg || txt.replace(/<[^>]+>/g, ' ').slice(0, 160)); continue; }
    if (saved !== list[i]) p.setProperty('HP_API', list[i]);
    return x;
  }
  throw new Error('병원정보서비스 연결 실패: ' + lastErr + ' · 공공데이터포털에서 「건강보험심사평가원_병원정보서비스」 활용신청이 승인됐는지 확인해 주세요 (승인 후 1~2시간 걸릴 수 있음)');
}
function hpAll_(params, key, stop) {
  const out = []; let page = 1;
  while (page <= 60) {
    const q = {}; for (const k in params) q[k] = params[k]; q.pageNo = page; q.numOfRows = 1000;
    const x = hpGet_(q, key); x.items.forEach(function (o) { out.push(o); });
    if (stop && stop(out)) break;
    if (!x.items.length || out.length >= x.total || x.items.length < 1000) break;
    page++;
  }
  return out;
}
/* 「서울 강남구 압구정로 123, 3층 301호 (신사동)」 → 층 「3층」 · 「지하1층」 → 「B1」 · 여러 층은 「2·3층」 */
function hpFloor_(addr) {
  const A = String(addr || '').replace(/B층\s*/g, 'B').replace(/\(일부\)|일부/g, ' '), c = A.indexOf(','), par = (/\(([^)]*)\)\s*$/.exec(A) || [])[1] || '';
  const tail = (c >= 0 ? A.slice(c + 1) : A.replace(/^.*?\d+(-\d+)?\s/, ' ')).replace(/\([^)]*\)\s*$/, ' ');
  const pick = function (t) {
    /* 「4,5,6층」「8.9층」 → 각 층 · 「지하1, 4층」 → 지하1층 4층 (「아크힐즈16, 7층」처럼 쉼표 뒤 띄어쓴 숫자는 건물명으로 봄) */
    t = t.replace(/(\d{1,2})[,·.](?=(?:\d{1,2}[,·.])*\d{1,2}\s*층)/g, '$1층 ')
      .replace(/(\d{1,2})((?:\s*,\s*\d{1,2})+)\s*층/g, function (all, f, rest) {   /* 「9, 10층」 → 9층 10층 · 숫자가 커지는 순서일 때만 (「아크힐즈 16, 7층」은 건물명) */
        const n = [+f].concat(rest.split(',').slice(1).map(function (x) { return +x; }));
        for (let k = 1; k < n.length; k++) if (n[k] <= n[k - 1]) return all;
        return n.map(function (x) { return x + '층'; }).join(' ');
      }).replace(/((?:지하|B)\s*\d{1,2})\s*,\s*(?=\d{1,2}\s*층)/gi, '$1층 ');
    const o = [], re = /(지하\s*|B\s*)?(\d{1,2})\s*(?:~\s*(?:지하\s*)?(\d{1,2})\s*)?층/gi; let m;
    while ((m = re.exec(t))) { if (m.index > 0 && /[A-Za-z0-9가-힣]/.test(t[m.index - 1]) && !m[1]) { const pre = t.slice(Math.max(0, m.index - 4), m.index); if (!/[\s,.(]$/.test(pre) && !/층$/.test(pre)) continue; } const b = m[1] ? 'B' : ''; o.push(m[3] ? b + m[2] + '~' + b + m[3] : b + m[2]); }
    return o;
  };
  let out = pick(tail); if (!out.length && par) out = pick(par);
  if (!out.length) {   /* 층이 안 적혀 있으면 호수로 추정: 201호 → 2층 · 1203호 → 12층 · 지하101호/B101호 → B1 (괄호 안 호수도 봄) */
    const h = /(지하\s*|B\s*)?(\d{3,4})(?:-\d+)?\s*(?:[,~]\s*B?\d{3,4}(?:-\d+)?\s*)*호/i.exec(tail + ' ' + par) || /(?:^|[\s,])(B)(\d{3,4})(?=[\s,)]|$)/i.exec(tail + ' ' + par);
    if (h) { const f = Math.floor(+h[2] / 100); if (f >= 1 && f <= 60) out.push((h[1] ? 'B' : '') + f); }
  }
  if (!out.length && /지하/.test(tail)) out.push('B1');
  const u = out.filter(function (x, i) { return out.indexOf(x) === i; });
  return u.length ? u.join('·') + (/^B/.test(u[u.length - 1]) ? '' : '층') : '';
}
/* 주소에서 건물명: 「…로 615, 석탑프라자 201호 (개포동)」 → 석탑프라자 · 「…로 14, 3층 (개포동, 개포자이 프레지던스)」 → 개포자이 프레지던스 */
function hpTxt_(t) { return String(t || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'"); }
function hpBld_(addr) {
  const a = String(addr || ''), c = a.indexOf(','); if (c < 0) return '';
  const par = (/\(([^)]*)\)\s*$/.exec(a) || [])[1] || '', tail = a.slice(c + 1).replace(/\([^)]*\)\s*$/, '');
  const strip = function (t) {   /* 층·호수·숫자 목록을 먼저 지우고 (쉼표로 나뉜 「지하1,2,3층」도 한 번에) */
    return t.replace(/\(일부\)/g, ' ').replace(/B층/g, ' ')
      .replace(/(지하|B)?\s*\d+\s*(?:[~.,]\s*(?:지하|B)?\s*\d+\s*)*층(\s*일부)?/gi, ' ')
      .replace(/(?:[A-Za-z]?\d+(?:-[A-Za-z0-9]+)*[가-힣]?\s*(?:[,.~∼～]\s*)?)+\s*호호?/g, ' ')
      .replace(/[A-Za-z]?\d+\s*[~∼～]\s*[A-Za-z]?\d+/g, ' ').replace(/일부|전체|및|지하/g, ' ');
  };
  const fin = function (t) { return t.replace(/(^|\s)[A-Za-z]?\d+(?:-\d+)*(?=\s|$)/g, ' ').replace(/[~.·()]+/g, ' ').replace(/\s+/g, ' ').replace(/\s+[A-Za-z]$/, '').trim(); };
  const ok = function (t) { return /[가-힣A-Za-z]{2,}/.test(t) && !/^[가-힣0-9]+동$/.test(t); };
  const cand = strip(tail).split(',').map(fin).filter(ok);
  if (cand.length) return cand[0];
  const pp = strip(par).split(',').map(fin).filter(ok);
  return pp[0] || '';
}
function hpCollect_() {
  const key = rtKey_(); if (!key) throw new Error('공공데이터포털 인증키(BLD_KEY)가 없습니다');
  const p = hpProps_();
  let codes = {}; try { codes = JSON.parse(p.getProperty('HP_SGGU') || '{}'); } catch (e) { codes = {}; }
  if (!HP.GU.every(function (g) { return codes[g]; })) {   // 구 코드(심평원 시군구코드)를 서울 자료에서 찾아 기억
    hpAll_({ sidoCd: HP.SIDO }, key, function (L) { L.forEach(function (o) { const n = rtPick_(o, ['sgguCdNm']), c = rtPick_(o, ['sgguCd']); if (n && c && HP.GU.some(function (g) { return n.indexOf(g) >= 0; })) codes[n.replace(/^서울\s*/, '')] = c; }); return HP.GU.every(function (g) { return codes[g]; }); });
    if (!HP.GU.every(function (g) { return codes[g]; })) throw new Error('강남구·서초구 시군구코드를 찾지 못했습니다');
    p.setProperty('HP_SGGU', JSON.stringify(codes));
  }
  const today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), got = {};
  HP.GU.forEach(function (gu) {
    hpAll_({ sidoCd: HP.SIDO, sgguCd: codes[gu] }, key).forEach(function (o) {
      const yk = rtPick_(o, ['ykiho']); if (!yk) return;
      const addr = hpTxt_(rtPick_(o, ['addr'])), est = rtPick_(o, ['estbDd']);
      got[yk] = [yk, hpTxt_(rtPick_(o, ['yadmNm'])), rtPick_(o, ['clCdNm']), gu, rtPick_(o, ['emdongNm']), addr, hpFloor_(addr), rtPick_(o, ['telno']),
        est ? est.replace(/^(\d{4})(\d{2})(\d{2}).*$/, '$1-$2-$3') : '', rtPick_(o, ['drTotCnt']), rtPick_(o, ['XPos', 'xPos']), rtPick_(o, ['YPos', 'yPos']), rtPick_(o, ['hospUrl']), hpBld_(addr)];
    });
  });
  if (Object.keys(got).length < 100) throw new Error('받은 병의원이 너무 적습니다 (' + Object.keys(got).length + '곳) — 기존 자료를 그대로 둡니다');
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = rtSheet_(ss, HP.SHEET, HP.HEAD), N = hpCols_(sh, HP.HEAD);   /* 뒤에 새 칸이 생기면 칸·제목 줄 맞춤 */
  const last = sh.getLastRow(), cur = last > 1 ? sh.getRange(2, 1, last - 1, N).getDisplayValues() : [], seen = {};
  let added = 0, gone = 0;
  cur.forEach(function (r) {
    const g = got[r[0]];
    if (g) { for (let i = 0; i < 13; i++) r[i] = g[i]; r[14] = today; r[15] = '운영'; r[16] = g[13]; seen[r[0]] = 1; }
    else if (r[15] === '운영') { r[15] = '목록에서 빠짐 ' + today; gone++; }
  });
  Object.keys(got).forEach(function (yk) { if (seen[yk]) return; const g = got[yk].slice(0, 13); g.push(today, today, '운영', got[yk][13]); cur.push(g); added++; });
  cur.forEach(function (r) { while (r.length < N) r.push(''); });
  moisApplyRows_(cur);

  cur.sort(function (a, b) { return (a[15] === '운영' ? 0 : 1) - (b[15] === '운영' ? 0 : 1) || (a[3] + a[4] + a[1] < b[3] + b[4] + b[1] ? -1 : 1); });
  if (cur.length) { const rg = sh.getRange(2, 1, cur.length, N); rg.setNumberFormat('@'); rg.setValues(cur); }
  try { CacheService.getScriptCache().removeAll(['mgc_n']); } catch (e) { }
  return { live: Object.keys(got).length, added: added, gone: gone };
}
/* 매니저 모드용: 운영 중 + 최근 180일 안에 빠진 병의원 (가벼운 배열) */
function hpFeed_() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = ss.getSheetByName(HP.SHEET);
  if (!sh || sh.getLastRow() < 2) return { ok: true, updated: '', cols: [], rows: [] };
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, Math.min(HP.HEAD.length, sh.getMaxColumns())).getDisplayValues(), lim = Utilities.formatDate(new Date(Date.now() - 180 * 864e5), 'Asia/Seoul', 'yyyy-MM-dd');
  const rows = []; let upd = '';
  v.forEach(function (r) {
    const live = r[15] === '운영', gd = (/(\d{4}-\d{2}-\d{2})/.exec(r[15]) || [])[1] || '';
    if (!live && !(gd && gd >= lim)) return; if (r[14] > upd) upd = r[14];
    const x = +r[10], y = +r[11]; if (!x || !y) return;
    rows.push([r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], +r[9] || 0, Math.round(y * 1e6) / 1e6, Math.round(x * 1e6) / 1e6, r[12], live ? '' : gd, r[13], r[16] || '', +r[20] > 0 ? +r[20] : +r[17] || 0, r[19] || '', +r[20] > 0 ? '직접' : '', r[21] || '']);
  });
  const xs = ss.getSheetByName(HPX.SHEET), xr = xs && xs.getLastRow() > 1 ? xs.getRange(2, 1, xs.getLastRow() - 1, Math.min(HPX.HEAD.length, xs.getMaxColumns())).getDisplayValues().filter(function (r) { return +r[11] && +r[12]; }) : [];
  return { ok: true, updated: upd, cols: ['이름', '종별', '구', '동', '주소', '층', '전화', '개설일', '의사수', 'lat', 'lng', '홈페이지', '빠진날', '처음확인', '건물명', '신고면적', '진료과목', '면적출처', '지번'], rows: rows,
    closed: { cols: ['이름', '종별', '구', '동', '주소', '층', '신고면적', '진료과목', '인허가일', '폐업일', '상태', 'lat', 'lng', '건물명', '지번'], rows: xr.map(function (r) { return [r[0], r[1], r[2], r[3], r[4], r[5], +r[6] || 0, r[7], r[8], r[9], r[10], +r[11], +r[12], r[13], r[14] || '']; }) } };
}
/* 병의원 행(cur)에 행안부 신고 면적·인허가일·진료과목을 붙이고, 최근 폐업 탭을 새로 씀 (원본 탭 기준 · 받기 없음) */
function moisApplyRows_(cur) {
  try {
    const mo = moisIndex_(), dl = [], dn = [];
    if (mo.n) cur.forEach(function (r) { while (r.length < HP.HEAD.length) r.push(''); const m = mo.find(r[1], r[5], r[3]); if (!m) return; r[17] = m.area ? String(m.area) : ''; r[18] = m.ymd || ''; r[19] = m.sbj || ''; if (m.lot) r[21] = m.lot;
      const ll = r[15] === '운영' && moisLL_(m.x, m.y), hy = +r[11], hx = +r[10]; if (ll && hy && hx && Math.abs(ll.lat - hy) < 0.01 && Math.abs(ll.lng - hx) < 0.01) { dl.push(hy - ll.lat); dn.push(hx - ll.lng); } });
    /* 지번: 행안부에서 못 찾은 병의원은 같은 도로명주소(같은 건물) 병의원의 지번을 씀 */
    const rl = {}; cur.forEach(function (r) { if (r[21]) { const k = moisRoad_(r[5]); (rl[k] = rl[k] || {})[r[21]] = 1; } });
    cur.forEach(function (r) { if (!r[21]) { const L = rl[moisRoad_(r[5])]; if (L) r[21] = Object.keys(L).join(', '); } });
    if (mo.n) hpClosed_(mo.closed, cur, dl, dn);
  } catch (e) { Logger.log('행안부 인허가 면적 붙이기 실패: %s', e.message); }
}
function moisApply_() {
  const sh = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(HP.SHEET); if (!sh || sh.getLastRow() < 2) return 0;
  const N = hpCols_(sh, HP.HEAD), cur = sh.getRange(2, 1, sh.getLastRow() - 1, N).getDisplayValues();
  moisApplyRows_(cur);
  const rg = sh.getRange(2, 18, cur.length, 3); rg.setNumberFormat('@'); rg.setValues(cur.map(function (r) { return [r[17], r[18], r[19]]; }));
  const rj = sh.getRange(2, 22, cur.length, 1); rj.setNumberFormat('@'); rj.setValues(cur.map(function (r) { return [r[21] || '']; }));
  try { CacheService.getScriptCache().removeAll(['mgc_n']); } catch (e) { }
  return cur.filter(function (r) { return r[15] === '운영' && +r[17] > 0; }).length;
}
/* 최근 1년 폐업·휴업 병의원 (행안부) → 「병의원 폐업(행안부)」 탭. 위치는 ① 같은 도로명주소의 운영 병의원 좌표 ② 행안부 좌표(심평원 좌표와 비교해 보정) */
const HPX = { SHEET: '병의원 폐업(행안부)', HEAD: ['이름', '종별', '구', '동', '도로명주소', '층', '신고면적', '진료과목', '인허가일', '폐업일', '상태', '위도', '경도', '건물명', '지번'] };
function hpClosed_(list, cur, dl, dn) {
  const med = function (a) { if (!a.length) return 0; const b = a.slice().sort(function (p, q) { return p - q; }); return b[Math.floor(b.length / 2)]; };
  const cLat = med(dl), cLng = med(dn), bk = {}, live = {};
  cur.forEach(function (r) { if (r[15] === '운영') live[moisNorm_(r[1])] = moisRoad_(r[5]); });
  cur.forEach(function (r) { if (r[15] === '운영' && +r[11] && +r[10]) bk[moisRoad_(r[5])] = bk[moisRoad_(r[5])] || [+r[11], +r[10], r[16] || '']; });
  const rows = [];
  list.forEach(function (c) {
    const k = moisRoad_(c.road); let la = 0, ln = 0, bn = '';
    if (bk[k]) { la = bk[k][0]; ln = bk[k][1]; bn = bk[k][2]; } else { const ll = moisLL_(c.x, c.y); if (ll) { la = ll.lat + cLat; ln = ll.lng + cLng; } }
    if (!la) return;
    const dong = (/\(([가-힣0-9]+동)[,)]/.exec(c.road) || [])[1] || (/\s([가-힣0-9]+동)\s/.exec(c.lot) || [])[1] || '';
    rows.push([c.nm, c.kind, c.gu, dong, c.road || c.lot, hpFloor_(c.road || c.lot), c.area ? String(c.area) : '', c.sbj, c.lic, c.d, live[moisNorm_(c.nm)] && live[moisNorm_(c.nm)] !== k ? c.st + '(이전)' : c.st, String(Math.round(la * 1e6) / 1e6), String(Math.round(ln * 1e6) / 1e6), bn || hpBld_(c.road), moisLot_(c.lot)]);
  });
  rows.sort(function (a, b) { return a[9] < b[9] ? 1 : -1; });
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = rtSheet_(ss, HPX.SHEET, HPX.HEAD); hpCols_(sh, HPX.HEAD);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, HPX.HEAD.length).clearContent();
  if (rows.length) { const rg = sh.getRange(2, 1, rows.length, HPX.HEAD.length); rg.setNumberFormat('@'); rg.setValues(rows); }
  Logger.log('최근 1년 폐업·휴업 병의원 %s곳 (좌표 보정: 위도 %s · 경도 %s, 비교 %s곳)', String(rows.length), cLat.toFixed(6), cLng.toFixed(6), String(dl.length));
  return rows.length;
}
/* Apps Script 편집기에서 한 번 실행: 받아 둔 행안부 자료로 병의원마다 「지번」을 채움 (병의원 지도에서 매물을 번지로 정확히 붙이는 데 씀 · 이후는 자동) */
function setupClinicLots() {
  try {
    const n = moisApply_(), sh = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(HP.SHEET);
    const v = sh.getRange(2, 1, sh.getLastRow() - 1, hpCols_(sh, HP.HEAD)).getDisplayValues().filter(function (x) { return x[15] === '운영'; });
    Logger.log('✅ 운영 병의원 %s곳 중 지번을 붙인 곳 %s곳 (신고 면적 %s곳). 병의원 지도를 새로고침하면 번지로 매물을 붙입니다.', String(v.length), String(v.filter(function (x) { return String(x[21]).trim(); }).length), String(n));
  } catch (e) { Logger.log('❌ %s', e.message); }
}
/* 처음 한 번 Apps Script 편집기에서 실행: 연결 시험 + 첫 자료 받기 (이후는 rtAuto가 매일 새벽 자동) */
function setupClinics() {
  try { const h = hpCollect_(); hpProps_().setProperty('HP_LAST', Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'));
    Logger.log('✅ 「%s」 탭: 운영 병의원 %s곳 (새로 %s · 빠짐 %s). 이후 매일 새벽 자동 갱신됩니다. 시군구코드: %s', HP.SHEET, h.live, h.added, h.gone, hpProps_().getProperty('HP_SGGU')); }
  catch (e) { Logger.log('❌ %s', e.message); }
}

/* 병의원 건물 상세: 「서울특별시 강남구 압구정로 162」 → 네이버 주소검색으로 지번 → 건축물대장(표제부·층별) — 6시간 기억 */
function hpBldInfo_(road, jbIn) {
  road = String(road || '').replace(/\s+/g, ' ').trim(); jbIn = String(jbIn || '').replace(/\s+/g, ' ').trim(); if (!/[가-힣]/.test(road + jbIn)) return { ok: false, error: '주소 없음' };
  const cache = CacheService.getScriptCache(), ck = 'cb1_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, road + '|' + jbIn, Utilities.Charset.UTF_8)).slice(0, 22);
  const hit = cache.get(ck); if (hit) return JSON.parse(hit);
  const secret = PropertiesService.getScriptProperties().getProperty('NAVER_SECRET');
  let jibun = /[가-힣]+구\s+[가-힣0-9]+(?:동|가|로)\s+(?:산\s*)?\d+/.test(jbIn) ? jbIn : '', lat = 0, lng = 0;   /* 화면(네이버 지도)에서 찾은 지번이 오면 그대로 씀 */
  if (!jibun && secret) ['https://maps.apigw.ntruss.com/map-geocode/v2/geocode', 'https://naveropenapi.apigw.ntruss.com/map-geocode/v2/geocode'].some(function (h) {
    try {
      const r = UrlFetchApp.fetch(h + '?query=' + encodeURIComponent(road), { muteHttpExceptions: true, headers: { 'x-ncp-apigw-api-key-id': CONFIG.NAVER_KEY_ID, 'x-ncp-apigw-api-key': secret, 'Accept': 'application/json' } });
      if (r.getResponseCode() !== 200) return false;
      const a = (JSON.parse(r.getContentText()).addresses || [])[0]; if (!a) return true;
      jibun = a.jibunAddress || ''; lat = +a.y; lng = +a.x; return true;
    } catch (e) { return false; }
  });
  const m = /([가-힣]+구)\s+([가-힣0-9]+(?:동|가|로))\s+(산\s*)?(\d+(?:-\d+)?)/.exec(jibun);
  if (!m) { const out0 = { ok: true, road: road, jibun: jibun, none: 1 }; try { cache.put(ck, JSON.stringify(out0), 3600); } catch (e) { } return out0; }
  const gu = m[1], dong = m[2], jb = (m[3] ? '산' : '') + m[4], key = rtKey_();
  /* 받아 둔 대장(다움 매물·공클 건물 저장소)을 먼저 쓰고, 없으면 건축HUB 조회 (일시 장애면 2번 더) */
  let b = null; const ss0 = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  for (let t = 0; t < 3; t++) {   /* gsBldGet_: 받아 둔 대장 → 없으면 조회 후 「건축물대장(공클)」 탭에 보관 (다음부터 바로) */
    if (t) Utilities.sleep(1500);
    let g = null; try { g = gsBldGet_(ss0, gu, dong, jb, !!key); } catch (e) { g = { error: String(e.message || e) }; }
    if (g && !g.error) { b = g.v || { none: true }; break; }
    b = g && g.v ? g.v : { error: (g && g.error) || '조회 실패' }; if (g && g.v) break;
  }
  const out = { ok: true, road: road, jibun: gu + ' ' + dong + ' ' + jb, gu: gu, dong: dong, jb: jb, lat: lat, lng: lng,
    b: b && !b.error ? { floors: b.floors || '', approval: b.approval || '', usage: b.usage || '', structure: b.structure || '', elev: b.elev || 0, park: b.park || 0, totArea: b.totArea || 0, reg: b.reg || null } : null,
    err: b && b.error ? String(b.error) : '', none: b && b.none ? 1 : 0 };
  try { if (!out.err) cache.put(ck, JSON.stringify(out), out.b && out.b.reg ? 21600 : 1800); } catch (e) { }   /* 조회 실패는 기억하지 않음 → 「다시 불러오기」로 바로 재시도 */
  return out;
}

/* ===== 행안부 인허가(건강_의원·건강_병원): 개설신고 총면적 =====
   End Point: https://apis.data.go.kr/1741000/clinics/info (병원: /hospitals/info) · 개방자치단체코드 강남구 3220000 · 서초구 3210000 */
const MOIS = { URLS: ['https://apis.data.go.kr/1741000/clinics/info', 'https://apis.data.go.kr/1741000/hospitals/info'], GU: { '강남구': '3220000', '서초구': '3210000' } };
function moisItems_(j) {   /* 응답 JSON 안에서 항목 배열을 찾아 꺼냄 (구조가 달라도) */
  let best = [];
  (function walk(o, d) { if (!o || d > 6) return; if (Array.isArray(o)) { if (o.length && typeof o[0] === 'object' && o.length > best.length) best = o; o.forEach(function (x) { walk(x, d + 1); }); return; } if (typeof o === 'object') Object.keys(o).forEach(function (k) { walk(o[k], d + 1); }); })(j, 0);
  return best;
}
function moisUrl_(url, code, page, key) { return url + '?serviceKey=' + encodeURIComponent(key) + '&pageNo=' + page + '&numOfRows=100&returnType=json&' + encodeURIComponent('cond[OPN_ATMY_GRP_CD::EQ]') + '=' + code; }
function moisParse_(r) {
  const t = r.getContentText();
  if (r.getResponseCode() !== 200) throw new Error('HTTP ' + r.getResponseCode() + ' ' + t.slice(0, 160));
  let j; try { j = JSON.parse(t); } catch (e) { throw new Error('응답 형식 ' + t.replace(/<[^>]+>/g, ' ').slice(0, 160)); }
  const tot = +(JSON.stringify(j).match(/"totalCount"\s*:\s*"?(\d+)/i) || [])[1] || 0;
  return { items: moisItems_(j), total: tot };
}
function moisPage_(url, code, page, key) {   /* 공공데이터포털이 잠깐 응답을 못 할 때(504 등) 최대 4번까지 다시 시도 */
  let last;
  for (let t = 0; t < 4; t++) {
    try { return moisParse_(UrlFetchApp.fetch(moisUrl_(url, code, page, key), { muteHttpExceptions: true })); }
    catch (e) { last = e; if (!/HTTP 5\d\d|TIMEOUT|응답 형식/i.test(e.message)) throw e; Utilities.sleep(2000 * (t + 1)); }
  }
  throw last;
}
function moisKey_(o, re) { const k = Object.keys(o).filter(function (x) { return re.test(x); }); return k.length ? k[0] : ''; }
function moisNorm_(s) { return String(s || '').replace(/&amp;/g, '&').replace(/\([^)]*\)|\s|주식회사|의료법인|재단법인|사단법인/g, '').toLowerCase(); }
function moisRoad_(a) { return String(a || '').split(',')[0].replace(/\([^)]*\)/g, '').replace(/^서울(특별시)?\s*/, '').replace(/\s+/g, ''); }
/* 행안부 자료 받기는 시간이 길어(6분 제한) 나눠서 받음: 원본 탭에 쌓고, 끝나면 병의원 탭에 붙임. 진행 상황은 MO_JOB에 기억 → rtAuto(10분마다)가 이어서 */
const MOR = { SHEET: '행안부 인허가(원본)', HEAD: ['구', '사업장명', '도로명주소', '지번주소', '총면적', '진료과목', '인허가일', '폐업일', '휴업시작일', '영업상태', '상세상태', '업태', 'X', 'Y'] };
function moisRow_(o, gu) {
  const g = function (k) { return o[k] == null ? '' : String(o[k]); };
  return [gu, g('BPLC_NM'), g('ROAD_NM_ADDR'), g('LOTNO_ADDR'), g('GFA'), g('MDEXM_SBJCT_CN_NM'), g('LCPMT_YMD'), g('CLSBIZ_YMD'), g('TCBIZ_BGNG_YMD'), g('SALS_STTS_NM'), g('DTL_SALS_STTS_NM'), g('BZSTAT_SE_NM'), g('CRD_INFO_X'), g('CRD_INFO_Y')];
}
/* budgetMs 동안 이어서 받음. 다 받으면 { done: true } */
function moisStep_(key, budgetMs) {
  const t0 = Date.now(), P = hpProps_(), segs = [];
  MOIS.URLS.forEach(function (u, ui) { Object.keys(MOIS.GU).forEach(function (gu) { segs.push([ui, gu]); }); });
  let job = null; try { job = JSON.parse(P.getProperty('MO_JOB') || 'null'); } catch (e) { job = null; }
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), sh = rtSheet_(ss, MOR.SHEET, MOR.HEAD);
  if (!job) { job = { s: 0, p: 1, pages: 0, n: 0 }; if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, MOR.HEAD.length).clearContent(); }
  const put = function (rows) { if (!rows.length) return; const r0 = sh.getLastRow() + 1; const rg = sh.getRange(r0, 1, rows.length, MOR.HEAD.length); rg.setNumberFormat('@'); rg.setValues(rows); job.n += rows.length; };
  while (job.s < segs.length && Date.now() - t0 < budgetMs) {
    const url = MOIS.URLS[segs[job.s][0]], gu = segs[job.s][1], code = MOIS.GU[gu], rows = [];
    if (job.p === 1) {
      let f;
      try { f = moisPage_(url, code, 1, key); }
      catch (e) {   /* 일시 장애(5xx)는 다음에 다시, 그 밖의 오류(미승인·주소 오류 등)는 이 구간만 건너뛰고 기록 */
        if (/HTTP 5\d\d|TIMEOUT/i.test(e.message)) throw e;
        Logger.log('행안부 %s %s 건너뜀: %s', url.split('/').pop() === 'info' ? url.split('/').slice(-2)[0] : url, gu, e.message); job.skip = (job.skip || []).concat([url.split('/').slice(-2)[0] + ' ' + gu]); job.s++; P.setProperty('MO_JOB', JSON.stringify(job)); continue;
      }
      job.pages = Math.min(150, Math.ceil((f.total || 0) / 100)); f.items.forEach(function (o) { rows.push(moisRow_(o, gu)); }); job.p = 2;
    }
    while (job.p <= job.pages && Date.now() - t0 < budgetMs) {
      const reqs = [], from = job.p; for (let q = from; q < from + 8 && q <= job.pages; q++) reqs.push({ url: moisUrl_(url, code, q, key), muteHttpExceptions: true });
      const res = UrlFetchApp.fetchAll(reqs); let ok = 0, stop = false;
      for (let i = 0; i < res.length; i++) {   /* 순서대로 담고, 실패한 페이지는 한 번만 다시 받아 봄 → 그래도 안 되면 거기서 멈추고 다음 실행이 그 페이지부터 */
        let x = null; try { x = moisParse_(res[i]); } catch (e) { if (Date.now() - t0 < budgetMs) { try { x = moisParse_(UrlFetchApp.fetch(reqs[i].url, { muteHttpExceptions: true })); } catch (e2) { x = null; } } }
        if (!x) { stop = true; break; }
        x.items.forEach(function (o) { rows.push(moisRow_(o, gu)); }); ok++;
      }
      job.p = from + ok;
      if (stop) break;
    }
    put(rows);
    if (job.p > job.pages) { job.s++; job.p = 1; job.pages = 0; }
    P.setProperty('MO_JOB', JSON.stringify(job));
    if (job.p > 1 && job.p <= job.pages && Date.now() - t0 < budgetMs) break;   /* 실패로 멈춘 경우: 이번 실행은 여기까지 */
  }
  if (job.s < segs.length) return { done: false, n: job.n, seg: job.s, segs: segs.length };
  P.deleteProperty('MO_JOB');
  return { done: true, n: job.n };
}
/* 원본 탭 → 짝짓기 색인 */
function moisIndex_() {
  const sh = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(MOR.SHEET);
  const v = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, MOR.HEAD.length).getValues() : [];
  const list = v.map(function (r) { return { __gu: r[0], BPLC_NM: r[1], ROAD_NM_ADDR: r[2], LOTNO_ADDR: r[3], GFA: r[4], MDEXM_SBJCT_CN_NM: r[5], LCPMT_YMD: String(r[6]), CLSBIZ_YMD: String(r[7]), TCBIZ_BGNG_YMD: String(r[8]), SALS_STTS_NM: r[9], DTL_SALS_STTS_NM: r[10], BZSTAT_SE_NM: r[11], CRD_INFO_X: r[12], CRD_INFO_Y: r[13] }; });
  if (!list.length) return { n: 0, closed: [], find: function () { return null; } };
  const s0 = list[0], kNm = moisKey_(s0, /^(BPLC_NM|BSSH_NM|INST_NM|FCLTY_NM)$/i) || moisKey_(s0, /BPLC.*NM|BSSH.*NM|사업장명/i),
    kRoad = moisKey_(s0, /^ROAD_NM_ADDR$/i) || moisKey_(s0, /RDNWHL|ROAD.*ADDR/), kLot = moisKey_(s0, /^LOTNO_ADDR$/i), kArea = moisKey_(s0, /^GFA$/i) || moisKey_(s0, /TOT.*AREA|AREA|_AR$|GFA/i),
    kSt = moisKey_(s0, /^SALS_STTS_NM$/i) || moisKey_(s0, /STTS_NM/), kDt = moisKey_(s0, /^DTL_SALS_STTS_NM$/i), kYmd = moisKey_(s0, /^LCPMT_YMD$/i) || moisKey_(s0, /APV.*YMD/),
    kCls = moisKey_(s0, /^CLSBIZ_YMD$/i), kTcb = moisKey_(s0, /^TCBIZ_BGNG_YMD$/i), kKind = moisKey_(s0, /^BZSTAT_SE_NM$/i), kX = moisKey_(s0, /^CRD_INFO_X$/i), kY = moisKey_(s0, /^CRD_INFO_Y$/i),
    kSbj = moisKey_(s0, /^MDEXM_SBJCT_CN_NM$/i) || moisKey_(s0, /SBJCT.*NM/i);
  const ymd = function (t) { return String(t || '').replace(/^(\d{4})(\d{2})(\d{2}).*$/, '$1-$2-$3').slice(0, 10); };
  const sbjOf = function (o) { return kSbj ? String(o[kSbj] || '').split(/[\s,，·\/]+/).map(function (x) { return x.trim(); }).filter(function (x, i, l) { return x && l.indexOf(x) === i; }).join(', ') : ''; };
  const lim = Utilities.formatDate(new Date(Date.now() - 366 * 864e5), 'Asia/Seoul', 'yyyy-MM-dd');
  const by = {}, byNm = {}, byRoad = {}, closed = [];
  list.forEach(function (o) {
    const st = String(o[kSt] || '') + ' ' + String(o[kDt] || ''), nm0 = String(o[kNm] || '').trim();
    const v = { area: parseFloat(String(o[kArea] || '').replace(/,/g, '')) || 0, ymd: ymd(o[kYmd]), sbj: sbjOf(o), x: +o[kX] || 0, y: +o[kY] || 0, lot: kLot ? moisLot_(o[kLot]) : '' };
    if (/폐업|취소|말소|휴업/.test(st)) {   /* 최근 1년 안에 폐업·휴업한 곳 → 「최근 폐업」 */
      const hu = /휴업/.test(st) && !/폐업/.test(st), d = ymd(hu ? o[kTcb] : o[kCls]);
      if (nm0 && d && d >= lim && !/취소|말소/.test(st)) closed.push({ nm: nm0, kind: String(o[kKind] || ''), gu: o.__gu, road: String(o[kRoad] || '').trim(), lot: String(o[kLot] || '').trim(), area: v.area, sbj: v.sbj, lic: v.ymd, d: d, st: hu ? '휴업' : '폐업', x: v.x, y: v.y });
      return;
    }
    const nm = moisNorm_(nm0), rd = moisRoad_(o[kRoad]);
    if (!nm) return; v.nmN = nm; v.road = String(o[kRoad] || ''); by[nm + '|' + rd] = v; (byNm[nm + '|' + o.__gu] = byNm[nm + '|' + o.__gu] || []).push(v); (byRoad[rd] = byRoad[rd] || []).push(v);
  });
  const big = function (t) { const r = {}; for (let i = 0; i < t.length - 1; i++) r[t.substr(i, 2)] = 1; return r; };
  const sim = function (a, b) { a = a.replace(/의원$|병원$/, ''); b = b.replace(/의원$|병원$/, ''); if (!a || !b) return 0; if (a.indexOf(b) >= 0 || b.indexOf(a) >= 0) return 0.9; const A = big(a), B = big(b), na = Object.keys(A).length, nb = Object.keys(B).length; let c = 0; Object.keys(A).forEach(function (k) { if (B[k]) c++; }); return na + nb ? 2 * c / (na + nb) : 0; };
  return { n: list.length, closed: closed, keys: { nm: kNm, road: kRoad, area: kArea, st: kSt, ymd: kYmd, sbj: kSbj, cls: kCls, x: kX },
    find: function (name, addr, gu) {
      const nm = moisNorm_(name), rd = moisRoad_(addr); const a = by[nm + '|' + rd]; if (a) return a;
      const b = byNm[nm + '|' + gu]; if (b && b.length === 1) return b[0];
      /* 상호 표기가 조금 다른 곳: 같은 도로명주소 안에서 이름이 가장 비슷한 곳 (부속의원·법인명·띄어쓰기 차이 등) */
      const c = (byRoad[rd] || []).map(function (v) { return { v: v, s: sim(nm.replace(/^\(?주\)?|부속/g, ''), v.nmN.replace(/^\(?주\)?|부속/g, '')) }; }).sort(function (p, q) { return q.s - p.s; });
      if (c.length && c[0].s >= 0.5 && (c.length === 1 || c[0].s - c[1].s >= 0.15)) return c[0].v;
      return null;
    } };
}
/* 행안부 좌표(중부원점 TM, Bessel) → 위도·경도(WGS84). 남은 오차는 심평원 좌표와 짝지은 곳들로 보정 */
function moisLL_(x, y) {
  if (!(x > 100000 && y > 300000)) return null;
  const a = 6377397.155, f = 1 / 299.1528128, e2 = 2 * f - f * f, k0 = 1, lat0 = 38 * Math.PI / 180, lon0 = (127 + 10.405 / 3600) * Math.PI / 180, FE = 200000, FN = 500000;
  const M = function (p) { return a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256) * p - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 * e2 * e2 / 1024) * Math.sin(2 * p) + (15 * e2 * e2 / 256 + 45 * e2 * e2 * e2 / 1024) * Math.sin(4 * p) - (35 * e2 * e2 * e2 / 3072) * Math.sin(6 * p)); };
  const m = M(lat0) + (y - FN) / k0, mu = m / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256)), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const p1 = mu + (3 * e1 / 2 - 27 * Math.pow(e1, 3) / 32) * Math.sin(2 * mu) + (21 * e1 * e1 / 16 - 55 * Math.pow(e1, 4) / 32) * Math.sin(4 * mu) + (151 * Math.pow(e1, 3) / 96) * Math.sin(6 * mu) + (1097 * Math.pow(e1, 4) / 512) * Math.sin(8 * mu);
  const ep2 = e2 / (1 - e2), C1 = ep2 * Math.cos(p1) * Math.cos(p1), T1 = Math.tan(p1) * Math.tan(p1), N1 = a / Math.sqrt(1 - e2 * Math.sin(p1) * Math.sin(p1)), R1 = a * (1 - e2) / Math.pow(1 - e2 * Math.sin(p1) * Math.sin(p1), 1.5), D = (x - FE) / (N1 * k0);
  const lat = p1 - (N1 * Math.tan(p1) / R1) * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * Math.pow(D, 4) / 24 + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * Math.pow(D, 6) / 720);
  const lon = lon0 + (D - (1 + 2 * T1 + C1) * Math.pow(D, 3) / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * Math.pow(D, 5) / 120) / Math.cos(p1);
  /* Bessel → WGS84 (3변수 이동) */
  const Nn = a / Math.sqrt(1 - e2 * Math.sin(lat) * Math.sin(lat)), X = Nn * Math.cos(lat) * Math.cos(lon) - 146.43, Y = Nn * Math.cos(lat) * Math.sin(lon) + 507.89, Z = Nn * (1 - e2) * Math.sin(lat) + 681.46;
  const A = 6378137, F = 1 / 298.257223563, E2 = 2 * F - F * F, pp = Math.sqrt(X * X + Y * Y); let la = Math.atan2(Z, pp * (1 - E2));
  for (let i = 0; i < 5; i++) { const Nw = A / Math.sqrt(1 - E2 * Math.sin(la) * Math.sin(la)); la = Math.atan2(Z + E2 * Nw * Math.sin(la), pp); }
  return { lat: la * 180 / Math.PI, lng: Math.atan2(Y, X) * 180 / Math.PI };
}
/* Apps Script 편집기에서 한 번 실행: 행안부 의원 API 연결 시험 (항목 이름 확인) → 이어서 병의원 전체 갱신 */
function moisRun_(budgetMs) {   /* 받기 → 다 받았으면 붙이기. 남은 일은 다음 실행(rtAuto 10분마다)이 이어서 */
  const t0 = Date.now(), P = hpProps_(), today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), key = rtKey_();
  if (P.getProperty('MO_READY') !== '1') { const st = moisStep_(key, budgetMs); if (!st.done) return st; P.setProperty('MO_READY', '1'); }
  if (Date.now() - t0 > budgetMs - 30000 && budgetMs > 60000) return { done: true, n: 0, applyLater: true };
  const applied = moisApply_(); P.deleteProperty('MO_READY'); P.setProperty('MO_DONE', today);
  return { done: true, applied: applied };
}
/* Apps Script 편집기에서 실행: 행안부 의원·병원 자료를 받아(나눠 받음) 병의원 탭에 붙임. 6분 안에 못 끝나면 rtAuto가 10분마다 이어서 마무리 */
function setupClinicArea() {
  const key = rtKey_(); if (!key) { Logger.log('❌ 인증키 없음'); return; }
  try {
    const lk = LockService.getScriptLock(); if (!lk.tryLock(20000)) { Logger.log('⏳ 자동 실행(rtAuto)이 지금 행안부 자료를 받는 중입니다. 잠시 뒤 다시 실행하거나 그대로 두세요.'); return; }
    const r = moisRun_(180000), P = hpProps_(); lk.releaseLock();
    if (!r.done) { let j = {}; try { j = JSON.parse(P.getProperty('MO_JOB') || '{}'); } catch (e) { }
      Logger.log('⏳ 행안부 자료 %s건 받음 (%s/%s 구간). 나머지는 10분마다 자동으로 이어 받고, 다 받으면 병의원 탭에 붙입니다. 바로 마무리하려면 이 함수를 다시 실행하세요.', String(r.n), String((j.s || 0) + 1), String(r.segs)); return; }
    if (r.applyLater) { Logger.log('⏳ 다 받았습니다. 병의원 탭에 붙이는 일은 이 함수를 한 번 더 실행하거나 10분 안에 자동으로 됩니다.'); return; }
    const sh = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(HP.SHEET), v = sh.getRange(2, 1, sh.getLastRow() - 1, hpCols_(sh, HP.HEAD)).getDisplayValues().filter(function (x) { return x[15] === '운영'; });
    Logger.log('✅ 운영 병의원 %s곳 중 신고 면적을 붙인 곳 %s곳 · 진료과목을 붙인 곳 %s곳', String(v.length), String(v.filter(function (x) { return +x[17] > 0; }).length), String(v.filter(function (x) { return String(x[19]).trim(); }).length));
  } catch (e) { Logger.log('❌ 행안부 자료 받기 실패: %s · %s', e.message, /5\d\d|TIMEOUT/i.test(e.message) ? '공공데이터포털 서버가 잠시 응답하지 않습니다. 받은 데까지는 기억해 두었으니 몇 분 뒤 다시 실행하면 이어서 받습니다' : '공공데이터포털 승인 상태를 확인해 주세요'); }
}
