/* =====================================================
   admin.js  ·  우송정보대학 홈페이지 설정 관리
   - 푸터의 [admin] 텍스트 버튼(data-admin-open)을 누르면 로그인 팝업 → 설정 패널
   - config.txt를 읽고 수정한 뒤, 저장하기 또는 다운로드로 반영
   - 사용법: 각 페이지 푸터에 버튼 1개 + </body> 앞에 <script src="admin.js"></script>
   - 아이디: aid / 비밀번호: aid2026  (바꾸려면 아래 PW_HASH를 새 비밀번호의 SHA-256 값으로)
   ===================================================== */
(function () {
'use strict';

var CFG = document.currentScript;
var CONFIG_URL = (CFG && CFG.getAttribute('data-config')) || 'config.txt';
var CONFIG_FETCH_URL = new URL(CONFIG_URL, (CFG && CFG.src) || document.baseURI).href;
var ADMIN_ID = 'aid';
var PW_HASH  = '9b96839d419f03add8ff56ef20c2f8dfa0d8a44f014a957713817de1f1ae2c70';

/* ===== CORE-START ===== */
function sha256hex(str) {
  var K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  var bytes = Array.prototype.slice.call(new TextEncoder().encode(str));
  var bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  var hi = Math.floor(bitLen / 0x100000000), lo = bitLen >>> 0;
  bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255,
             (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
  for (var off = 0; off < bytes.length; off += 64) {
    var w = new Array(64);
    for (var i = 0; i < 16; i++) {
      w[i] = (bytes[off+i*4] << 24) | (bytes[off+i*4+1] << 16) | (bytes[off+i*4+2] << 8) | bytes[off+i*4+3];
    }
    for (i = 16; i < 64; i++) {
      var s0 = rotr(w[i-15], 7) ^ rotr(w[i-15], 18) ^ (w[i-15] >>> 3);
      var s1 = rotr(w[i-2], 17) ^ rotr(w[i-2], 19) ^ (w[i-2] >>> 10);
      w[i] = (w[i-16] + s0 + w[i-7] + s1) | 0;
    }
    var a=H[0], b=H[1], c=H[2], d=H[3], e=H[4], f=H[5], g=H[6], h=H[7];
    for (i = 0; i < 64; i++) {
      var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      var ch = (e & f) ^ (~e & g);
      var t1 = (h + S1 + ch + K[i] + w[i]) | 0;
      var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      var maj = (a & b) ^ (a & c) ^ (b & c);
      var t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0]=(H[0]+a)|0; H[1]=(H[1]+b)|0; H[2]=(H[2]+c)|0; H[3]=(H[3]+d)|0;
    H[4]=(H[4]+e)|0; H[5]=(H[5]+f)|0; H[6]=(H[6]+g)|0; H[7]=(H[7]+h)|0;
  }
  return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
}

function imageRows(prefix) {
  var rows = [];
  for (var i = 1; i <= 3; i++) {
    rows.push({ key: prefix + '_image' + i, type: 'file', label: i + '번 이미지 파일명', group: prefix, idx: i });
    rows.push({ key: prefix + '_board' + i, type: 'board', label: i + '번 연결 게시글 번호', group: prefix, idx: i });
  }
  return rows;
}

var SECTIONS = [
  { title: '1. POPUP · 홈페이지 접속 공지 팝업', rows: [
      { key: 'popup_enabled', type: 'bool', label: '접속 팝업 표시' },
      { key: 'popup_count', type: 'int', label: '팝업 이미지 개수 (1~3)', min: 1, max: 3, countOf: 'popup' },
      { key: 'popup_link_enabled', type: 'bool', label: '게시판 연결' }
    ].concat(imageRows('popup')) },
  { title: '2. NOTICE · 메인 공지사항', rows: [
      { key: 'notice_enabled', type: 'bool', label: '공지사항 표시' },
      { key: 'notice_count', type: 'int', label: '표시 개수 (1~10)', min: 1, max: 10 },
      { key: 'notice_link_enabled', type: 'bool', label: '게시판 연결' }
    ] },
  { title: '3. POPUPZONE · 메인 홍보 배너', rows: [
      { key: 'popupzone_enabled', type: 'bool', label: '홍보 배너 표시' },
      { key: 'popupzone_count', type: 'int', label: '배너 이미지 개수 (1~3)', min: 1, max: 3, countOf: 'popupzone' },
      { key: 'popupzone_link_enabled', type: 'bool', label: '게시판 연결' }
    ].concat(imageRows('popupzone')) },
  { title: '4. SNS 및 홍보영상 링크', rows: [
      { key: 'youtube', type: 'url', label: '유튜브 채널 주소' },
      { key: 'shorts', type: 'url', label: '유튜브 쇼츠 주소' },
      { key: 'insta', type: 'url', label: '인스타그램 주소' }
    ] }
];

function parseConfig(text) {
  var lines = text.replace(/\r\n/g, '\n').split('\n');
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  var vals = {};
  lines.forEach(function (l) {
    if (/^\s*#/.test(l)) return;
    var m = l.match(/^\s*([A-Za-z0-9_]+)\s*=(.*)$/);
    if (m) vals[m[1]] = m[2].trim();
  });
  return { lines: lines, vals: vals };
}

function validateValue(row, raw) {
  switch (row.type) {
    case 'bool': return (raw === 'true' || raw === 'false') ? raw : false;
    case 'int':
      if (!/^\d+$/.test(raw)) return false;
      var n = parseInt(raw, 10);
      return (n >= row.min && n <= row.max) ? String(n) : false;
    case 'file': return (/^[A-Za-z0-9가-힣_\-.]{1,100}$/u.test(raw) && raw.indexOf('..') === -1) ? raw : false;
    case 'board': return /^(\d{1,10}|게시글번호)$/u.test(raw) ? raw : false;
    case 'url':
      if (!/^https?:\/\/[^\s]+$/i.test(raw) || raw.length > 300) return false;
      try { new URL(raw); return raw; } catch (e) { return false; }
  }
  return false;
}

function buildConfig(lines, newVals) {
  var pending = Object.assign({}, newVals), out = [];
  lines.forEach(function (l) {
    var m = l.match(/^\s*([A-Za-z0-9_]+)\s*=/);
    if (m && !/^\s*#/.test(l) && Object.prototype.hasOwnProperty.call(pending, m[1])) {
      out.push(m[1] + '=' + pending[m[1]]);
      delete pending[m[1]];
    } else {
      out.push(l);
    }
  });
  Object.keys(pending).forEach(function (k) { out.push(k + '=' + pending[k]); });
  return out.join('\n') + '\n';
}
/* ===== CORE-END ===== */

/* ---------- 스타일 ---------- */
var CSS = `
button.admin-open,
button.admin-open[data-admin-open]{
  appearance:none!important;
  -webkit-appearance:none!important;
  display:inline!important;
  width:auto!important;
  min-width:0!important;
  height:auto!important;
  min-height:0!important;
  margin-left:2px!important;
  padding:4px 0!important;
  border:0!important;
  border-bottom:1px solid rgba(169,194,222,.45)!important;
  border-radius:0!important;
  outline:0!important;
  background:transparent!important;
  box-shadow:none!important;
  color:#a9c2de!important;
  font:700 11px/1.4 inherit!important;
  letter-spacing:.04em!important;
  cursor:pointer!important;
  opacity:.75;
  vertical-align:middle!important;
}
button.admin-open::before,
button.admin-open::after{content:none!important;display:none!important}
button.admin-open:hover,
button.admin-open:focus,
button.admin-open:focus-visible{
  opacity:1!important;
  color:#fff!important;
  border-radius:0!important;
  outline:0!important;
  box-shadow:none!important;
}

.adm-ov,.adm-ov *{box-sizing:border-box}
.adm-ov{position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(3,9,22,.68);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font-family:Pretendard,"Noto Sans KR","Malgun Gothic",sans-serif;letter-spacing:-.02em;color:#142746;line-height:1.5}
.adm-ov.open{display:flex;animation:admFade .18s ease}
.adm-ov [hidden]{display:none!important}
.adm-ov button{font:inherit}
@keyframes admFade{from{opacity:0}to{opacity:1}}
@keyframes admPop{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}
@keyframes admShake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}

/* 로그인 */
.adm-login{position:relative;width:min(380px,100%);padding:36px 30px 28px;border-radius:24px;color:#e8f1fc;background:linear-gradient(160deg,#142848,#0a162c);border:1px solid rgba(120,190,245,.28);box-shadow:0 30px 80px rgba(0,0,0,.55);animation:admPop .26s ease}
.adm-login.shake{animation:admShake .4s}
.adm-badge{width:56px;height:56px;margin:0 auto 16px;border-radius:50%;display:grid;place-items:center;color:#fff;background:radial-gradient(circle at 30% 25%,#6cbcff,#1769d2);box-shadow:0 10px 28px rgba(23,105,210,.55)}
.adm-badge svg{width:24px;height:24px}
.adm-login h2{margin:0;text-align:center;font-size:21px;font-weight:850}
.adm-login .sub{margin:6px 0 24px;text-align:center;font-size:13px;color:#9db5d1}
.adm-login label{display:block;margin:0 0 6px;font-size:12px;font-weight:700;color:#9db5d1}
.adm-login input{width:100%;height:48px;margin-bottom:14px;padding:0 15px;border-radius:13px;border:1px solid rgba(160,200,240,.25);background:rgba(255,255,255,.06);color:#fff;font-size:15px;outline:0;transition:.15s}
.adm-login input:focus{border-color:#5db4ff;background:rgba(255,255,255,.09);box-shadow:0 0 0 3px rgba(93,180,255,.2)}
.adm-err{min-height:20px;margin:-2px 0 8px;font-size:12.5px;color:#ff918c}
.adm-btn{width:100%;height:50px;border:0;border-radius:13px;color:#fff;font-size:15px;font-weight:800;cursor:pointer;background:linear-gradient(135deg,#2a86ec,#1769d2);box-shadow:0 8px 22px rgba(23,105,210,.45);transition:.15s}
.adm-btn:hover{filter:brightness(1.08);transform:translateY(-1px)}
.adm-close{position:absolute;top:12px;right:12px;width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:#9db5d1;font-size:22px;line-height:1;cursor:pointer}
.adm-close:hover{background:rgba(255,255,255,.08);color:#fff}

/* 관리 패널 */
.adm-panel{width:min(1000px,100%);height:min(88vh,780px);display:grid;grid-template-columns:232px minmax(0,1fr);border-radius:24px;overflow:hidden;background:#f3f6fb;box-shadow:0 30px 90px rgba(0,0,0,.55);animation:admPop .26s ease}
.adm-side{display:flex;flex-direction:column;gap:4px;padding:24px 14px 16px;color:#cfe0f5;background:linear-gradient(180deg,#0f1f3b,#081327)}
.adm-brand{display:flex;align-items:center;gap:11px;padding:0 10px 20px;font-size:15px;font-weight:850;color:#fff}
.adm-brand i{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:15px;background:radial-gradient(circle at 30% 25%,#6cbcff,#1769d2)}
.adm-brand small{display:block;font-size:11px;font-weight:600;color:#7f9bbd}
.adm-nav{display:flex;align-items:center;gap:11px;width:100%;padding:12px;border:0;border-radius:13px;background:transparent;color:#a9c0dc;font-size:14px;font-weight:700;text-align:left;cursor:pointer;transition:.15s}
.adm-nav b{flex:none;width:26px;height:26px;border-radius:9px;display:grid;place-items:center;font-size:12px;background:rgba(255,255,255,.07)}
.adm-nav:hover{background:rgba(255,255,255,.05);color:#fff}
.adm-nav.on{background:rgba(93,180,255,.17);color:#fff}
.adm-nav.on b{background:#1769d2}
.adm-side-bottom{display:grid;gap:8px;margin-top:auto;padding-top:14px;border-top:1px solid rgba(255,255,255,.09)}
.adm-ghost{display:block;padding:11px 12px;border:1px solid rgba(160,200,240,.22);border-radius:12px;background:transparent;color:#b8cde6;font-size:12.5px;font-weight:700;text-align:center;cursor:pointer;transition:.15s}
.adm-ghost:hover{background:rgba(255,255,255,.07);color:#fff}

.adm-main{display:flex;flex-direction:column;min-width:0;min-height:0}
.adm-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:24px 28px 14px}
.adm-head h3{margin:0;font-size:22px;font-weight:850;color:#101d35}
.adm-head p{margin:4px 0 0;font-size:13px;color:#66758b}
.adm-x2{flex:none;width:38px;height:38px;border:0;border-radius:50%;background:#e6edf6;color:#40536e;font-size:22px;line-height:1;cursor:pointer}
.adm-x2:hover{background:#d8e3f1}
.adm-body{flex:1;min-height:0;overflow:auto;padding:4px 28px 22px}
.adm-load{padding:60px 0;text-align:center;color:#7a8aa0;font-size:14px}
.adm-bar{display:flex;align-items:center;gap:14px;padding:14px 28px;background:#fff;border-top:1px solid #e0e8f2}
.adm-st{flex:1;min-width:0;font-size:13px;color:#66758b}
.adm-st.ok{color:#1d7a46}.adm-st.err{color:#c0392b}.adm-st.info{color:#1f5fbf}
.adm-dirty{flex:none;font-size:12px;font-weight:700;color:#d9822b}
.adm-dl{flex:none;height:46px;padding:0 24px;border:0;border-radius:13px;color:#fff;font-size:14.5px;font-weight:800;cursor:pointer;background:linear-gradient(135deg,#2a86ec,#1769d2);box-shadow:0 6px 18px rgba(23,105,210,.35);transition:.15s}
.adm-dl:hover:not(:disabled){filter:brightness(1.08)}
.adm-save{background:linear-gradient(135deg,#168568,#087653);box-shadow:0 6px 18px rgba(8,118,83,.25)}
.adm-dl:disabled{background:#b6c6dc;box-shadow:none;cursor:not-allowed}
#admSave{background:linear-gradient(135deg,#168568,#087653);box-shadow:0 6px 18px rgba(8,118,83,.25)}
#admSave:hover:not(:disabled){filter:brightness(1.08)}

/* 입력 요소 */
.f{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:10px;padding:15px 18px;background:#fff;border:1px solid #e2e9f3;border-radius:15px}
.f-col{flex-direction:column;align-items:stretch;gap:8px}
.f-l{font-size:14px;font-weight:750;color:#1d2f4d}
.in{width:100%;height:44px;padding:0 14px;border:1px solid #d3deec;border-radius:11px;background:#fbfdff;color:#142746;font-size:14px;outline:0;transition:.15s}
.in:focus{border-color:#1769d2;background:#fff;box-shadow:0 0 0 3px rgba(23,105,210,.14)}
.in.bad{border-color:#d93025;box-shadow:0 0 0 3px rgba(217,48,37,.12)}
.sw{position:relative;flex:none;width:50px;height:29px}
.sw input{position:absolute;inset:0;z-index:2;margin:0;opacity:0;cursor:pointer}
.sw i{position:absolute;inset:0;border-radius:99px;background:#c8d3e2;transition:.2s}
.sw i:after{content:"";position:absolute;top:3px;left:3px;width:23px;height:23px;border-radius:50%;background:#fff;box-shadow:0 2px 5px rgba(0,0,0,.25);transition:.2s}
.sw input:checked+i{background:#1769d2}
.sw input:checked+i:after{transform:translateX(21px)}
.sw input:focus-visible+i{outline:2px solid #5db4ff;outline-offset:2px}
.seg,.step{display:flex;align-items:center;gap:3px;padding:4px;border-radius:13px;background:#e8eff8}
.seg button,.step button{height:36px;border:0;border-radius:10px;font-weight:800;cursor:pointer}
.seg button{min-width:46px;background:transparent;color:#5a6b82;font-size:14px}
.seg button.on{background:#fff;color:#1769d2;box-shadow:0 2px 6px rgba(16,40,80,.15)}
.step button{width:36px;background:#fff;color:#1769d2;font-size:19px;box-shadow:0 2px 6px rgba(16,40,80,.12)}
.step output{min-width:44px;text-align:center;font-size:15px;font-weight:850;color:#142746}
.item{margin-bottom:10px;padding:16px 18px;background:#fff;border:1px solid #e2e9f3;border-radius:15px}
.item-h{display:flex;align-items:center;gap:10px;margin-bottom:12px;font-size:14px;font-weight:800;color:#1d2f4d}
.item-h b{width:26px;height:26px;border-radius:9px;display:grid;place-items:center;background:#1769d2;color:#fff;font-size:13px}
.item-g{display:grid;grid-template-columns:1.4fr 1fr;gap:12px}
.item-g label{display:grid;gap:6px;font-size:12px;font-weight:700;color:#66758b}

@media(max-width:760px){
  .adm-ov{padding:0}
  .adm-panel{width:100%;height:100vh;height:100dvh;border-radius:0;grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)}
  .adm-side{flex-direction:row;align-items:center;gap:4px;padding:10px 10px;overflow-x:auto}
  .adm-brand{display:none}
  .adm-nav{width:auto;flex:none;padding:9px 12px;white-space:nowrap}
  .adm-nav b{display:none}
  .adm-side-bottom{display:flex;margin:0 0 0 auto;padding:0;border:0}
  .adm-ghost{padding:9px 10px;white-space:nowrap}
  .adm-head{padding:18px 16px 10px}
  .adm-body{padding:4px 16px 18px}
  .adm-bar{padding:12px 16px;flex-wrap:wrap}
  .adm-st{flex:1 0 100%}
  .adm-dl{flex:1}
  .item-g{grid-template-columns:1fr}
}
@media(prefers-reduced-motion:reduce){.adm-ov *{animation:none!important;transition:none!important}}
`;

/* ---------- 화면 구성 ---------- */
var NAV = [
  { n: '접속 팝업', d: '홈페이지에 처음 접속할 때 뜨는 공지 팝업을 설정합니다.' },
  { n: '메인 공지사항', d: '메인 화면의 공지사항 영역을 설정합니다.' },
  { n: '홍보 배너', d: '메인 POPUP ZONE(홍보 배너)을 설정합니다.' },
  { n: 'SNS 링크', d: '유튜브·쇼츠·인스타그램 주소를 설정합니다.' }
];
var ROWS = {};
SECTIONS.forEach(function (s) { s.rows.forEach(function (r) { ROWS[r.key] = r; }); });

var LOGIN_HTML =
  '<form class="adm-login" id="admLoginForm" autocomplete="off" role="dialog" aria-modal="true" aria-label="관리자 로그인">' +
    '<button type="button" class="adm-close" data-adm-close aria-label="닫기">×</button>' +
    '<div class="adm-badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></div>' +
    '<h2>관리자 로그인</h2><p class="sub">홈페이지 설정 관리</p>' +
    '<label for="admUid">아이디</label><input id="admUid" type="text" autocomplete="off" required>' +
    '<label for="admPw">비밀번호</label><input id="admPw" type="password" autocomplete="off" required>' +
    '<div class="adm-err" id="admErr" role="alert"></div>' +
    '<button class="adm-btn" type="submit">로그인</button>' +
  '</form>';

var PANEL_HTML =
  '<div class="adm-panel" role="dialog" aria-modal="true" aria-label="홈페이지 설정 관리">' +
    '<aside class="adm-side">' +
      '<div class="adm-brand"><i>A</i><div>설정 관리<small>config.txt</small></div></div>' +
      NAV.map(function (x, i) { return '<button type="button" class="adm-nav" data-tab="' + i + '"><b>' + (i + 1) + '</b>' + x.n + '</button>'; }).join('') +
      '<div class="adm-side-bottom">' +
        '<button type="button" class="adm-ghost" id="admOpenConfig">다른 config.txt 열기</button><input type="file" id="admFile" accept=".txt,text/plain" hidden>' +
        '<button type="button" class="adm-ghost" id="admLogout">로그아웃</button>' +
      '</div>' +
    '</aside>' +
    '<section class="adm-main">' +
      '<div class="adm-head"><div><h3 id="admTitle"></h3><p id="admDesc"></p></div><button type="button" class="adm-x2" data-adm-close aria-label="닫기">×</button></div>' +
      '<div class="adm-body" id="admBody"><div class="adm-load">설정을 불러오는 중…</div></div>' +
      '<div class="adm-bar"><span class="adm-st" id="admStatus"></span><span class="adm-dirty" id="admDirty" hidden>● 저장 전 변경사항</span>' +
      '<button type="button" class="adm-dl" id="admDownload" disabled>config.txt 다운로드</button><button type="button" class="adm-dl" id="admSave" disabled>저장하기</button></div>' +
    '</section>' +
  '</div>';

/* ---------- 상태 ---------- */
var state = { lines: [], vals: {}, loaded: false };
var ui = null, dirty = false, curTab = 0;
var configFileHandle = null;

function $(s, r) { return (r || document).querySelector(s); }
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c];
  });
}
function ssGet() {
  try { return sessionStorage.getItem('cfgAdmin') === '1'; }
  catch (e) { return false; }
}
function ssSet(on) {
  try {
    if (on) sessionStorage.setItem('cfgAdmin', '1');
    else sessionStorage.removeItem('cfgAdmin');
  } catch (e) {}
}
function lock(on) { document.documentElement.style.overflow = on ? 'hidden' : ''; }

