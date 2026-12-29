(()=>{'use strict';
const $=id=>document.getElementById(id),KEY='my-review-diary-v1',wide={matches:false,addEventListener(){}};
const SRC=[['협찬','🎀','sp'],['대출','📚','lo'],['구입','🛒','bu'],['선물','🎁','gi'],['기타','','sh']];
const srcOf=s=>SRC.find(x=>x[0]===s);
let srcSel='';
const tag=(s,small)=>{const x=srcOf(s);if(!x)return el('span');return el('span',{className:'tag t-'+x[2]+(small?' sm':''),textContent:x[0]})};
const GENRES=['한국소설','외국소설','세계문학','에세이','인문사회역사','예술여행','청소년만화','SF판타지','스미추','자기계발경제','기타'];
let genreSel='';
const PLAT=[['pic','Pic'],['blog','Blog'],['insta','Inst'],['store','Store']];
let books=[];try{books=JSON.parse(localStorage.getItem(KEY)||'[]');if(!Array.isArray(books))books=[]}catch{}
books.forEach(b=>{if(b.source==='나눔')b.source='기타';if(b.genre==='스릴러')b.genre='스미추'});
let editing=null,current='list',sortKey='due',sortDir=1;
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const ALLK=['pic','blog','insta','store'];
const req=b=>Array.isArray(b.req)&&b.req.length?b.req.filter(k=>ALLK.includes(k)):ALLK;
const done=b=>req(b).every(k=>b[k]);
const dday=b=>{if(!b.due||done(b))return'';const d=Math.round((new Date(b.due+'T00:00')-new Date(today()+'T00:00'))/864e5);return(d<0?'D+':'D-')+String(Math.abs(d)).padStart(2,'0')};
const ymd=d=>d?d.slice(2).replace(/-/g,'/'):'';
const money=n=>Number(n||0).toLocaleString('ko-KR')+'원';
const el=(t,props={},...kids)=>{const e=document.createElement(t);Object.assign(e,props);e.append(...kids);return e};
function persist(){try{localStorage.setItem(KEY,JSON.stringify(books));return true}catch{alert('저장 공간이 부족합니다. 백업 후 기록을 정리해 주세요.');return false}}
function tab(t){current=t;const split=wide.matches&&(t==='list'||t==='add');document.querySelector('main').classList.toggle('split',split);
 document.querySelectorAll('main section').forEach(s=>s.hidden=!(s.id===t||(split&&(s.id==='list'||s.id==='add'))));
 document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===t||(split&&b.dataset.tab==='list')));
 if(t==='list'||split)render();if(t==='stats')stats();}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{tab(b.dataset.tab);if(!wide.matches)scrollTo(0,0)}));
