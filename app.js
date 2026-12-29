(()=>{'use strict';
const $=id=>document.getElementById(id),KEY='my-review-diary-v1';
const el=(t,props={},...kids)=>{const e=document.createElement(t);Object.assign(e,props);e.append(...kids);return e};
const SRC=['협찬','대출','구입','선물','기타'];
const GENRES=['한국소설','외국소설','세계문학','에세이','인문사회역사','예술여행','청소년만화','SF판타지','스미추','자기계발경제','기타'];
const PLAT=[['pic','P','Pic'],['blog','B','Blog'],['insta','I','Inst'],['store','S','Store']];
const ALLK=PLAT.map(p=>p[0]);
let books=[];try{books=JSON.parse(localStorage.getItem(KEY)||'[]');if(!Array.isArray(books))books=[]}catch{}
books.forEach(b=>{if(b.source==='나눔')b.source='기타';if(b.genre==='스릴러')b.genre='스미추';if(String(b.genre||'').toLowerCase()==='sf판타지')b.genre='SF판타지'});
let editing=null,current='list';
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const req=b=>Array.isArray(b.req)&&b.req.length?b.req.filter(k=>ALLK.includes(k)):ALLK;
const done=b=>req(b).every(k=>b[k]);
const dday=b=>{if(!b.due)return'';const d=Math.round((new Date(b.due+'T00:00')-new Date(today()+'T00:00'))/864e5);return(d<0?'D+':'D-')+String(Math.abs(d)).padStart(2,'0')};
const ymd=d=>d?d.slice(2).replace(/-/g,'/'):'';
const money=n=>Number(n||0).toLocaleString('ko-KR')+'원';
function persist(){try{localStorage.setItem(KEY,JSON.stringify(books));return true}catch{alert('저장 공간이 부족합니다. 백업 후 기록을 정리해 주세요.');return false}}
function tab(t){current=t;document.querySelectorAll('main section').forEach(s=>s.hidden=s.id!==t);
 document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));
 if(t==='list')render();if(t==='stats')stats()}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{tab(b.dataset.tab);scrollTo(0,0)}));
// 드롭다운
$('genre').append(el('option',{value:'',textContent:'선택'}),...GENRES.map(g=>el('option',{value:g,textContent:g})));
$('source').append(el('option',{value:'',textContent:'선택'}),...SRC.map(s=>el('option',{value:s,textContent:s})));
function reset(){editing=null;$('form').reset();$('fee').value=0;ALLK.forEach(k=>$(k).checked=true);$('formheading').textContent='새 책 등록';$('msg').textContent=''}
$('clearbtn').onclick=()=>{reset();location.reload()};
function setSelect(id,v){const s=$(id);if(v&&![...s.options].some(o=>o.value===v))s.append(el('option',{value:v,textContent:v}));s.value=v||''}
function startEdit(b){editing=b.id;$('info').value=[b.title,b.author,b.publisher].map(x=>x||'').join('\n').replace(/\n+$/,'');
 $('due').value=b.due||'';$('fee').value=b.fee??0;setSelect('reply',b.reply);setSelect('genre',b.genre);setSelect('source',b.source);
 ALLK.forEach(k=>$(k).checked=req(b).includes(k));$('url').value=b.url||'';$('formheading').textContent='책 정보 수정';$('msg').textContent='';tab('add');$('info').focus({preventScroll:true})}
function remove(b){if(confirm(`'${b.title}'을(를) 삭제할까요?`)){books=books.filter(x=>x.id!==b.id);if(editing===b.id)reset();persist();render()}}
function circle(b,k,letter,name){const i=el('input',{type:'checkbox',checked:!!b[k]});i.setAttribute('aria-label',b.title+' '+name);
 i.addEventListener('change',()=>{b[k]=i.checked;persist();render()});return el('label',{className:'circ',title:name},i,el('span',{textContent:letter}))}
function stars(b){const v=Math.max(0,Math.min(5,Number(b.rating)||0));
 const fill=el('span',{className:'sfill',textContent:'★★★★★'}),box=el('span',{className:'stars',tabIndex:0},el('span',{className:'sbg',textContent:'★★★★★'}),fill);
 fill.style.width=(v/5*100)+'%';box.setAttribute('role','slider');box.setAttribute('aria-label',b.title+' 별점');box.setAttribute('aria-valuemin','0');box.setAttribute('aria-valuemax','5');box.setAttribute('aria-valuenow',String(v));box.title=v?v+'점':'별점 없음';
 const set=n=>{n=Math.max(0,Math.min(5,Math.round(n*2)/2));b.rating=n;persist();render()};
 box.addEventListener('click',e=>{const r=box.getBoundingClientRect();let n=Math.ceil(((e.clientX-r.left)/r.width)*10)/2;n=Math.max(.5,Math.min(5,n));set(n===v?0:n)});
 box.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowUp'){e.preventDefault();set(v+.5)}else if(e.key==='ArrowLeft'||e.key==='ArrowDown'){e.preventDefault();set(v-.5)}});
 return box}