function setStatus(text, kind) {
  var el = $('#admStatus');
  el.className = 'adm-st ' + (kind || '');
  el.textContent = text || '';
}
function setDirty(v) {
  dirty = v;
  $('#admDirty').hidden = !v;
}

/* ---------- 폼 렌더링 ---------- */
function val(row) {
  var v = state.vals[row.key];
  return v === undefined ? '' : v;
}

function fieldHtml(row) {
  var v = val(row), k = esc(row.key), l = esc(row.label);

  if (row.type === 'bool') {
    return '<div class="f"><div class="f-l">' + l + '</div><label class="sw"><input type="checkbox" data-key="' + k + '"' + (v === 'true' ? ' checked' : '') + '><i></i></label></div>';
  }

  if (row.type === 'int') {
    var n = parseInt(v, 10);
    if (isNaN(n) || n < row.min || n > row.max) n = row.min;

    var ctl, i;
    if (row.max - row.min <= 2) {
      ctl = '<div class="seg">';
      for (i = row.min; i <= row.max; i++) {
        ctl += '<button type="button" data-seg="' + i + '" class="' + (i === n ? 'on' : '') + '">' + i + '</button>';
      }
      ctl += '</div>';
    } else {
      ctl = '<div class="step"><button type="button" data-step="-1" aria-label="줄이기">−</button><output>' + n + '</output><button type="button" data-step="1" aria-label="늘리기">+</button></div>';
    }

    return '<div class="f" data-int data-min="' + row.min + '" data-max="' + row.max + '"><div class="f-l">' + l + '</div>' + ctl + '<input type="hidden" data-key="' + k + '" value="' + n + '"></div>';
  }

  return '<div class="f f-col"><label class="f-l" for="adm_' + k + '">' + l + '</label><input class="in" id="adm_' + k + '" type="text" data-key="' + k + '" value="' + esc(v) + '" spellcheck="false"></div>';
}