wide.addEventListener('change',()=>tab(current));
function reset(){editing=null;setSrc('');setGenre('');$('form').reset();$('fee').value=0;$('formheading').textContent='새 책 등록';$('msg').textContent=''}
function setSrc(s){srcSel=s;$('source').value=s}
$('source').append(el('option',{value:'',textContent:'선택'}),...SRC.map(s=>el('option',{value:s[0],textContent:s[0]})));$('source').onchange=e=>srcSel=e.target.value;
function setGenre(g){genreSel=g;$('genre').value=g}
$('genre').append(el('option',{value:'',textContent:'선택'}),...GENRES.map(g=>el('option',{value:g,textContent:g})));$('genre').onchange=e=>genreSel=e.target.value;
$('clearbtn').onclick=()=>{reset();location.reload()};
function startEdit(b){editing=b.id;$('info').value=[b.title,b.author,b.publisher].map(x=>x||'').join('\n').replace(/\n+$/,'');['due','fee','reply'].forEach(k=>$(k).value=b[k]??'');PLAT.forEach(([k])=>$(k).checked=req(b).includes(k));setSrc(b.source||'');setGenre(b.genre||'');$('url').value=b.url||'';$('formheading').textContent='책 정보 수정';tab(wide.matches?'list':'add');$('add').scrollIntoView({behavior:'smooth'});$('info').focus({preventScroll:true})}
function remove(b){if(confirm(`'${b.title}'을(를) 삭제할까요?`)){books=books.filter(x=>x.id!==b.id);if(editing===b.id)reset();persist();render()}}
function stars(b){const v=Math.max(0,Math.min(5,Number(b.rating)||0));
 const fill=el('span',{className:'sfill',textContent:'★★★★★'}),box=el('span',{className:'stars',tabIndex:0},el('span',{className:'sbg',textContent:'★★★★★'}),fill);
 fill.style.width=(v/5*100)+'%';box.setAttribute('role','slider');box.setAttribute('aria-label',b.title+' 별점');box.setAttribute('aria-valuemin','0');box.setAttribute('aria-valuemax','5');box.setAttribute('aria-valuenow',String(v));box.title=v?v+'점':'별점 없음';
 const set=n=>{n=Math.max(0,Math.min(5,Math.round(n*2)/2));b.rating=n;persist();render()};
 box.addEventListener('click',e=>{const r=box.getBoundingClientRect();let n=Math.ceil(((e.clientX-r.left)/r.width)*10)/2;n=Math.max(.5,Math.min(5,n));set(n===v?0:n)});
 box.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowUp'){e.preventDefault();set(v+.5)}else if(e.key==='ArrowLeft'||e.key==='ArrowDown'){e.preventDefault();set(v-.5)}});
 return box}
function checkbox(b,k,label){const c=el('input',{type:'checkbox',checked:!!b[k]});c.setAttribute('aria-label',b.title+' '+label);c.addEventListener('change',()=>{b[k]=c.checked;persist();render()});return c}
function filtered(){const f=$('status').value,q=$('filtertext').value.trim().toLowerCase();
 return books.filter(b=>((b.title||'')+' '+(b.publisher||'')+' '+(b.author||'')).toLowerCase().includes(q)&&(f==='all'||f==='done'&&done(b)||f==='active'&&!done(b)||f==='late'&&!done(b)&&b.due&&b.due<today()))
 .sort((a,b)=>{const da=done(a),db=done(b);if(da!==db)return da?1:-1;
  // 완료 항목: 기본 정렬일 때 최근 마감일 순(마감일 없는 책은 맨 뒤)
  if(da&&sortKey==='due'&&sortDir===1){if(!a.due!==!b.due)return a.due?-1:1;return (b.due||'').localeCompare(a.due||'')}
  let x=a[sortKey],y=b[sortKey];if(sortKey==='fee')return(Number(x||0)-Number(y||0))*sortDir;x=x||'\uffff';y=y||'\uffff';return x.localeCompare(y,'ko')*sortDir})}
