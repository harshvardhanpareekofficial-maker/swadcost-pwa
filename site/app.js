const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], app=$('#app'), modal=$('#dialog');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=2)=>v==null?'—':Number(v).toLocaleString('en-IN',{minimumFractionDigits:d,maximumFractionDigits:d});
const money=v=>v==null?'—':'₹'+fmt(v), count=v=>fmt(v,0), pc=v=>v==null?'—':(v>0?'+':'')+fmt(v)+'%', tone=v=>v>0?'pos':v<0?'neg':'muted';
const compact=v=>v>=1e7?fmt(v/1e7,2)+' Cr':v>=1e5?fmt(v/1e5,2)+' L':v>=1e3?fmt(v/1e3,1)+'K':count(v);
const day=(d,year=false)=>d?new Date(d+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',...(year?{year:'numeric'}:{})}):'—';
const I=(name,size=17)=>`<i data-lucide="${name}" style="width:${size}px;height:${size}px"></i>`;
const act=(a,t,c='',attrs='')=>`<button class="${c}" data-action="${a}" ${attrs}>${t}</button>`;
const icon=(a,ic,title,cls='')=>act(a,I(ic),cls+' icon',`title="${title}" aria-label="${title}"`);
const href=(url,label)=>!/^https:\/\//i.test(url)?esc(label):`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}${I('arrow-up-right',14)}</a>`;
const pill=(text,color='')=>`<span class="pill ${color}">${text}</span>`;
const row=(a,b)=>`<div class="pair"><span>${a}</span><strong>${b}</strong></div>`;
const title=(name,aux='')=>`<div class="paneltitle"><h2>${name}</h2>${aux}</div>`;
const stamp=r=>`<span class="chg ${tone(r.change)}">${I(r.change>=0?'trending-up':'trending-down',14)}${pc(r.change)}</span>`;
const icons=()=>lucide.createIcons({attrs:{'stroke-width':1.8}});
let M,S,stocks=[],page='Dashboard',section='Overview',sub='Forward test',cohort=0,watch=new Set(JSON.parse(localStorage.strataWatch||'[]')),toastTimer,scanTimer,detailToken=0;
const tabs={Dashboard:'layout-dashboard',Session:'activity',Explorer:'scan-search',Watchlist:'star',Results:'chart-no-axes-combined'};
let filter={q:'',type:'All stocks',sort:'rank',asc:true,p:0};
const motion=localStorage.getItem('strataMotion')??(matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'on');
document.body.classList.toggle('still',motion==='off');
$('#search kbd').textContent=/Mac/.test(navigator.platform)?'⌘ K':'Ctrl K';
function notice(msg){clearTimeout(toastTimer);$('#toast').textContent=msg;$('#toast').classList.add('visible');toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3900)}
function api(path){return deskData(path)}
function badge(r){
 let txt=esc(r.sym.slice(0,2)),color=['#177914','#1651b7','#7c4db5','#bb5433','#146481'][r.sym.charCodeAt(0)%5];
 if(r.sym==='YESBANK')return '<span class="logo yes"><b>YES</b><svg viewBox="0 0 20 30"><path stroke="#fa2844" stroke-width="3.2" fill="none" d="M1 14l6 8L19 2"/></svg></span>';
 if(r.sym==='ASTRAMICRO')return '<span class="logo astra"><svg viewBox="0 0 34 34" fill="none"><circle cx="17" cy="17" r="3" fill="#dad6ff"/><g stroke="#d3caff" stroke-width="1.5"><ellipse cx="17" cy="17" rx="14" ry="6" transform="rotate(-32 17 17)"/><ellipse cx="17" cy="17" rx="14" ry="6" transform="rotate(40 17 17)"/></g></svg></span>'
 if(r.sym==='ENGINERSIN')return '<span class="logo eil"><b>EIL</b></span>'
 if(r.sym==='INDUSINDBK')return '<span class="logo ind">'+I('landmark',21)+'</span>'
 if(r.sym==='EXIDEIND')return '<span class="logo exide"><b>EX</b></span>'
 return `<span class="logo" style="background:${color}">${txt}</span>`
}
function nav(){
 $('#nav').innerHTML=Object.entries(tabs).map(([t,i])=>`<button data-page="${t}" class="${page===t?'selected':''}">${I(i,17)}<span>${t}</span></button>`).join('')
}
function modalView(content,cls=''){
 app.hidden=true;modal.hidden=false;modal.className='toolpage '+cls;modal.innerHTML=backlink()+content;icons()
}
function dialogHead(t){return `<div class="dialogtitle"><h2>${t}</h2></div>`}
function loadDetails(k){return api('stock?id='+encodeURIComponent(k))}
async function start(first=true){
 try{
  let st=await api('status');
  if(!st.ready){if(st.error)throw Error(st.error);app.innerHTML='<div class="loading"><img src="mark.svg" width="47" alt="">'+esc(st.message)+'…</div>';setTimeout(start,900);return}
  let data=await api('market'),id=(page==='Dashboard'?data.picks[0]?.key:S?.key)||data.picks[0]?.key;
  stocks=await api('all');M=data;
  if(!stocks.some(r=>r.key===id))id=M.picks[0]?.key||stocks[0]?.key;
  S=await loadDetails(id);await showAddress(false);
  
 }catch(e){app.innerHTML=`<div class="loading">${esc(e.message)}${act('retry','Try again','btn')}</div>`}
}
function render(){
 nav();health();
 if(page==='Dashboard'||page==='Stock')editionPage(page==='Stock');
 else if(page==='Results')editionResults();
 else if(page==='Session')sessionPage();
 else explorer();
 icons();watchPrices()
}
function relief(){
 const lines=Array.from({length:24},(_,i)=>`<path d="M0 ${34+.9*i}C114 ${46+i} 135 ${-20+i*3} 238 ${28+i*1.5} S349 ${59-i*2.4} 426 ${34-i*1.15} S527 ${4+i*3.3} 598 ${24+1.7*i} S754 ${54-2*i} 900 33"/>`).join('');
 return `<svg class="relief" viewBox="0 0 900 78" preserveAspectRatio="none" aria-hidden="true"><g stroke="currentColor" stroke-width=".85" fill="none">${lines}</g></svg>`
}
function topbar(t,extra=''){
 const close=page==='Dashboard';
 return `<div class="topbar ${close?'mast':''}"><div class="row"><h1>${close?'The <em>Close</em>':t}</h1>${extra}${close?act('profile',`<span id="deskName">${esc(localStorage.strataDesk||'My desk')}</span>${I('pencil',12)}`,'byline','title="Name your research desk"'):''}</div>${close?relief():''}<div class="row meta"><span class="eod"><i></i>Score date</span><span class="date">${I('calendar-days',15)}${day(M.asof,true)}</span></div></div>`
}
function noteKey(){return 'strataNote.'+(memberInfo?memberInfo.uid+'.':'')+S.key}
function deskEditor(profile){
 const key=profile?'strataDesk':noteKey();
 const label=profile?'Desk name':esc(S.sym)+' · '+day(M.asof,true);
 const fields=profile?`<input id="entry" maxlength="30" placeholder="My desk" value="${esc(localStorage.getItem(key))}">`:`<textarea id="entry" rows="7" maxlength="5000" placeholder="What would change your view?">${esc(localStorage.getItem(key))}</textarea>`;
 modalView(dialogHead(profile?'Name your desk':'Analyst notes')+`<label for="entry" class="mono">${label}</label>${fields}<p>Saved in this browser on this device. Leave blank and save to clear.</p>${act('saveDesk',profile?'Save name':'Save note','primary')}`,'editor');
 $('#entry').focus();
 $('#dialog [data-action="saveDesk"]').onclick=()=>{
  const text=$('#entry').value.trim();
  if(text)localStorage.setItem(key,text);else localStorage.removeItem(key);
  if(profile&&$('#deskName'))$('#deskName').textContent=text||'My desk';
  else $('.journal')?.classList.toggle('written',!!text);
  goBack();notice(text?'Saved on this device':'Cleared')
 }
}
function scoreCard(){
 const r=S;
 return `<section class="panel score">${title('Signal score',icon('method','info','How scores work'))}
 ${ring(r.score,r.rank,M.eligible)}
 <div class="bars">${Object.entries(r.factors).map(([k,v],i)=>`<div><span>${k}</span><div class="track"><i style="width:${r.score==null?0:v}%;--color:${['#ffa064','#ff9b5e','#ff9256','#fa8552','#ef7948'][i]}"></i></div><b>${r.score==null?'—':v}</b></div>`).join('')}</div>
 ${act('stress',I('list-filter',17)+' Stress test '+I('arrow-up-right',15),'primary')}</section>`
}
function explorer(){
 app.innerHTML=topbar(page==='Watchlist'?'Watchlist':'Stock explorer')+`<section class="panel paged"><div class="subhead filters"><div class="row"><div class="input">${I('search')}<input id="find" placeholder="Filter by company or ticker" value="${esc(filter.q)}" aria-label="Filter stocks"></div><select id="type" aria-label="Filter stocks by group">${(['All stocks','Eligible','NSE','BSE','70+ score','Rising scores','Falling scores','Volume surge','Breakout','Cup & handle']).map(t=>`<option ${t===filter.type?'selected':''}>${t}</option>`).join('')}</select></div></div><div id="stocktable"></div></section>`
 list()
}
const match=(r,q)=>[r.sym,r.name,r.sector,r.code,r.ex==='BSE'?r.key.slice(2):null].some(x=>String(x||'').toLowerCase().includes(q.toLowerCase()))
function list(){return publicTable()}
function lookup(q=''){
 const matches=(q?stocks.filter(r=>match(r,q)).sort((a,b)=>Number(b.sym.startsWith(q.toUpperCase()))-Number(a.sym.startsWith(q.toUpperCase()))):stocks).slice(0,12);
 $('#matches').innerHTML=matches.map(r=>`<button class="match" data-stock="${esc(r.key)}">${badge(r)}<div class="names"><b>${esc(r.sym)}</b><small>${esc(r.name)}</small></div><span>${r.ex}</span><strong>${money(r.close)}</strong></button>`).join('')||'<p>No matching stocks.</p>';icons()
}
function sourceView(){webSettings()}
function method(){webMethod()}
function stress(factor=''){
 const r=S, names=Object.keys(r.without||{}), pos=r.without?.[factor]??r.rank,
 retained=names.filter(k=>r.without[k]<=5).length;
 const copy=factor?('Without '+factor.toLowerCase()):'All five factors';
 const destination=pos<=5?'Top five':'Outside top five';
 const state=`<div class="experiment">
  <div class="expTop"><strong>${esc(r.name)}</strong><span>${r.ex} · ${day(M.asof,true)}</span></div>
  <div class="comparison"><div><label>Base rank</label><b>#${r.rank}</b></div>${I('arrow-right',27)}<div><label>${copy}</label><b class="${pos<=5?'':'downrank'}">#${pos}</b></div></div>
  <div class="expBottom"><span>${destination}</span><span>${retained} / 5 tests in top five</span></div></div>
  <p>Remove one factor across all ${M.eligible} candidates to see how the rank changes. The other weights stay proportional.</p>
  <div class="options">${names.map(n=>`<button data-action="factor" data-val="${n===factor?'':n}" aria-pressed="${n===factor}" class="omit"><span>${n}</span><span>Without ${n.toLowerCase()}</span><b>#${r.without[n]}</b><i></i></button>`).join('')}</div>
  <p>Rank stability measures sensitivity to the model’s inputs. It cannot predict returns.</p>`;
 modalView(dialogHead('Factor stress test')+(r.rank?state:`<p>${esc(r.flags.join(' · '))}</p>`),'stresspanel');
 if(factor)$('#dialog [aria-pressed=true]')?.focus({preventScroll:true})
}
function layers(){editionLayers()}
function saveStar(id){
 if(watch.has(id)){watch.delete(id);notice('Removed from watchlist')}else{watch.add(id);notice('Saved to watchlist')}
 saveWatch(id)
}
function updateChart(){
 if(!$('#chart'))return;
 $('#chart').innerHTML=editionChart();icons();attachGraph(S)
}
function restore(){document.body.classList.remove('locked');$('#chart')?.classList.remove('full');updateChart()}
async function route(e,internal=false){
 const b=e.target.closest('button, [data-stock]');if(!b)return;
 const {page:next,action:a,val,stock}=b.dataset;
 if(next){if(!M)return;filter.p=0;filter.type='All stocks';filter.q='';return visit(next)}
 if(stock)return visit('Stock',stock);
 if(a==='account'&&!memberInfo){window.member?.login();return}
 if(!internal&&toolsList.includes(a))return visit(page,S.key,a);
 if(a==='back'||a==='close')return goBack();
 
 if(a==='retry'){start();return}
 
 if(!M)return;
 switch(a){
 case 'profile':deskEditor(true);break;
 case 'journal':deskEditor(false);break;
 case 'factor':{const y=window.scrollY;stress(val);window.scrollTo(0,y);break}
 case 'search':
  modalView(dialogHead('Search stocks')+`<div class="input">${I('search')}<input placeholder="Company, symbol or BSE code" id="query" autocomplete="off" aria-label="Stock search"></div><div id="matches"></div>`);lookup();$('#query').focus();break;
 case 'period':chartState.period=val;updateChart();break;
 case 'line':case 'candle':chartState.type=a;updateChart();break;
 case 'layers':layers();break;
 case 'apply':for(const i of $$('#dialog input'))chartState[i.id.slice(4)]=i.checked;goBack();break;
 case 'expand':$('#chart').classList.toggle('full');document.body.classList.toggle('locked');updateChart();break;
 case 'star':saveStar(S.key);updateChart();break;
 case 'watch':saveStar(val);list();break;
 case 'account':accountPage();break;
 case 'signout':await window.member.logout();break;
 case 'check':await pollMarket();notice(issue||'Checked for updates');break;
 case 'settings':sourceView();break;
 case 'motion':document.body.classList.toggle('still');localStorage.strataMotion=document.body.classList.contains('still')?'off':'on';sourceView();break;
 case 'method':method();break;
 case 'stress':stress();break;
 case 'strong':filter.type='70+ score';filter.q='';filter.p=0;visit('Explorer');break;
 case 'coverage':modalView(dialogHead('Scan coverage')+editionInfo()+act('settings','View sources','btn'));break;
 case 'breadth':modalView(dialogHead('Market breadth')+row('Advancing',count(M.up))+row('Unchanged',count(M.unique-M.up-M.down))+row('Declining',count(M.down))+'<p>Changes in closing price across all unique stocks on '+day(M.asof,true)+'. Score changes appear separately in Explorer.</p>');break;
 case 'next':case 'prev':filter.p+=a==='next'?1:-1;list();break;
 case 'sort':filter.asc=filter.sort===val?!filter.asc:['rank','sym'].includes(val);filter.sort=val;filter.p=0;list();break;
 }
}
document.addEventListener('click',e=>route(e).catch(ex=>notice(ex.message)))
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#search').click()}
 if(e.key==='Enter'&&e.target.id==='query')$('#matches button')?.click();
 if(e.key==='Escape'){if(!modal.hidden)goBack();else if($('#chart.full'))restore()}
})
document.addEventListener('input',e=>{
 if(e.target.id==='query')lookup(e.target.value.trim());
 if(e.target.id==='find'){filter.q=e.target.value;filter.p=0;list()}
})
document.addEventListener('change',async e=>{
 let {id,value,files}=e.target;
 if(id==='type'){filter.type=value;filter.p=0;list()}
 if(id==='datepick'){cohort=Number(value);render()}
})
initPages();icons();start();