function itemHtml(fr, br) {
  return '<div class="item" data-group="' + fr.group + '" data-idx="' + fr.idx + '">' +
    '<div class="item-h"><b>' + fr.idx + '</b>' + (fr.group === 'popup' ? '팝업' : '배너') + ' 이미지</div>' +
    '<div class="item-g">' +
      '<label>이미지 파일명<input class="in" type="text" data-key="' + esc(fr.key) + '" value="' + esc(val(fr)) + '" spellcheck="false"></label>' +
      '<label>연결 게시글 번호<input class="in" type="text" data-key="' + esc(br.key) + '" value="' + esc(val(br)) + '" spellcheck="false"></label>' +
    '</div></div>';
}

function renderPanes() {
  var html = '';

  SECTIONS.forEach(function (sec, si) {
    html += '<div class="pane" data-pane="' + si + '"' + (si === curTab ? '' : ' hidden') + '>';

    sec.rows.forEach(function (row) {
      if (row.group) {
        if (row.type === 'file') {
          var br = ROWS[row.group + '_board' + row.idx];
          html += itemHtml(row, br);
        }
        return;
      }
      html += fieldHtml(row);
    });

    html += '</div>';
  });

  $('#admBody').innerHTML = html;
  applyCounts();
  $('#admSave').disabled = !state.loaded;
  $('#admDownload').disabled = !state.loaded;
}