function render(){$('count').textContent=String(books.length).padStart(2,'0');$('active').textContent=String(books.filter(b=>!done(b)).length).padStart(2,'0');$('sum').textContent=money(books.reduce((a,b)=>a+Number(b.fee||0),0));
 const list=$('books'),rows=filtered();list.replaceChildren();if(!rows.length){list.append(el('p',{className:'muted',textContent:'표시할 책이 없습니다.'}));return}
 const cls=b=>done(b)?'done':(b.due&&b.due<today()?'late':(req(b).includes('pic')&&b.pic?'ready':''));
 const mk=(b,txt,cl,lab,fn)=>{const x=el('button',{type:'button',className:cl,textContent:txt,title:lab});x.setAttribute('aria-label',b.title+' '+lab);x.onclick=()=>fn(b);return x};
 const eb=b=>mk(b,'Edit','alt','수정',startEdit),db=b=>mk(b,'Del','danger','삭제',remove);
 if(wide.matches){const cols=[['source','출처'],['title','책제목'],['author','저자'],['publisher','출판사'],['due','마감일'],['reply','회신'],['','Pic'],['','Blog'],['','Inst'],['','Store'],['fee','원고료'],['','Edit'],['','Del']];
  const thead=el('tr');cols.forEach(([k,n],i)=>{const th=el('th',{textContent:n+(k&&k===sortKey?(sortDir>0?' ▲':' ▼'):'')});if(i===0||i>=6&&i<=9||i>=11)th.className='c';if(k)th.onclick=()=>{sortDir=sortKey===k?-sortDir:1;sortKey=k;render()};thead.append(th)});
  const tb=el('tbody');rows.forEach(b=>{const td=(...k)=>el('td',{},...k),tdc=x=>el('td',{className:'c'},x);
   tb.append(el('tr',{className:cls(b)},tdc(tag(b.source)),td(el('strong',{textContent:b.title})),td(b.author||'-'),td(b.publisher||'-'),td(ymd(b.due)||'-'),td(b.reply||'-'),...PLAT.map(([k,n])=>tdc(req(b).includes(k)?checkbox(b,k,n):el('span'))),td(Number(b.fee)>0?money(b.fee):''),tdc(eb(b)),tdc(db(b))))});
  list.append(el('table',{},el('thead',{},thead),tb));return}
 rows.forEach(b=>{const checks=el('div',{className:'checks'});PLAT.filter(([k])=>req(b).includes(k)).forEach(([k,n])=>checks.append(el('label',{},checkbox(b,k,n),' '+n)));
  list.append(el('div',{className:'book '+cls(b)},(()=>{const d=done(b)?'Complete':dday(b),box=el('div',{className:'dday'+(done(b)?' cpl':'')},el('span',{className:'dd',textContent:d}));if(d&&srcOf(b.source))box.append(el('span',{className:'sep'}));box.append(tag(b.source,true));return box})(),el('div',{className:'bmain'},
   el('div',{className:'r1'},el('strong',{textContent:b.title}),el('div',{className:'acts'},eb(b),db(b))),
   el('div',{className:'r2 muted',textContent:[b.author,b.publisher,Number(b.fee)>0?money(b.fee):''].filter(Boolean).join(', ')}),
   el('div',{className:'r3'},el('span',{className:'muted',textContent:[ymd(b.due),b.reply].filter(Boolean).join(', ')}),checks,stars(b)))))})}
function bars(title,rows,unit='권'){const max=Math.max(1,...rows.map(r=>r[1]));const box=el('div',{className:'sbox'},el('h3',{textContent:title}));
 if(!rows.length){box.append(el('p',{className:'muted',textContent:'데이터가 없습니다.'}));return box}
 rows.forEach(([k,v,cls])=>{const bar=el('div',{className:'bar'+(cls?' '+cls:'')});bar.style.width=(v/max*100)+'%';box.append(el('div',{className:'srow'},el('span',{className:'sk',textContent:k}),el('div',{className:'strack'},bar),el('span',{className:'sv',textContent:v+unit})))});return box}