function filtered(){const f=$('status').value,q=$('filtertext').value.trim().toLowerCase();
 return books.filter(b=>((b.title||'')+' '+(b.publisher||'')+' '+(b.author||'')).toLowerCase().includes(q)&&(f==='all'||f==='done'&&done(b)||f==='active'&&!done(b)||f==='late'&&!done(b)&&b.due&&b.due<today()))
 .sort((a,b)=>{const da=done(a),db=done(b);if(da!==db)return da?1:-1;
  if(!a.due!==!b.due)return a.due?-1:1;
  return da?(b.due||'').localeCompare(a.due||''):(a.due||'').localeCompare(b.due||'')})}
function render(){$('count').textContent=String(books.length).padStart(2,'0');$('active').textContent=String(books.filter(b=>!done(b)).length).padStart(2,'0');$('sum').textContent=money(books.reduce((a,b)=>a+Number(b.fee||0),0));
 const list=$('books'),rows=filtered();list.replaceChildren();if(!rows.length){list.append(el('p',{className:'muted',textContent:'표시할 책이 없습니다.'}));return}
 const cls=b=>done(b)?'done':(b.due&&b.due<today()?'late':(req(b).includes('pic')&&b.pic?'ready':''));
 const mk=(b,txt,cl,lab,fn)=>{const x=el('button',{type:'button',className:cl,textContent:txt,title:lab});x.setAttribute('aria-label',b.title+' '+lab);x.onclick=()=>fn(b);return x};
 rows.forEach(b=>{const fin=done(b),d=fin?'Complete':dday(b);
  const left=el('div',{className:'dday'+(fin?' cpl':'')},el('span',{className:'dd',textContent:d}));
  if(d&&b.source)left.append(el('span',{className:'sep'}));if(b.source)left.append(el('span',{className:'tag',textContent:b.source}));
  const circs=el('div',{className:'circs'},...PLAT.filter(([k])=>req(b).includes(k)).map(([k,l,n])=>circle(b,k,l,n)));
  list.append(el('div',{className:'book '+cls(b)},left,el('div',{className:'bmain'},
   el('div',{className:'r1'},el('strong',{textContent:b.title}),el('div',{className:'acts'},mk(b,'Edit','alt','수정',startEdit),mk(b,'Del','danger','삭제',remove))),
   el('div',{className:'r2 muted',textContent:[b.publisher,ymd(b.due),b.reply,Number(b.fee)>0?money(b.fee):''].filter(Boolean).join(', ')}),
   el('div',{className:'r3'},circs,stars(b)))))})}
['status','filtertext'].forEach(k=>$(k).addEventListener(k==='status'?'change':'input',render));
function bars(title,rows,unit='권'){const max=Math.max(1,...rows.map(r=>r[1]));const box=el('div',{className:'sbox'},el('h3',{textContent:title}));
 if(!rows.length){box.append(el('p',{className:'muted',textContent:'데이터가 없습니다.'}));return box}
 rows.forEach(([k,v,c])=>{const bar=el('div',{className:'bar'+(c?' '+c:'')});bar.style.width=(v/max*100)+'%';box.append(el('div',{className:'srow'},el('span',{className:'sk',textContent:k}),el('div',{className:'strack'},bar),el('span',{className:'sv',textContent:v+unit})))});return box}