function applyCounts() {
  Object.keys(ROWS).forEach(function (k) {
    var row = ROWS[k];
    if (!row.countOf) return;

    var el = $('input[data-key="' + k + '"]', ui.panel);
    if (!el) return;

    var n = parseInt(el.value, 10);
    ui.panel.querySelectorAll('.item[data-group="' + row.countOf + '"]').forEach(function (it) {
      it.hidden = parseInt(it.getAttribute('data-idx'), 10) > n;
    });
  });
}

function setTab(i) {
  curTab = i;

  ui.panel.querySelectorAll('.adm-nav').forEach(function (b) {
    b.classList.toggle('on', +b.getAttribute('data-tab') === i);
  });

  ui.panel.querySelectorAll('.pane').forEach(function (p) {
    p.hidden = +p.getAttribute('data-pane') !== i;
  });

  $('#admTitle').textContent = NAV[i].n;
  $('#admDesc').textContent = NAV[i].d;

  var b = $('#admBody');
  if (b) b.scrollTop = 0;
}

/* ---------- 불러오기 / 저장 ---------- */
function loadText(text, label) {
  var p = parseConfig(text);

  state.lines = p.lines;
  state.vals = p.vals;
  state.loaded = true;

  renderPanes();
  setTab(curTab);
  setDirty(false);
  setStatus(label + ' 내용을 불러왔습니다.', 'info');
}

