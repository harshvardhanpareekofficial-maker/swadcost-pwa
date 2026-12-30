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
 const home=['Dashboard','Forecasts','Growth'].includes(page);
 const current=home?'Dashboard':page==='Performance'?'Results':page;
 for(const el of $$('#nav button')){
   const active=el.dataset.page===current;
   el.classList.toggle('selected',active);
   if(active)el.setAttribute('aria-current','page');
   else el.removeAttribute('aria-current')
 }
 $('#homeModes').hidden=!home||!modal.hidden;
 for(const el of $$('#homeModes button')){
   el.setAttribute('aria-pressed',String(el.dataset.page===(page==='Growth'?'Forecasts':page)))
 }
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
  let data=await api('market'),id=(page==='Forecasts'?data.daily?.history?.[0]?.rows[0]?.key||data.picks[0]?.key:S?.key)||data.picks[0]?.key;
  stocks=await api('all');M=data;
  if(!stocks.some(r=>r.key===id))id=M.picks[0]?.key||stocks[0]?.key;
  S=page==='Dashboard'?(businessStock(data.business?.rows[0])||M.picks[0]):await loadDetails(id);await showAddress(false);
  
 }catch(e){app.innerHTML=`<div class="loading">${esc(e.message)}${act('retry','Try again','btn')}</div>`}
}
function render(){
 nav();health();
 if(page==='Dashboard')businessPage();
 else if(page==='Forecasts'&&dailyList())dailyPage();
 else if(['Forecasts','Stock','Growth'].includes(page))editionPage(page==='Stock');
 else if(page==='History')openArchive();
 else if(page==='Results')sessionResults();
 else if(page==='Performance')editionResults();
 else if(page==='Session')sessionPage();
 else explorer();
 icons();watchPrices();updateGrowthTape()
}
function relief(){
 const lines=Array.from({length:24},(_,i)=>`<path d="M0 ${34+.9*i}C114 ${46+i} 135 ${-20+i*3} 238 ${28+i*1.5} S349 ${59-i*2.4} 426 ${34-i*1.15} S527 ${4+i*3.3} 598 ${24+1.7*i} S754 ${54-2*i} 900 33"/>`).join('');
 return `<svg class="relief" viewBox="0 0 900 78" preserveAspectRatio="none" aria-hidden="true"><g stroke="currentColor" stroke-width=".85" fill="none">${lines}</g></svg>`
}
function topbar(t,extra=''){
 return `<div class="topbar"><div class="row"><h1>${t}</h1>${extra}</div><div class="row meta"><span class="eod"><i></i>Rankings as of</span><span class="date">${I('calendar-days',15)}${day(M.asof,true)}</span></div></div>`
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
function performanceRows(stock){
 const history=new Map(stock.bars.map(b=>[b[0],b[4]]));
 const returns=[['1 day',1],['1 week',5],['1 month',21],['2 months',42],['3 months',63]].map(([name,offset])=>{
   const baseline=offset===1?stock.previousClose:history.get(M.dates.at(-1-offset));
   return [name,baseline>0?100*(stock.close/baseline-1):null]
 });
 const max=Math.max(1,...returns.map(([,v])=>Math.abs(v??0)));
 return returns.map(([name,v])=>`<div class="move-row"><span>${name}</span><div class="move-track"><i style="width:${Math.abs(v??0)/max*50}%;${v<0?'right':'left'}:50%;background:${v<0?red:green}"></i></div><b class="${tone(v)}">${pc(v)}</b></div>`).join('')
}
function scoreCard(){
 const r=S;
 return `<section class="panel score">${title('Signal score',icon('method','info','How scores work'))}
 ${ring(r.score,r.rank,M.eligible)}
 <div class="bars moves"><div class="move-head">Price change · ${day(M.asof)} close</div>${performanceRows(r)}</div>
 ${act('stress',I('list-filter',17)+' Rank stability '+I('arrow-up-right',15),'primary')}</section>`
}
function explorer(){
 app.innerHTML=topbar(page==='Watchlist'?'Watchlist':'Stock explorer')+`<section class="panel paged"><div class="subhead filters"><div class="row"><div class="input">${I('search')}<input id="find" placeholder="Filter by company or ticker" value="${esc(filter.q)}" aria-label="Filter stocks"></div><select id="type" aria-label="Filter stocks by group">${(['All stocks','Forecast available','Projected rise','Projected fall','Eligible','NSE','BSE','70+ score','Rising scores','Falling scores','Volume surge','Breakout','Cup & handle']).map(t=>`<option ${t===filter.type?'selected':''}>${t}</option>`).join('')}</select></div></div><div id="stocktable"></div></section>`
 list()
}
const match=(r,q)=>[r.sym,r.name,r.sector,r.code,r.ex==='BSE'?r.key.slice(2):null].some(x=>String(x||'').toLowerCase().includes(q.toLowerCase()))
function list(){return publicTable()}
function lookup(q=''){
 const matches=(q?stocks.filter(r=>match(r,q)).sort((a,b)=>Number(b.sym.startsWith(q.toUpperCase()))-Number(a.sym.startsWith(q.toUpperCase()))):stocks).slice(0,12);
 $('#matches').innerHTML=matches.map(r=>`<button class="match" data-stock="${esc(r.key)}">${badge(r)}<div class="names"><b>${esc(r.sym)}</b><small>${esc(r.name)}</small></div><span>${r.ex}</span><strong>${money(settledPrice(r))}</strong></button>`).join('')||'<p>No matching stocks.</p>';icons()
}
function sourceView(){webSettings()}
function method(){webMethod()}
function stress(){
 const r=S;
 const text=r.rank&&Number.isInteger(r.stability)?`
 <div class="experiment">
 <div class="expTop"><strong>${esc(r.name)}</strong><span>${r.ex} · ${day(M.asof,true)}</span></div>
 <div class="comparison"><div><label>Score rank</label><b>#${r.rank}</b></div>${I('arrow-right',27)}<div><label>Top-five finishes</label><b>${r.stability} / 5</b></div></div>
 <div class="expBottom"><span>Eligible stocks</span><span>${M.eligible}</span></div></div>
 <p>Strata reranked the same companies under five variations of its scoring model. ${esc(r.sym)} placed in the top five ${r.stability} times. This checks how sensitive the ranking is to the assumptions used.</p>
 <p>The result measures ranking consistency. It does not estimate the probability of a gain.</p>`:
 `<p>${esc(r.flags.join(' · ')||'Rank stability is unavailable for this session.')}</p>`;
 modalView(dialogHead('Rank stability')+text,'stresspanel')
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
 if(next){if(!M)return;filter.p=0;filter.type='All stocks';filter.q='';return ['Stock','Growth','Forecasts'].includes(next)?visit(next):visit(next,'')}
 if(stock)return visit('Stock',stock);
 if(a==='company')return selectCompany(val);
 if(a==='horizon'||a==='boxPlot'||a==='candles')return businessControl(a,val);
 if(a==='dailyStock')return selectDay(val);
 if(a==='account'&&!memberInfo){window.member?.login();return}
 if(!internal&&a==='why')return visit(page,val||S.key,'why');
 if(!internal&&toolsList.includes(a))return visit(page,S.key,a);
 if(a==='back'||a==='close')return goBack();
 
 if(a==='retry'){start();return}
 
 if(!M)return;
 switch(a){
 case 'allForecasts':filter.type='Forecast available';filter.p=0;filter.q='';visit('Explorer');break;
 case 'range':forecastGuide();break;
 case 'why':growthEvidence();break;
 case 'profile':deskEditor(true);break;
 case 'journal':deskEditor(false);break;
 case 'search':
  modalView(dialogHead('Search stocks')+`<div class="input">${I('search')}<input placeholder="Company, symbol or BSE code" id="query" autocomplete="off" aria-label="Stock search"></div><div id="matches"></div>`);lookup();$('#query').focus();break;
 case 'channel':chartState.window=Number(val);chartState.trend=true;chartState.period=val==='45'?'3M':'1M';updateChart();break;
 case 'period':chartState.period=val;updateChart();break;
 case 'line':case 'candle':chartState.type=a;updateChart();break;
 case 'layers':layers();break;
 case 'apply':for(const i of $$('#dialog input'))chartState[i.id.slice(4)]=i.checked;goBack();break;
 case 'expand':$('#chart').classList.toggle('full');document.body.classList.toggle('locked');updateChart();break;
 case 'star':saveStar(S.key);if(page==='Dashboard')businessPage();else updateChart();break;
 case 'watch':saveStar(val);list();break;
 case 'account':accountPage();break;
 case 'signout':await window.member.logout();break;
 case 'check':if(checking)return;b.classList.add('spinning');await pollMarket();b.classList.remove('spinning');notice(issue||'Checked at '+istClock()+' IST · Last close '+day(M.asof));break;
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