function stats(){const fin=books.filter(done),dated=fin.filter(b=>/^\d{4}-\d{2}/.test(b.due||''));
 const years=[...new Set(dated.map(b=>b.due.slice(0,4)))].sort().reverse();const sel=$('statyear'),prev=sel.value;
 sel.replaceChildren(el('option',{value:'all',textContent:'전체 기간'}),...years.map(y=>el('option',{value:y,textContent:y+'년'})));
 sel.value=[...sel.options].some(o=>o.value===prev)?prev:(years[0]||'all');const Y=sel.value;
 const scope=Y==='all'?fin:dated.filter(b=>b.due.startsWith(Y));const cnt=(arr,f)=>{const m=new Map();arr.forEach(b=>{const k=f(b);m.set(k,(m.get(k)||0)+1)});return m};
 const body=$('statbody');body.replaceChildren();
 body.append(el('div',{className:'kpis'},...[['읽은 책',scope.length+'권'],['원고료',money(scope.reduce((a,b)=>a+Number(b.fee||0),0))],['진행 중',books.filter(b=>!done(b)).length+'권']].map(([k,v])=>el('div',{className:'kpi'},el('span',{textContent:k}),el('strong',{textContent:v})))));
 body.append(bars('연도별',[...cnt(dated,b=>b.due.slice(0,4))].sort((a,b)=>b[0].localeCompare(a[0])).map(([k,v])=>[k+'년',v,k===Y?'hl':''])));
 if(Y!=='all'){const m=cnt(scope,b=>Number(b.due.slice(5,7)));body.append(bars(Y+'년 월별',Array.from({length:12},(_,i)=>[(i+1)+'월',m.get(i+1)||0])))}
 const gm=cnt(scope,b=>b.genre||'미지정');body.append(bars('장르별',[...GENRES,'미지정'].map(g=>[g,gm.get(g)||0,g==='미지정'?'none':'']).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1])));
 const sm=cnt(scope,b=>b.source||'미지정');body.append(bars('출처별',[...SRC,'미지정'].map(s=>[s,sm.get(s)||0,s==='미지정'?'none':'']).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1])));
 {const rated=scope.filter(b=>Number(b.rating)>0);const box=el('div',{className:'sbox'},el('h3',{textContent:'별점'}));
  if(!rated.length)box.append(el('p',{className:'muted',textContent:'별점을 준 책이 없습니다.'}));
  else{const avg=rated.reduce((a,b)=>a+Number(b.rating),0)/rated.length;
   const f=el('span',{className:'sfill',textContent:'★★★★★'});f.style.width=(avg/5*100)+'%';
   box.append(el('div',{className:'ravg'},el('strong',{textContent:avg.toFixed(1)}),el('span',{className:'stars static'},el('span',{className:'sbg',textContent:'★★★★★'}),f),el('span',{className:'muted',textContent:`${rated.length}권 평가 · 미평가 ${scope.length-rated.length}권`})));
   const rm=cnt(rated,b=>Number(b.rating));const dist=[5,4.5,4,3.5,3,2.5,2,1.5,1,.5].map(v=>[v+'점',rm.get(v)||0]).filter(r=>r[1]>0);
   box.append(...[...bars('',dist).children].slice(1));
   const top=[...rated].sort((a,b)=>b.rating-a.rating||(b.due||'').localeCompare(a.due||'')).slice(0,5);
   box.append(el('div',{className:'rtop'},el('span',{className:'rtt',textContent:'높은 별점 TOP 5'}),...top.map((b,i)=>el('div',{className:'rti'},el('span',{className:'rn',textContent:i+1}),el('span',{className:'rt',textContent:b.title}),el('span',{className:'rs',textContent:'★ '+Number(b.rating).toFixed(1)})))))}
  body.append(box)}
 const pm=[...cnt(scope.filter(b=>b.publisher),b=>b.publisher)].sort((a,b)=>b[1]-a[1]);body.append(bars('출판사별 TOP 10',pm.slice(0,10)));
 const noPub=scope.filter(b=>!b.publisher).length;if(noPub)body.append(el('p',{className:'muted',textContent:`출판사 미입력 ${noPub}권은 출판사별 집계에서 제외했습니다.`}));
 const nod=fin.length-dated.length;if(nod&&Y==='all')body.append(el('p',{className:'muted',textContent:`마감일이 없는 완료 도서 ${nod}권은 연도·월별 집계에서 제외했습니다.`}))}
$('statyear').addEventListener('change',stats);
$('form').onsubmit=e=>{e.preventDefault();const ln=$('info').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 const old=editing&&books.find(x=>x.id===editing);const b=old?{...old}:{};
 b.title=(ln[0]||'').slice(0,200);b.author=ln[1]||'';b.publisher=ln.slice(2).join(' ');
 b.due=$('due').value.trim();b.reply=$('reply').value;b.genre=$('genre').value;b.source=$('source').value;
 b.url=$('url').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).join('\n').slice(0,4000);
 b.req=ALLK.filter(k=>$(k).checked);ALLK.forEach(k=>b[k]=!!(old&&old[k]));b.fee=Number($('fee').value||0);
 if(!b.title){$('msg').textContent='책 제목을 입력해 주세요.';return}
 if(!b.req.length){$('msg').textContent='진행 항목(P·B·I·S)을 하나 이상 선택해 주세요.';return}
 if(!Number.isSafeInteger(b.fee)||b.fee<0||b.fee>1e9){$('msg').textContent='원고료를 0 이상의 정수로 입력해 주세요.';return}
 b.id=editing||(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2));
 const prev=books;books=editing?books.map(x=>x.id===editing?b:x):[...books,b];if(persist())location.reload();else books=prev};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,books},null,2)],{type:'application/json'})),a=el('a',{href:url,download:'서평다이어리-백업-'+today()+'.json'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('import').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>50e6)throw Error('파일이 너무 큽니다.');const data=JSON.parse(await f.text());
 if(data.version!==1||!Array.isArray(data.books)||data.books.some(b=>!b||typeof b.title!=='string'||typeof b.id!=='string'))throw Error('올바른 백업 파일이 아닙니다.');
 if(!confirm('현재 기록을 백업 파일로 대체할까요?'))return;const prev=books;books=data.books;if(persist()){$('backupmsg').textContent=`복원 완료 (${books.length}권)`;render()}else books=prev}
 catch(err){$('backupmsg').textContent=err.message||'복원 실패'}e.target.value=''};
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
tab('list')})();