function loadFromServer() {
  fetch(CONFIG_FETCH_URL, { cache: 'no-store' })
    .then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.text();
    })
    .then(function (t) {
      loadText(t, 'config.txt');
    })
    .catch(function (err) {
      state.loaded = false;
      renderPanes();
      setTab(curTab);

      var reason = (location.protocol === 'file:')
        ? '로컬 파일(file://)로 열면 브라우저 보안 정책상 config.txt 자동 읽기가 차단됩니다. 로컬 서버(Live Server)로 실행하거나 파일 열기를 이용해 주세요.'
        : 'config.txt 자동 읽기에 실패했습니다. 경로·파일명·웹서버 접근 권한을 확인하거나 왼쪽 [다른 config.txt 열기]를 이용해 주세요.';

      setStatus(reason + (err && err.message ? ' (' + err.message + ')' : ''), 'err');
    });
}

function collectConfigText() {
  var nv = {}, bad = [], first = null;

  SECTIONS.forEach(function (sec, si) {
    sec.rows.forEach(function (row) {
      var el = $('[data-key="' + row.key + '"]', ui.panel);
      var raw = row.type === 'bool' ? (el.checked ? 'true' : 'false') : el.value.trim();
      var v = validateValue(row, raw);

      el.classList.remove('bad');

      if (v === false) {
        bad.push(NAV[si].n + ' · ' + row.label);
        el.classList.add('bad');
        if (first === null) first = si;
      } else {
        nv[row.key] = v;
      }
    });
  });

  if (bad.length) {
    setTab(first);
    setStatus('값을 확인해 주세요: ' + bad.join(', '), 'err');
    return null;
  }

  return buildConfig(state.lines, nv);
}