function stats(){const fin=books.filter(b=>done(b)),dated=fin.filter(b=>/^\d{4}-\d{2}/.test(b.due||''));
 const years=[...new Set(dated.map(b=>b.due.slice(0,4)))].sort().reverse();const sel=$('statyear'),prev=sel.value;
 sel.replaceChildren(el('option',{value:'all',textContent:'전체 기간'}),...years.map(y=>el('option',{value:y,textContent:y+'년'})));
 sel.value=[...sel.options].some(o=>o.value===prev)?prev:(years[0]||'all');const Y=sel.value;
 const scope=Y==='all'?fin:dated.filter(b=>b.due.startsWith(Y));const cnt=(arr,f)=>{const m=new Map();arr.forEach(b=>{const k=f(b);m.set(k,(m.get(k)||0)+1)});return m};
 const body=$('statbody');body.replaceChildren();
 const fee=scope.reduce((a,b)=>a+Number(b.fee||0),0);
 body.append(el('div',{className:'kpis'},...[['읽은 책',scope.length+'권'],['원고료',money(fee)],['진행 중',books.filter(b=>!done(b)).length+'권']].map(([k,v])=>el('div',{className:'kpi'},el('span',{textContent:k}),el('strong',{textContent:v})))));
 body.append(bars('연도별',[...cnt(dated,b=>b.due.slice(0,4))].sort((a,b)=>b[0].localeCompare(a[0])).map(([k,v])=>[k+'년',v,k===Y?'hl':''])));
 if(Y!=='all'){const m=cnt(scope,b=>Number(b.due.slice(5,7)));body.append(bars(Y+'년 월별',Array.from({length:12},(_,i)=>[(i+1)+'월',m.get(i+1)||0])))}
 const sm=cnt(scope,b=>b.source||'미지정');body.append(bars('출처별',[...SRC.map(s=>[s[0],sm.get(s[0])||0,'']),['미지정',sm.get('미지정')||0,'none']].filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1])));
 const gm=cnt(scope,b=>b.genre||'미지정');body.append(bars('장르별',[...GENRES,'미지정'].map(g=>[g,gm.get(g)||0,g==='미지정'?'none':'']).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1])));
 const pm=[...cnt(scope.filter(b=>b.publisher),b=>b.publisher)].sort((a,b)=>b[1]-a[1]);
 body.append(bars('출판사별 TOP 10',pm.slice(0,10)));
 const noPub=scope.filter(b=>!b.publisher).length;if(noPub)body.append(el('p',{className:'muted',textContent:`출판사 미입력 ${noPub}권은 출판사별 집계에서 제외했습니다.`}));
 const nod=fin.length-dated.length;if(nod&&Y==='all')body.append(el('p',{className:'muted',textContent:`마감일이 없는 완료 도서 ${nod}권은 연도·월별 집계에서 제외했습니다.`}))}
$('statyear').addEventListener('change',stats);
['status','filtertext'].forEach(k=>$(k).addEventListener(k==='status'?'change':'input',render));
$('form').onsubmit=e=>{e.preventDefault();const b={};const ln=$('info').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);b.title=(ln[0]||'').slice(0,200);b.author=ln[1]||'';b.publisher=ln.slice(2).join(' ');
 b.due=$('due').value.trim();b.source=srcSel;b.genre=genreSel;b.url=$('url').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).join('\n').slice(0,4000);b.reply=$('reply').value;if(editing){const o=books.find(x=>x.id===editing);if(o){if(o.start)b.start=o.start;if(o.reply&&!b.reply&&![...$('reply').options].some(op=>op.value===o.reply))b.reply=o.reply}}
 b.req=PLAT.map(([k])=>k).filter(k=>$(k).checked);if(!b.req.length){$('msg').textContent='Pic·Blog·Inst·Store 중 진행할 항목을 하나 이상 선택해 주세요.';return}
 {const o=editing&&books.find(x=>x.id===editing);ALLK.forEach(k=>b[k]=!!(o&&o[k]))}
 b.fee=Number($('fee').value||0);
 if(!b.title){$('msg').textContent='책 제목을 입력해 주세요.';return}
 if(!Number.isSafeInteger(b.fee)||b.fee<0||b.fee>1e9){$('msg').textContent='원고료를 0 이상의 정수로 입력해 주세요.';return}
 b.id=editing||(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2));const old=books;books=editing?books.map(x=>x.id===editing?b:x):[...books,b];
 if(persist()){location.reload()}else books=old};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,books},null,2)],{type:'application/json'})),a=el('a',{href:url,download:'서평다이어리-백업-'+today()+'.json'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('import').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>50e6)throw Error('파일이 너무 큽니다.');const data=JSON.parse(await f.text());
 if(data.version!==1||!Array.isArray(data.books)||data.books.some(b=>!b||typeof b.title!=='string'||typeof b.id!=='string'))throw Error('올바른 백업 파일이 아닙니다.');
 if(!confirm('현재 기록을 백업 파일로 대체할까요?'))return;const prev=books;books=data.books;if(persist()){$('backupmsg').textContent=`복원 완료 (${books.length}권)`;render()}else books=prev}
 catch(err){$('backupmsg').textContent=err.message||'복원 실패'}e.target.value=''};
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
tab('list')})();
