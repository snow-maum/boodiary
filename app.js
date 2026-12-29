(() => {
'use strict';
const KEY = 'booook.books';
const GENRES = ['한국소설','외국소설','세계문학','에세이','인문사회역사','예술여행','청소년만화','SF판타지','스미추','자기계발경제','기타'];
const SOURCES = ['협찬','대출','구입','선물','기타'];
const REPLIES = ['메일','인스타','카톡','문자','기타'];
const IT = ['P','B','I','S'];
const IT_NAME = {P:'Pic',B:'Blog',I:'Insta',S:'Store'};
const ALIAS = {P:['P','p','pic','Pic','photo','picture'],B:['B','b','blog','Blog'],I:['I','i','inst','Inst','insta','instagram'],S:['S','s','store','Store','shop']};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------- 데이터 정규화 (이전 버전 기록·백업 호환) ---------- */
const truthy = v => v === true || v === 1 || (typeof v === 'string' && /^(o|y|yes|true|1|done|완료|v|✓|✔)$/i.test(v.trim()));
function toDate(v){
  if (v == null || v === '') return '';
  if (typeof v === 'number') { const d = new Date(v > 1e11 ? v : Math.round((v - 25569) * 864e5)); return isNaN(d) ? '' : d.toISOString().slice(0,10); }
  const s = String(v).trim(); const m = s.match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}` : '';
}
const toNum = v => { if (v == null || v === '') return 0; if (typeof v === 'number') return v;
  const s = String(v); if (/[★☆]/.test(s)) return (s.match(/★/g)||[]).length + (s.match(/☆/g)||[]).length * 0.5;
  const n = parseFloat(s.replace(/[^\d.\-]/g,'')); return isNaN(n) ? 0 : n; };
function pick(o, keys){ for (const k of keys) if (o[k] !== undefined && o[k] !== null && o[k] !== '') return o[k]; }
function readFlag(cont, k, mode){
  if (cont == null) return undefined;
  if (Array.isArray(cont)) return ALIAS[k].some(a => cont.includes(a)) ? true : (cont.length ? false : undefined);
  if (typeof cont !== 'object') return undefined;
  for (const a of ALIAS[k]) if (a in cont) {
    const v = cont[a];
    if (v && typeof v === 'object') return mode === 'use' ? truthy(v.on ?? v.use ?? v.selected ?? v.enabled ?? true) : truthy(v.done ?? v.checked ?? v.complete ?? false);
    return truthy(v);
  }
}
function normalize(o){
  if (!o || typeof o !== 'object') return null;
  const title = pick(o, ['title','bookTitle','name','책제목','제목']);
  if (!title) return null;
  const useC = [o.use, o.selected, o.enabled, o.targets, o.channels];
  const doneC = [o.done, o.checked, o.checks, o.status, o.progress, o.items, o.tasks, o];
  const use = {}, done = {};
  let anyUse = false;
  IT.forEach(k => { for (const c of useC) { const r = readFlag(c, k, 'use'); if (r !== undefined) { use[k] = r; anyUse = true; break; } } });
  IT.forEach(k => { if (!anyUse) use[k] = true; else if (use[k] === undefined) use[k] = false;
    let d = false; for (const c of doneC) { const r = readFlag(c, k, 'done'); if (r !== undefined) { d = r; break; } } done[k] = d; });
  if (!IT.some(k => use[k])) IT.forEach(k => use[k] = true);
  if (truthy(o.completed ?? o.complete ?? o.isDone) && !IT.some(k => use[k] && done[k])) IT.forEach(k => done[k] = use[k]);
  let url = pick(o, ['url','reviewUrl','reviewURL','urls','link','links','서평url','서평URL']) ?? '';
  if (Array.isArray(url)) url = url.join('\n');
  let genre = String(pick(o, ['genre','category','장르']) ?? '');
  if (/^sf/i.test(genre)) genre = 'SF판타지'; if (genre === '스릴러') genre = '스미추';
  let source = String(pick(o, ['source','origin','from','출처']) ?? ''); if (source === '나눔') source = '기타';
  let rating = Math.round(Math.min(5, Math.max(0, toNum(pick(o, ['rating','stars','star','score','별점']))))); // 1점 단위(기존 0.5점 값은 반올림)
  return {
    id: String(o.id ?? uid()), title: String(title).trim(),
    author: String(pick(o, ['author','저자']) ?? ''), publisher: String(pick(o, ['publisher','pub','출판사']) ?? ''),
    genre: GENRES.includes(genre) ? genre : (genre ? '기타' : ''),
    source: SOURCES.includes(source) ? source : (source ? '기타' : ''),
    reply: String(pick(o, ['reply','replyMethod','contact','response','회신','회신방법']) ?? ''),
    deadline: toDate(pick(o, ['deadline','due','dueDate','date','마감','마감일'])),
    fee: toNum(pick(o, ['fee','pay','price','amount','manuscriptFee','원고료'])),
    rating, url: String(url), use, done, created: o.created ?? Date.now()
  };
}
function extractArray(v){
  if (Array.isArray(v)) return v;
  if (v && typeof v === 'object') for (const k of ['books','items','data','records','list']) if (Array.isArray(v[k])) return v[k];
  return null;
}
function load(){
  try { const v = JSON.parse(localStorage.getItem(KEY)); const a = extractArray(v); if (a) return a.map(normalize).filter(Boolean); } catch(e){}
  // 이전 버전 저장 기록 자동 이전
  let best = null;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i); if (k === KEY) continue;
    try { const a = extractArray(JSON.parse(localStorage.getItem(k)));
      if (a && a.length && a.some(x => x && typeof x === 'object' && pick(x, ['title','bookTitle','name','책제목','제목'])) && (!best || a.length > best.length)) best = a;
    } catch(e){}
  }
  const out = best ? best.map(normalize).filter(Boolean) : [];
  if (best) localStorage.setItem(KEY, JSON.stringify(out));
  return out;
}
let books = load();
const save = () => localStorage.setItem(KEY, JSON.stringify(books));

/* ---------- 상태 계산 ---------- */
const isDone = b => { const u = IT.filter(k => b.use[k]); return u.length > 0 && u.every(k => b.done[k]); };
const today = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
const dday = b => { if (!b.deadline) return null; const [y,m,d] = b.deadline.split('-').map(Number); return Math.round((new Date(y, m-1, d) - today()) / 864e5); };
function ddInfo(b){
  if (isDone(b)) return {t:'Complete', c:'comp'};
  const n = dday(b);
  if (n === null) return {t:'D-??', c:'unk'};
  if (n === 0) return {t:'D-Day', c:'soon'};
  if (n > 0) return {t:'D-' + n, c: n <= 3 ? 'soon' : ''};
  return {t:'D+' + (-n), c:'over'};
}
// 상태: 완료 > 마감 지남 > 준비 완료(일부 항목 완료) > 진행 중
function stat(b){
  if (isDone(b)) return 'done';
  const n = dday(b); if (n !== null && n < 0) return 'over';
  if (b.use.P && b.done.P) return 'ready'; // 진행중: P 체크 + 마감 전
  return 'prog'; // 진행예정: 체크 없음 + 마감 전
}
const fmtDate = s => s ? s.slice(2).replace(/-/g, '/') : ''; // yy/mm/dd
const won = n => Number(n).toLocaleString('ko-KR') + '원';

/* ---------- 화면 전환 ---------- */
let view = 'list', filter = 'todo', editingId = null; // 첫 화면은 진행
function show(v){
  view = v;
  ['List','Edit','Stats'].forEach(n => $('#v' + n).classList.toggle('hidden', n.toLowerCase() !== v));
  document.querySelectorAll('.box').forEach(b => { const n = b.dataset.nav;
    b.classList.toggle('on', (v === 'list' && n === filter) || n === v || (v === 'edit' && n === 'new' && !editingId)); });
  if (v === 'stats') renderStats();
  window.scrollTo(0, 0);
}
$('#topbar').addEventListener('click', e => {
  const b = e.target.closest('.box'); if (!b) return;
  const n = b.dataset.nav;
  if (n === 'new') openEdit(null);
  else if (n === 'stats') show(n);
  else { filter = n; renderList(); show('list'); } // 다시 눌러도 선택 상태 유지
});

/* ---------- 별점 ---------- */
function starsHTML(r){
  let h = '';
  for (let i = 1; i <= 5; i++) { const w = r >= i ? 100 : 0;
    h += `<span class="st" data-i="${i}">★<span class="f" style="width:${w}%"><span>★</span></span></span>`; }
  return h;
}

/* ---------- 목록 ---------- */
function renderCounts(){
  const d = books.filter(isDone).length;
  $('#cDone').textContent = d; $('#cTodo').textContent = books.length - d;
}
function sorted(arr){
  return arr.slice().sort((a, b) => {
    const da = isDone(a), db = isDone(b);
    if (da !== db) return da ? 1 : -1;
    const x = a.deadline || '9999', y = b.deadline || '9999';
    if (!da) return x < y ? -1 : x > y ? 1 : 0;
    const x2 = a.deadline || '0000', y2 = b.deadline || '0000';
    return x2 > y2 ? -1 : x2 < y2 ? 1 : 0;
  });
}
function renderList(){
  renderCounts();
  const tint = filter === 'todo'; // 배경 색상·안내는 진행 메뉴에서만
  $('#legend').classList.toggle('hidden', !tint);
  const q = $('#q').value.trim().toLowerCase();
  let arr = books.filter(b => filter === 'all' || (filter === 'done') === isDone(b));
  if (q) arr = arr.filter(b => (b.title + ' ' + b.publisher + ' ' + b.author).toLowerCase().includes(q));
  arr = sorted(arr);
  if (!arr.length) { $('#list').innerHTML = `<div class="empty">${books.length ? '해당하는 책이 없어요' : '등록된 책이 없어요'}</div>`; return; }
  $('#list').innerHTML = arr.map(b => {
    const dd = ddInfo(b);
    const meta = [esc(b.publisher), fmtDate(b.deadline), esc(b.reply)].filter(Boolean).join('<span class="sep">·</span>');
    const circ = IT.filter(k => b.use[k]).map(k => `<button type="button" class="c${b.done[k] ? ' on' : ''}" data-k="${k}" aria-label="${IT_NAME[k]}">${k}</button>`).join('');
    return `<div class="card item${tint ? ' st-' + stat(b) : ''}" data-id="${esc(b.id)}">
      <div class="top"><div class="info"><div class="ttl">${esc(b.title)}</div>${meta ? `<div class="meta">${meta}</div>` : ''}</div>
        <div class="side"><div class="dd ${dd.c}">${dd.t}</div>${b.source ? `<div class="hr"></div><div class="src">${esc(b.source)}</div>` : ''}</div></div>
      <div class="bot"><div class="circles">${circ}</div>${b.fee > 0 ? `<span class="fee">${won(b.fee)}</span>` : ''}
        <div class="stars" role="slider" aria-label="별점" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${b.rating}">${starsHTML(b.rating)}</div></div>
    </div>`;
  }).join('');
}
$('#q').addEventListener('input', renderList);
$('#list').addEventListener('click', e => {
  const card = e.target.closest('.item'); if (!card) return;
  const b = books.find(x => x.id === card.dataset.id); if (!b) return;
  const c = e.target.closest('.c');
  if (c) { b.done[c.dataset.k] = !b.done[c.dataset.k]; save(); renderList(); return; }
  const st = e.target.closest('.st');
  if (st) {
    const i = +st.dataset.i;
    let v = i;
    if (v === b.rating) v = 0;
    b.rating = v; save(); renderList(); return;
  }
  if (e.target.closest('.stars')) return;
  openEdit(b.id);
});

/* ---------- 등록/수정 ---------- */
const F = $('#f');
const fillSel = (el, arr) => el.innerHTML = '<option value="">선택</option>' + arr.map(x => `<option>${x}</option>`).join('');
fillSel(F.genre, GENRES); fillSel(F.source, SOURCES); fillSel(F.reply, REPLIES);
let formUse = {};
function renderUse(){
  $('#useRow').innerHTML = IT.map(k => `<button type="button" class="c${formUse[k] ? ' on' : ''}" data-k="${k}" aria-pressed="${!!formUse[k]}" aria-label="${IT_NAME[k]}">${k}</button>`).join('');
}
$('#useRow').addEventListener('click', e => { const c = e.target.closest('.c'); if (!c) return; formUse[c.dataset.k] = !formUse[c.dataset.k]; renderUse(); });
function setSel(el, v){ if (v && ![...el.options].some(o => o.value === v)) el.insertAdjacentHTML('beforeend', `<option>${esc(v)}</option>`); el.value = v || ''; }
function openEdit(id){
  editingId = id;
  const b = id ? books.find(x => x.id === id) : null;
  $('#editTitle').textContent = b ? '책 정보 수정' : '새책 등록';
  F.title.value = b?.title || ''; F.author.value = b?.author || ''; F.publisher.value = b?.publisher || '';
  setSel(F.genre, b?.genre); setSel(F.source, b?.source || (b ? '' : '협찬')); setSel(F.reply, b?.reply);
  F.deadline.value = b?.deadline || ''; F.fee.value = b?.fee ? Number(b.fee).toLocaleString('ko-KR') : '';
  F.url.value = b?.url || '';
  $('#urlFld').classList.toggle('hidden', !b); // 서평 URL은 수정 화면에서만
  formUse = b ? {...b.use} : {P:true,B:true,I:true,S:true};
  renderUse();
  $('#btnDel').classList.toggle('hidden', !b);
  show('edit');
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // 커서 없음
}
F.fee.addEventListener('input', () => { const n = F.fee.value.replace(/[^\d]/g, ''); F.fee.value = n ? Number(n).toLocaleString('ko-KR') : ''; });
$('#btnCancel').addEventListener('click', () => { renderList(); show('list'); });
$('#btnDel').addEventListener('click', () => {
  if (!editingId || !confirm('이 책을 삭제할까요?')) return;
  books = books.filter(x => x.id !== editingId); save(); renderList(); show('list');
});
F.addEventListener('submit', e => {
  e.preventDefault();
  const title = F.title.value.trim();
  if (!title) { alert('책제목을 입력해 주세요.'); return; }
  if (!IT.some(k => formUse[k])) { alert('진행항목을 하나 이상 선택해 주세요.'); return; }
  const old = editingId ? books.find(x => x.id === editingId) : null;
  const done = {}; IT.forEach(k => done[k] = !!(old && old.done[k] && formUse[k]));
  const rec = { id: old ? old.id : uid(), title, author: F.author.value.trim(), publisher: F.publisher.value.trim(),
    genre: F.genre.value, source: F.source.value, reply: F.reply.value, deadline: F.deadline.value,
    fee: toNum(F.fee.value), rating: old ? old.rating : 0, url: old ? F.url.value.trim() : '',
    use: {...formUse}, done, created: old ? old.created : Date.now() };
  IT.forEach(k => rec.use[k] = !!rec.use[k]);
  if (old) books[books.indexOf(old)] = rec; else books.push(rec);
  save(); renderList(); show('list');
});

/* ---------- 통계 ---------- */
let statYear = null;
function bars(map, limit, fmt, cls){
  let ent = Object.entries(map).sort((a, b) => b[1] - a[1]); if (limit) ent = ent.slice(0, limit);
  if (!ent.length) return '<p class="muted">데이터 없음</p>';
  const mx = Math.max(...ent.map(e => e[1]));
  return ent.map(([k, v]) => `<div class="bar${cls ? ' ' + cls : ''}"><span class="k">${esc(k)}</span><span class="t"><i style="width:${mx ? v / mx * 100 : 0}%"></i></span><span class="v">${fmt ? fmt(v) : v}</span></div>`).join('');
}
const count = (arr, f) => arr.reduce((m, b) => { const k = f(b); if (k) m[k] = (m[k] || 0) + 1; return m; }, {});
function renderStats(){
  const done = books.filter(isDone);
  const years = [...new Set(done.filter(b => b.deadline).map(b => b.deadline.slice(0, 4)))].sort().reverse();
  if (!statYear || !years.includes(statYear)) statYear = years.includes(String(new Date().getFullYear())) ? String(new Date().getFullYear()) : years[0];
  const yMap = count(done, b => b.deadline ? b.deadline.slice(0, 4) + '년' : '');
  const mArr = Array(12).fill(0); done.forEach(b => { if (b.deadline && b.deadline.startsWith(statYear)) mArr[+b.deadline.slice(5, 7) - 1]++; });
  const mMax = Math.max(1, ...mArr);
  const rated = done.filter(b => b.rating > 0);
  const avg = rated.length ? (rated.reduce((s, b) => s + b.rating, 0) / rated.length).toFixed(1) : '-';
  const dist = {}; for (let r = 5; r >= 1; r--) dist[r] = 0; rated.forEach(b => dist[b.rating]++);
  const dMax = Math.max(1, ...Object.values(dist));
  const top = rated.slice().sort((a, b) => b.rating - a.rating || (b.deadline || '').localeCompare(a.deadline || '')).slice(0, 5);
  const paid = books.filter(b => b.fee > 0);
  const feeTotal = paid.reduce((s, b) => s + b.fee, 0);
  const feeYear = paid.reduce((m, b) => { const k = b.deadline ? b.deadline.slice(0, 4) + '년' : '미정'; m[k] = (m[k] || 0) + b.fee; return m; }, {});
  const feeYearSorted = Object.fromEntries(Object.entries(feeYear).sort((a, b) => b[0].localeCompare(a[0])));
  const feeMonth = Array(12).fill(0); paid.forEach(b => { if (b.deadline && b.deadline.startsWith(statYear)) feeMonth[+b.deadline.slice(5, 7) - 1] += b.fee; });
  const fMax = Math.max(1, ...feeMonth);
  const man = v => v >= 10000 ? (Math.round(v / 1000) / 10) + '만' : v ? Math.round(v / 1000) + '천' : '';
  $('#stats').innerHTML = `
    <div class="card sCard"><div class="kpis k4">
      <div class="kpi"><b>${done.length}</b><span>읽은 책</span></div>
      <div class="kpi"><b>${books.length - done.length}</b><span>진행 중</span></div>
      <div class="kpi"><b>${avg}</b><span>평균 별점</span></div>
      <div class="kpi"><b>${won(feeTotal)}</b><span>원고료 합계 (${paid.length}권)</span></div></div></div>
    <div class="card sCard"><h3>연도별 읽은 책</h3>${bars(yMap)}</div>
    <div class="card sCard"><h3>월별 읽은 책 ${years.length ? `<select id="ySel">${years.map(y => `<option${y === statYear ? ' selected' : ''}>${y}</option>`).join('')}</select>` : ''}</h3>
      <div class="months">${mArr.map((v, i) => `<div class="mcol">${v ? `<b>${v}</b>` : ''}<i style="height:${v / mMax * 80}%"></i>${i + 1}</div>`).join('')}</div></div>
    <div class="card sCard"><h3>장르별</h3>${bars(count(done, b => b.genre || '미분류'))}</div>
    <div class="card sCard"><h3>출처별</h3>${bars(count(done, b => b.source || '미분류'))}</div>
    <div class="card sCard"><h3>출판사별 <span class="muted" style="margin:0;font-weight:400">TOP 10</span></h3>${bars(count(done, b => b.publisher), 10)}</div>
    <div class="card sCard"><h3>별점 분포 <span class="muted" style="margin:0;font-weight:400">${rated.length}권</span></h3>
      ${rated.length ? Object.entries(dist).map(([k, v]) => `<div class="bar"><span class="k">★ ${k}</span><span class="t"><i style="width:${v / dMax * 100}%"></i></span><span class="v">${v}</span></div>`).join('') : '<p class="muted">데이터 없음</p>'}</div>
    <div class="card sCard"><h3>별점 TOP 5</h3>${top.length ? `<ul class="top5">${top.map(b => `<li><span>${esc(b.title)}</span><span class="r">★ ${b.rating}</span></li>`).join('')}</ul>` : '<p class="muted">데이터 없음</p>'}</div>
    <div class="card sCard"><h3>연도별 원고료</h3>${paid.length ? (() => { const ent = Object.entries(feeYearSorted); const mx = Math.max(...ent.map(e => e[1]));
      return ent.map(([k, v]) => `<div class="bar money"><span class="k">${k}</span><span class="t"><i style="width:${v / mx * 100}%"></i></span><span class="v">${won(v)}</span></div>`).join(''); })() : '<p class="muted">데이터 없음</p>'}</div>
    ${statYear ? `<div class="card sCard"><h3>월별 원고료 <span class="muted" style="margin:0;font-weight:400">${statYear}</span></h3>
      <div class="months">${feeMonth.map((v, i) => `<div class="mcol">${v ? `<b>${man(v)}</b>` : ''}<i style="height:${v / fMax * 80}%"></i>${i + 1}</div>`).join('')}</div></div>` : ''}
    <p class="muted small">읽은 책·장르·출처·출판사·별점은 완료된 책 기준 · 원고료는 전체 등록 기준 · 연도/월은 마감일 기준</p>`;
  const ys = $('#ySel'); if (ys) ys.addEventListener('change', () => { statYear = ys.value; renderStats(); });
}

/* ---------- 백업 ---------- */
$('#btnExport').addEventListener('click', () => {
  const d = new Date(); const p = n => String(n).padStart(2, '0');
  const name = `Booook-백업-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`;
  const blob = new Blob([JSON.stringify({app: 'Booook', version: 34, exportedAt: d.toISOString(), books}, null, 2)], {type: 'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
});
$('#fileImp').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const arr = extractArray(JSON.parse(rd.result)); if (!arr) throw 0;
      const nb = arr.map(normalize).filter(Boolean);
      if (!confirm(`${nb.length}권을 불러옵니다. 현재 기록(${books.length}권)은 대체됩니다. 계속할까요?`)) return;
      books = nb; save(); filter = 'todo'; renderList(); show('list');
    } catch (err) { alert('백업 파일을 읽을 수 없어요.'); }
    e.target.value = '';
  };
  rd.readAsText(file);
});

$('#brand').addEventListener('click', () => { filter = 'todo'; renderList(); show('list'); });
renderList(); show('list');
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