// 브라우저 파일 저장 기능을 사용해 선택한 config.txt에 기록
async function saveToFile() {
  var content = collectConfigText();
  if (content === null) return;

  try {
    // 이전에 파일을 직접 열었다면 같은 파일에 저장
    if (configFileHandle) {
      var permission = await configFileHandle.queryPermission({ mode: 'readwrite' });

      if (permission !== 'granted') {
        permission = await configFileHandle.requestPermission({ mode: 'readwrite' });
      }

      if (permission !== 'granted') {
        throw new Error('파일 쓰기 권한이 허용되지 않았습니다.');
      }
    } else if (window.showSaveFilePicker) {
      // 자동 불러오기한 경우 저장할 위치와 파일명을 직접 선택
      configFileHandle = await window.showSaveFilePicker({
        suggestedName: 'config.txt',
        types: [{ description: '텍스트 파일', accept: { 'text/plain': ['.txt'] } }]
      });
    } else {
      throw new Error('이 브라우저는 직접 저장을 지원하지 않습니다. 다운로드 버튼을 이용해 주세요.');
    }

    var writable = await configFileHandle.createWritable();

    await writable.write(new Blob([content], {
      type: 'text/plain;charset=utf-8'
    }));

    await writable.close();

    setDirty(false);
    setStatus('config.txt 파일에 저장했습니다.', 'ok');

  } catch (err) {
    if (err && err.name === 'AbortError') {
      setStatus('저장을 취소했습니다.', 'info');
      return;
    }

    setStatus((err && err.message) || '파일 저장에 실패했습니다. 다운로드를 이용해 주세요.', 'err');
  }
}

