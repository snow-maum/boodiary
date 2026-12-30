(() => {
'use strict';
const KEY = 'booook.books';
const GENRES = ['소설','세계문학','에세이','인문사회역사','청소년만화','SF판타지','스미추','자기계발경제','기타'];
const SOURCES = ['협찬','대출','구입','선물','기타'];
const REPLIES = ['메일','인스타','카톡','문자','기타'];
const IT = ['P','B','I','S'];
const LETTER = {P:'R',B:'B',I:'I',S:'S'};
const IT_NAME = {P:'Reading',B:'Blog',I:'Instagram',S:'bookStore'};
const ALIAS = {P:['P','p','R','r','pic','Pic','photo','picture','reading','Reading'],B:['B','b','blog','Blog'],I:['I','i','inst','Inst','insta','instagram'],S:['S','s','store','Store','shop']};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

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
  const useC = [o.use, o.req, o.selected, o.enabled, o.targets, o.channels];
  const doneC = [o.done, o.checked, o.checks, o.status, o.progress, o.items, o.tasks, o];
  const use = {}, done = {};
  let anyUse = false;
  IT.forEach(k => { for (const c of useC) { const r = readFlag(c, k, 'use'); if (r !== undefined) { use[k] = r; anyUse = true; break; } } });
  IT.forEach(k => { if (!anyUse) use[k] = true; else if (use[k] === undefined) use[k] = false;
    let d = false; for (const c of doneC) { const r = readFlag(c, k, 'done'); if (r !== undefined) { d = r; break; } } done[k] = d; });
  use.P = true;
  if (truthy(o.completed ?? o.complete ?? o.isDone) && !IT.some(k => use[k] && done[k])) IT.forEach(k => done[k] = use[k]);
  let url = pick(o, ['url','reviewUrl','reviewURL','urls','link','links','서평url','서평URL']) ?? '';
  if (Array.isArray(url)) url = url.join('\n');
  let genre = String(pick(o, ['genre','category','장르']) ?? '');
  if (/^sf/i.test(genre)) genre = 'SF판타지';
  if (genre === '스릴러') genre = '스미추';
  if (genre === '한국소설' || genre === '외국소설') genre = '소설';
  let source = String(pick(o, ['source','origin','from','출처']) ?? ''); if (source === '나눔') source = '기타';
  const rating = Math.round(Math.min(5, Math.max(0, toNum(pick(o, ['rating','stars','star','score','별점'])))) * 2) / 2;
  return {
    id: String(o.id ?? uid()), title: String(title).trim(),
    author: String(pick(o, ['author','저자']) ?? ''), publisher: String(pick(o, ['publisher','pub','출판사']) ?? ''),
    genre: GENRES.includes(genre) ? genre : (genre ? '기타' : ''),
    source: SOURCES.includes(source) ? source : (source ? '기타' : ''),
    reply: String(pick(o, ['reply','replyMethod','contact','response','회신','회신방법']) ?? ''),
    deadline: toDate(pick(o, ['deadline','due','dueDate','date','마감','마감일'])),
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
  let best = null;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i); if (k === KEY || k === 'booook.ledger') continue;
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
function stat(b){
  if (isDone(b)) return 'done';
  const n = dday(b); if (n !== null && n < 0) return 'over';
  if (b.use.P && b.done.P) return 'ready';
  return 'prog';
}
const fmtDate = s => s ? s.slice(2).replace(/-/g, '/') : '';
const rfmt = r => Number(r).toFixed(1);

let filter = 'todo', editingId = null, doneSort = 'recent';
function show(v){
  ['List','Edit','Stats','Ledger','LEdit'].forEach(n => $('#v' + n).classList.toggle('hidden', n.toLowerCase() !== v));
  document.querySelectorAll('.box').forEach(b => { const n = b.dataset.nav;
    b.classList.toggle('on', (v === 'list' && n === filter) || n === v || (v === 'ledit' && n === 'ledger') || (v === 'edit' && n === 'new' && !editingId)); });
  if (v === 'stats') renderStats();
  window.scrollTo(0, 0);
}
$('#topbar').addEventListener('click', e => {
  const b = e.target.closest('.box'); if (!b) return;
  const n = b.dataset.nav;
  if (n === 'new') openEdit(null);
  else if (n === 'stats') show(n);
  else if (n === 'ledger') { renderLedger(); show('ledger'); }
  else { filter = n; renderList(); show('list'); }
});

function starsHTML(r){
  let h = '';
  for (let i = 1; i <= 5; i++) { const w = r >= i ? 100 : r >= i - 0.5 ? 50 : 0;
    h += `<span class="st" data-i="${i}">★<span class="f" style="width:${w}%"><span>★</span></span></span>`; }
  return h;
}

function renderCounts(){
  const d = books.filter(isDone).length;
  $('#cDone').textContent = d; $('#cTodo').textContent = books.length - d;
}
function sorted(arr){
  return arr.slice().sort((a, b) => {
    const da = isDone(a), db = isDone(b);
    if (da !== db) return da ? 1 : -1;
    if (da && doneSort === 'rating') {
      if (a.rating !== b.rating) return b.rating - a.rating;
      const p = a.deadline || '0000', q = b.deadline || '0000';
      return p > q ? -1 : p < q ? 1 : 0;
    }
    const x = a.deadline || '9999', y = b.deadline || '9999';
    if (!da) return x < y ? -1 : x > y ? 1 : 0;
    const x2 = a.deadline || '0000', y2 = b.deadline || '0000';
    return x2 > y2 ? -1 : x2 < y2 ? 1 : 0;
  });
}
function renderList(){
  renderCounts();
  const tint = filter === 'todo';
  $('#legend').classList.toggle('hidden', !tint);
  $('#sortSeg').classList.toggle('hidden', filter !== 'done');
  document.querySelectorAll('#sortSeg button').forEach(b => b.classList.toggle('on', b.dataset.sort === doneSort));
  const q = $('#q').value.trim().toLowerCase();
  let arr = books.filter(b => (filter === 'done') === isDone(b));
  if (q) arr = arr.filter(b => (b.title + ' ' + b.author + ' ' + b.publisher).toLowerCase().includes(q));
  arr = sorted(arr);
  if (!arr.length) { $('#list').innerHTML = `<div class="empty">${books.length ? '해당하는 책이 없어요' : '등록된 책이 없어요'}</div>`; return; }
  $('#list').innerHTML = arr.map(b => {
    const dd = ddInfo(b);
    const meta = [esc(b.publisher), fmtDate(b.deadline), esc(b.reply)].filter(Boolean).join('<span class="sep">·</span>');
    const circ = IT.filter(k => b.use[k]).map(k => `<button type="button" class="c${b.done[k] ? ' on' : ''}" data-k="${k}" aria-label="${IT_NAME[k]}">${LETTER[k]}</button>`).join('');
    return `<div class="card item${tint ? ' st-' + stat(b) : ''}" data-id="${esc(b.id)}">
      <div class="top"><div class="info"><div class="ttl">${esc(b.title)}</div>${meta ? `<div class="meta">${meta}</div>` : ''}</div>
        <div class="side"><div class="dd ${dd.c}">${dd.t}</div>${b.source ? `<div class="hr"></div><div class="src">${esc(b.source)}</div>` : ''}</div></div>
      <div class="bot"><div class="circles">${circ}</div>
        <div class="stars" role="slider" aria-label="별점" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${b.rating}">${starsHTML(b.rating)}</div></div>
    </div>`;
  }).join('');
}
$('#q').addEventListener('input', renderList);
$('#sortSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; doneSort = b.dataset.sort; renderList(); });
$('#list').addEventListener('click', e => {
  const card = e.target.closest('.item'); if (!card) return;
  const b = books.find(x => x.id === card.dataset.id); if (!b) return;
  const c = e.target.closest('.c');
  if (c) { b.done[c.dataset.k] = !b.done[c.dataset.k]; save(); renderList(); return; }
  const st = e.target.closest('.st');
  if (st) {
    const i = +st.dataset.i, r = st.getBoundingClientRect();
    const v = (e.clientX - r.left) < r.width / 2 ? i - 0.5 : i;
    b.rating = (v === b.rating) ? 0 : v; save(); renderList(); return;
  }
  if (e.target.closest('.stars')) return;
  openEdit(b.id);
});

const F = $('#f');
const fillSel = (el, arr) => el.innerHTML = '<option value="">선택</option>' + arr.map(x => `<option>${x}</option>`).join('');
fillSel(F.genre, GENRES); fillSel(F.source, SOURCES); fillSel(F.reply, REPLIES);
let formUse = {};
function renderUse(){
  $('#useRow').innerHTML = IT.map(k => {
    const lock = k === 'P';
    return `<button type="button" class="c${formUse[k] ? ' on' : ''}${lock ? ' lock' : ''}" data-k="${k}" aria-pressed="${!!formUse[k]}"${lock ? ' aria-disabled="true"' : ''} aria-label="${IT_NAME[k]}">${LETTER[k]}</button>`;
  }).join('');
}
$('#useRow').addEventListener('click', e => { const c = e.target.closest('.c'); if (!c || c.dataset.k === 'P') return; formUse[c.dataset.k] = !formUse[c.dataset.k]; renderUse(); });
function setSel(el, v){ if (v && ![...el.options].some(o => o.value === v)) el.insertAdjacentHTML('beforeend', `<option>${esc(v)}</option>`); el.value = v || ''; }
function openEdit(id){
  editingId = id;
  const b = id ? books.find(x => x.id === id) : null;
  $('#editTitle').textContent = b ? '독서 이력' : '새책 등록';
  F.title.value = b?.title || ''; F.author.value = b?.author || ''; F.publisher.value = b?.publisher || '';
  setSel(F.genre, b?.genre); setSel(F.source, b?.source); setSel(F.reply, b?.reply);
  F.deadline.value = b?.deadline || '';
  F.url.value = b?.url || '';
  $('#urlFld').classList.toggle('hidden', !b);
  formUse = b ? {...b.use} : {P:true,B:true,I:true,S:true};
  formUse.P = true;
  renderUse();
  $('#btnDel').classList.toggle('hidden', !b);
  show('edit');
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
$('#btnCancel').addEventListener('click', () => { renderList(); show('list'); });
$('#btnDel').addEventListener('click', () => {
  if (!editingId || !confirm('이 책을 삭제할까요?')) return;
  books = books.filter(x => x.id !== editingId); save(); renderList(); show('list');
});
F.addEventListener('submit', e => {
  e.preventDefault();
  const title = F.title.value.trim();
  if (!title) { alert('책제목을 입력해 주세요.'); return; }
  formUse.P = true;
  const old = editingId ? books.find(x => x.id === editingId) : null;
  const done = {}; IT.forEach(k => done[k] = !!(old && old.done[k] && formUse[k]));
  const rec = { id: old ? old.id : uid(), title, author: F.author.value.trim(), publisher: F.publisher.value.trim(),
    genre: F.genre.value, source: F.source.value, reply: F.reply.value, deadline: F.deadline.value,
    rating: old ? old.rating : 0, url: old ? F.url.value.trim() : '',
    use: {...formUse}, done, created: old ? old.created : Date.now() };
  IT.forEach(k => rec.use[k] = !!rec.use[k]);
  if (old) books[books.indexOf(old)] = rec; else books.push(rec);
  save(); renderList(); show('list');
});

/* ---------- 독서 가계부 ---------- */
const LKEY = 'booook.ledger';
const LCATS = ['네이버','원고','이벤트','도서구입','세금','강의/모임','기타'];
const toInt = v => { const n = parseInt(String(v ?? '').replace(/[^\d]/g, ''), 10); return isNaN(n) ? 0 : n; };
function normLedger(o){
  if (!o || typeof o !== 'object') return null;
  const amount = Math.abs(toNum(o.amount)), fee = Math.abs(toNum(o.fee));
  let cat = String(o.cat ?? ''); if (cat === '강의') cat = '강의/모임'; if (cat && !LCATS.includes(cat)) cat = '기타';
  const t = String(o.type ?? ''); const type = (t === 'in' || t === '수입') ? 'in' : 'out';
  if (!amount && !fee && !o.item) return null;
  return { id: String(o.id ?? uid()), cat, item: String(o.item ?? ''), date: toDate(o.date), type, amount, fee: type === 'in' ? fee : 0,
           note: String(o.note ?? ''), created: o.created ?? Date.now() };
}
function loadLedger(){
  try { const a = JSON.parse(localStorage.getItem(LKEY)); if (Array.isArray(a)) return a.map(normLedger).filter(Boolean); } catch(e){}
  return [];
}
let ledger = loadLedger();
const saveLedger = () => localStorage.setItem(LKEY, JSON.stringify(ledger));
const lNet = e => e.type === 'in' ? e.amount - e.fee : -e.amount;
const nf = n => Number(n).toLocaleString('ko-KR') + '원';
const sgn = n => (n > 0 ? '+' : n < 0 ? '-' : '') + nf(Math.abs(n));
const num = n => Number(n).toLocaleString('ko-KR');
function lAgg(list){
  let inc = 0, exp = 0;
  list.forEach(e => { if (e.type === 'in') inc += e.amount - e.fee; else exp += e.amount; });
  return { inc, exp, net: inc - exp, n: list.length };
}
const curYear = () => String(new Date().getFullYear());
let lYear = curYear(), lEditId = null, lType = 'in';
function renderLedger(){
  const years = [...new Set([...ledger.filter(e => e.date).map(e => e.date.slice(0, 4)), curYear()])].sort().reverse();
  if (lYear !== 'all' && !years.includes(lYear)) lYear = curYear();
  $('#lYear').innerHTML = '<option value="all">전체</option>' + years.map(y => `<option value="${y}"${y === lYear ? ' selected' : ''}>${y}년</option>`).join('');
  $('#lYear').value = lYear;
  const list = ledger.filter(e => lYear === 'all' || (e.date || '').startsWith(lYear))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.created - a.created);
  const s = lAgg(list);
  $('#lSum').innerHTML = `<div><span>수입</span><b>${nf(s.inc)}</b></div><div><span>지출</span><b>${nf(s.exp)}</b></div><div class="${s.net < 0 ? 'neg' : ''}"><span>순액</span><b>${sgn(s.net)}</b></div>`;
  $('#lList').innerHTML = `<div class="card ltWrap"><table class="ltb"><thead><tr><th class="cd">일자</th><th class="cc">분류</th><th>상세내용</th><th class="ca">금액</th></tr></thead><tbody>` +
    (list.length ? list.map(e => { const v = lNet(e);
      return `<tr data-id="${esc(e.id)}"><td class="cd">${fmtDate(e.date)}</td><td class="cc">${esc(e.cat)}</td><td class="ct">${esc(e.item)}</td><td class="ca${v < 0 ? ' out' : ''}">${num(v)}</td></tr>`; }).join('')
      : '<tr><td class="empty" colspan="4">내역이 없어요</td></tr>') + `</tbody></table></div>`;
}
$('#lYear').addEventListener('change', e => { lYear = e.target.value; renderLedger(); });
$('#lList').addEventListener('click', e => { const r = e.target.closest('tr[data-id]'); if (r) openLEdit(r.dataset.id); });
$('#btnLNew').addEventListener('click', () => openLEdit(null));
const LF = $('#lf');
LF.cat.innerHTML = '<option value="">선택</option>' + LCATS.map(x => `<option>${x}</option>`).join('');
function setType(t){ lType = t; document.querySelectorAll('#typeSeg button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); $('#feeFld').classList.toggle('hidden', t !== 'in'); }
$('#typeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setType(b.dataset.t); });
const commas = el => { const n = el.value.replace(/[^\d]/g, ''); el.value = n ? Number(n).toLocaleString('ko-KR') : ''; };
LF.amount.addEventListener('input', () => commas(LF.amount));
LF.fee.addEventListener('input', () => commas(LF.fee));
function localToday(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function openLEdit(id){
  lEditId = id;
  const e = id ? ledger.find(x => x.id === id) : null;
  $('#lEditTitle').textContent = e ? '가계부 수정' : '가계부 내역 추가';
  LF.cat.value = e?.cat || ''; LF.item.value = e?.item || ''; LF.date.value = e ? e.date : localToday();
  LF.amount.value = e?.amount ? e.amount.toLocaleString('ko-KR') : ''; LF.fee.value = e?.fee ? e.fee.toLocaleString('ko-KR') : '';
  LF.note.value = e?.note || '';
  setType(e ? e.type : 'in');
  $('#btnLDel').classList.toggle('hidden', !e);
  show('ledit');
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
$('#btnLCancel').addEventListener('click', () => { renderLedger(); show('ledger'); });
$('#btnLDel').addEventListener('click', () => {
  if (!lEditId || !confirm('이 내역을 삭제할까요?')) return;
  ledger = ledger.filter(x => x.id !== lEditId); saveLedger(); renderLedger(); show('ledger');
});
LF.addEventListener('submit', e => {
  e.preventDefault();
  if (!LF.cat.value) { alert('분류를 선택해 주세요.'); return; }
  if (!LF.date.value) { alert('일자를 입력해 주세요.'); return; }
  const amount = toInt(LF.amount.value);
  if (!amount) { alert('금액을 입력해 주세요.'); return; }
  const old = lEditId ? ledger.find(x => x.id === lEditId) : null;
  const rec = { id: old ? old.id : uid(), cat: LF.cat.value, item: LF.item.value.trim(), date: LF.date.value, type: lType,
    amount, fee: lType === 'in' ? toInt(LF.fee.value) : 0, note: LF.note.value.trim(), created: old ? old.created : Date.now() };
  if (old) ledger[ledger.indexOf(old)] = rec; else ledger.push(rec);
  saveLedger();
  if (lYear !== 'all') lYear = rec.date.slice(0, 4);
  renderLedger(); show('ledger');
});

/* ---------- 통계 ---------- */
let statYear = null, lStatYear = null;
function bars(map, limit){
  let ent = Object.entries(map).sort((a, b) => b[1] - a[1]); if (limit) ent = ent.slice(0, limit);
  if (!ent.length) return '<p class="muted">데이터 없음</p>';
  const mx = Math.max(...ent.map(e => e[1]));
  return ent.map(([k, v]) => `<div class="bar"><span class="k">${esc(k)}</span><span class="t"><i style="width:${v / mx * 100}%"></i></span><span class="v">${v}</span></div>`).join('');
}
const count = (arr, f) => arr.reduce((m, b) => { const k = f(b); if (k) m[k] = (m[k] || 0) + 1; return m; }, {});
function lRows(rows){
  const mx = Math.max(1, ...rows.map(r => Math.abs(r[1].net)));
  return rows.map(([k, a]) => `<div class="lrow"><span class="k">${esc(k)}</span><span class="t"><i class="${a.net < 0 ? 'neg' : ''}" style="width:${Math.abs(a.net) / mx * 100}%"></i></span>
    <span class="v${a.net < 0 ? ' neg' : ''}">${a.n ? sgn(a.net) : '-'}</span></div>`).join('');
}
function ledgerStatsHTML(){
  const years = [...new Set(ledger.filter(e => e.date).map(e => e.date.slice(0, 4)))].sort().reverse();
  if (!lStatYear || !years.includes(lStatYear)) lStatYear = years.includes(curYear()) ? curYear() : years[0];
  const head = '<h2 class="subH">독서 가계부</h2>';
  if (!years.length) return head + '<div class="card sCard"><p class="muted" style="margin:0">가계부 내역이 없어요</p></div>';
  const yearRows = years.map(y => [y + '년', lAgg(ledger.filter(e => e.date.startsWith(y)))]);
  const inYear = ledger.filter(e => e.date.startsWith(lStatYear));
  const monthRows = Array.from({length: 12}, (_, i) => [(i + 1) + '월', lAgg(inYear.filter(e => +e.date.slice(5, 7) === i + 1))]);
  const catRows = LCATS.map(c => [c, lAgg(inYear.filter(e => e.cat === c))]).filter(r => r[1].n)
    .sort((a, b) => Math.abs(b[1].net) - Math.abs(a[1].net));
  return head + `
    <div class="card sCard"><h3>연도별 <span class="muted" style="margin:0;font-weight:400">단위: 원</span></h3>
      <table class="ltbl"><thead><tr><th>년도</th><th>수입</th><th>지출</th><th>총액</th></tr></thead><tbody>${yearRows.map(([k, a]) =>
        `<tr><td>${k}</td><td>${num(a.inc)}</td><td>${num(a.exp)}</td><td class="tot${a.net < 0 ? ' neg' : ''}">${num(a.net)}</td></tr>`).join('')}</tbody></table></div>
    <div class="card sCard"><h3>월별 <select id="lySel">${years.map(y => `<option${y === lStatYear ? ' selected' : ''}>${y}</option>`).join('')}</select></h3>${lRows(monthRows)}</div>
    <div class="card sCard"><h3>분류별 <span class="muted" style="margin:0;font-weight:400">${lStatYear}년</span></h3>${catRows.length ? lRows(catRows) : '<p class="muted">데이터 없음</p>'}</div>
    <p class="muted small">수입 : 세금/수수료 제외 금액</p>`;
}
function renderStats(){
  const done = books.filter(isDone);
  const years = [...new Set(done.filter(b => b.deadline).map(b => b.deadline.slice(0, 4)))].sort().reverse();
  if (!statYear || !years.includes(statYear)) statYear = years.includes(curYear()) ? curYear() : years[0];
  const yMap = count(done, b => b.deadline ? b.deadline.slice(0, 4) + '년' : '');
  const mArr = Array(12).fill(0); done.forEach(b => { if (statYear && b.deadline && b.deadline.startsWith(statYear)) mArr[+b.deadline.slice(5, 7) - 1]++; });
  const mMax = Math.max(1, ...mArr);
  const rated = done.filter(b => b.rating > 0);
  const dist = {}; for (let r = 5; r >= 0.5; r -= 0.5) dist[rfmt(r)] = 0; rated.forEach(b => dist[rfmt(b.rating)]++);
  const dMax = Math.max(1, ...Object.values(dist));
  const top = rated.slice().sort((a, b) => b.rating - a.rating || (b.deadline || '').localeCompare(a.deadline || '')).slice(0, 5);
  $('#stats').innerHTML = `
    <div class="card sCard"><h3>연도별 읽은 책</h3>${bars(yMap)}</div>
    <div class="card sCard"><h3>월별 읽은 책 ${years.length ? `<select id="ySel">${years.map(y => `<option${y === statYear ? ' selected' : ''}>${y}</option>`).join('')}</select>` : ''}</h3>
      <div class="months">${mArr.map((v, i) => `<div class="mcol">${v ? `<b>${v}</b>` : ''}<i style="height:${v / mMax * 80}%"></i>${i + 1}</div>`).join('')}</div></div>
    <div class="card sCard"><h3>장르별</h3>${bars(count(done, b => b.genre || '미분류'))}</div>
    <div class="card sCard"><h3>출처별</h3>${bars(count(done, b => b.source || '미분류'))}</div>
    <div class="card sCard"><h3>출판사별 <span class="muted" style="margin:0;font-weight:400">TOP 10</span></h3>${bars(count(done, b => b.publisher), 10)}</div>
    <div class="card sCard"><h3>별점 분포 <span class="muted" style="margin:0;font-weight:400">${rated.length}권</span></h3>
      ${rated.length ? Object.entries(dist).map(([k, v]) => `<div class="bar"><span class="k">★ ${k}</span><span class="t"><i style="width:${v / dMax * 100}%"></i></span><span class="v">${v}</span></div>`).join('') : '<p class="muted">데이터 없음</p>'}</div>
    <div class="card sCard"><h3>별점 TOP 5</h3>${top.length ? `<ul class="top5">${top.map(b => `<li><span>${esc(b.title)}</span><span class="r">★ ${rfmt(b.rating)}</span></li>`).join('')}</ul>` : '<p class="muted">데이터 없음</p>'}</div>
    <p class="muted small">완료된 책 기준 · 연도/월은 마감일 기준</p>
    ${ledgerStatsHTML()}`;
  const ys = $('#ySel'); if (ys) ys.addEventListener('change', () => { statYear = ys.value; renderStats(); });
  const ly = $('#lySel'); if (ly) ly.addEventListener('change', () => { lStatYear = ly.value; renderStats(); });
}

/* ---------- 백업 (독서 기록 + 가계부) ---------- */
$('#btnExport').addEventListener('click', () => {
  const d = new Date(); const p = n => String(n).padStart(2, '0');
  const name = `BoooUk-백업-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`;
  const blob = new Blob([JSON.stringify({app: 'BoooUk', version: 49, exportedAt: d.toISOString(), books, ledger}, null, 2)], {type: 'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
});
// 불러오기: 파일에 들어 있는 항목만 교체하고, 들어 있지 않은 항목(독서 기록 또는 가계부)은 그대로 유지
$('#fileImp').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const obj = JSON.parse(rd.result);
      const arr = extractArray(obj);                                   // 독서 기록 (없으면 null)
      const nb = arr ? arr.map(normalize).filter(Boolean) : null;
      const nl = (obj && !Array.isArray(obj) && Array.isArray(obj.ledger)) ? obj.ledger.map(normLedger).filter(Boolean) : null;
      if (!nb && !nl) throw 0;
      const incoming = [nb && `독서 ${nb.length}권`, nl && `가계부 ${nl.length}건`].filter(Boolean).join(', ');
      const replaced = [nb && `독서 기록 ${books.length}권`, nl && `가계부 ${ledger.length}건`].filter(Boolean).join(', ');
      const kept = [!nb && '독서 기록', !nl && '가계부'].filter(Boolean).join(', ');
      const msg = `불러올 내용: ${incoming}\n교체되는 현재 기록: ${replaced}` + (kept ? `\n그대로 유지: ${kept}` : '') + '\n\n계속할까요?';
      if (!confirm(msg)) { e.target.value = ''; return; }
      if (nb) { books = nb; save(); }
      if (nl) { ledger = nl; saveLedger(); }
      if (nb) { filter = 'todo'; renderList(); show('list'); }
      else { renderLedger(); show('ledger'); }                        // 가계부만 불러온 경우 가계부 화면으로
    } catch (err) { alert('백업 파일을 읽을 수 없어요.'); }
    e.target.value = '';
  };
  rd.readAsText(file);
});

$('#brand').addEventListener('click', () => { filter = 'todo'; renderList(); show('list'); });
renderList(); show('list');
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