// 기존 다운로드 기능은 별도 버튼으로 유지
function downloadConfig() {
  var content = collectConfigText();
  if (content === null) return;

  var blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  var a = document.createElement('a');

  a.href = URL.createObjectURL(blob);
  a.download = 'config.txt';

  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(function () {
    URL.revokeObjectURL(a.href);
  }, 1000);

  setDirty(false);
  setStatus('config.txt를 다운로드했습니다. GitHub에 반영하려면 저장소의 기존 파일과 교체해 주세요.', 'ok');
}

/* ---------- 열기 / 닫기 ---------- */
function openLogin() {
  ui.login.classList.add('open');
  lock(true);

  $('#admErr').textContent = '';
  $('#admPw').value = '';

  setTimeout(function () {
    $('#admUid').focus();
  }, 30);
}

function openPanel() {
  ui.login.classList.remove('open');
  ui.panel.classList.add('open');
  lock(true);

  setTab(curTab);

  if (!dirty) loadFromServer();
}

function closeAll(force) {
  if (!force && ui.panel.classList.contains('open') && dirty &&
      !confirm('다운로드하지 않은 변경사항이 있습니다.\n그래도 닫을까요?')) return;

  ui.login.classList.remove('open');
  ui.panel.classList.remove('open');
  lock(false);
  setDirty(false);
}

function wire() {
  var form = $('#admLoginForm');

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    if ($('#admUid').value.trim() === ADMIN_ID &&
        sha256hex($('#admPw').value) === PW_HASH) {
      ssSet(true);
      openPanel();
    } else {
      $('#admErr').textContent = '아이디 또는 비밀번호가 올바르지 않습니다.';
      $('#admPw').value = '';
      $('#admPw').focus();

      form.classList.remove('shake');
      void form.offsetWidth;
      form.classList.add('shake');
    }
  });

  ui.login.addEventListener('mousedown', function (e) {
    if (e.target === ui.login) closeAll(true);
  });

  ui.panel.addEventListener('mousedown', function (e) {
    if (e.target === ui.panel) closeAll(false);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' &&
        (ui.login.classList.contains('open') || ui.panel.classList.contains('open'))) {
      closeAll(false);
    }
  });

  ui.root.addEventListener('click', function (e) {
    var t = e.target;

    if (t.closest('[data-adm-close]')) {
      closeAll(false);
      return;
    }

    var nav = t.closest('.adm-nav');
    if (nav) {
      setTab(+nav.getAttribute('data-tab'));
      return;
    }

    var wrap = t.closest('.f[data-int]');

    if (wrap && (t.closest('[data-seg]') || t.closest('[data-step]'))) {
      var hid = $('input[data-key]', wrap);
      var min = +wrap.getAttribute('data-min');
      var max = +wrap.getAttribute('data-max');
      var n = +hid.value;

      var sb = t.closest('[data-seg]');
      var pb = t.closest('[data-step]');

      if (sb) {
        n = +sb.getAttribute('data-seg');
      } else {
        n = Math.max(min, Math.min(max, n + +pb.getAttribute('data-step')));
      }

      hid.value = n;

      wrap.querySelectorAll('[data-seg]').forEach(function (b) {
        b.classList.toggle('on', +b.getAttribute('data-seg') === n);
      });

      var out = $('output', wrap);
      if (out) out.textContent = n;

      applyCounts();
      setDirty(true);
    }
  });

  ui.panel.addEventListener('input', function (e) {
    if (e.target.matches('[data-key]')) {
      e.target.classList.remove('bad');
      setDirty(true);
    }
  });

  ui.panel.addEventListener('change', function (e) {
    if (e.target.matches('input[type=checkbox][data-key]')) {
      setDirty(true);
    }
  });

  $('#admSave').addEventListener('click', saveToFile);
  $('#admDownload').addEventListener('click', downloadConfig);

  $('#admOpenConfig').addEventListener('click', async function () {
    // 지원 브라우저에서는 파일 핸들을 확보해 저장 버튼으로 같은 파일을 갱신
    if (window.showOpenFilePicker) {
      try {
        var handles = await window.showOpenFilePicker({
          multiple: false,
          types: [{ description: '텍스트 파일', accept: { 'text/plain': ['.txt'] } }]
        });

        if (!handles || !handles[0]) return;

        configFileHandle = handles[0];

        var pickedFile = await configFileHandle.getFile();
        loadText(await pickedFile.text(), pickedFile.name);
        return;

      } catch (err) {
        if (err && err.name === 'AbortError') return;

        setStatus((err && err.message) || '파일을 열지 못했습니다.', 'err');
        return;
      }
    }

    // 미지원 브라우저에서는 기존 파일 선택 방식 사용
    $('#admFile').click();
  });

  $('#admLogout').addEventListener('click', function () {
    ssSet(false);
    closeAll(false);
  });

  $('#admFile').addEventListener('change', function (e) {
    var f = e.target.files[0];
    if (!f) return;

    configFileHandle = null;

    var r = new FileReader();

    r.onload = function () {
      loadText(String(r.result), f.name);
    };

    r.readAsText(f, 'UTF-8');
    e.target.value = '';
  });
}

function init() {
  var st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);

  var root = document.createElement('div');

  root.innerHTML =
    '<div class="adm-ov" id="admLogin">' + LOGIN_HTML + '</div>' +
    '<div class="adm-ov" id="admPanel">' + PANEL_HTML + '</div>';

  document.body.appendChild(root);

  ui = {
    root: root,
    login: $('#admLogin'),
    panel: $('#admPanel')
  };

  wire();

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-admin-open]');
    if (!b) return;

    e.preventDefault();

    if (ssGet()) {
      openPanel();
    } else {
      openLogin();
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

})();