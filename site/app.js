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
const fullTabs={Dashboard:'layout-dashboard','Session':'activity','Explorer':'scan-search',Watchlist:'star','Paper test':'flask-conical','Results':'chart-no-axes-combined'};
const tabs={Dashboard:fullTabs.Dashboard,Explorer:fullTabs.Explorer,Watchlist:fullTabs.Watchlist,Results:fullTabs.Results};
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
  let data=await api('market'),id=S?.key||data.picks[0]?.key;
  stocks=await api('all');M=data;
  if(!stocks.some(r=>r.key===id))id=M.picks[0]?.key||stocks[0]?.key;
  S=await loadDetails(id);await showAddress(false);
  
 }catch(e){app.innerHTML=`<div class="loading">${esc(e.message)}${act('retry','Try again','btn')}</div>`}
}
function render(){
 nav();let stale=Date.now()-new Date(M.asof+'T15:30:00+05:30')>100*3600000;
 $('#status').innerHTML=peer&&(stale||!M.sizes[1])?`<div class="warning">${!M.sizes[1]?'Waiting for the BSE file. Coverage is partial.':'The last close is over four days old. Check the data sources before using these levels.'}</div>`:'';
 if(!peer&&['Dashboard','Stock','Results'].includes(page)){if(page==='Results')editionResults();else editionPage(page==='Stock')}
 else if(page==='Dashboard'){dashboard();updateSession()}
 else if(page==='Stock')stockPage();
 else if(page==='Results')resultsPage();
 else if(page==='Checkpoint')checkPage();
 else if(page==='Session')sessionPage();
 else if(page==='Research'){app.innerHTML=backlink()+`<div class="bighead"><h1>${esc(S.name)}</h1><span class="mono">${day(M.asof,true)}</span></div><section class="research" id="research">${research()}</section>`}
 
 else if(page==='Paper test')paper();
 else explorer();
 icons()
}

function relief(){
 const lines=Array.from({length:24},(_,i)=>`<path d="M0 ${34+.9*i}C114 ${46+i} 135 ${-20+i*3} 238 ${28+i*1.5} S349 ${59-i*2.4} 426 ${34-i*1.15} S527 ${4+i*3.3} 598 ${24+1.7*i} S754 ${54-2*i} 900 33"/>`).join('');
 return `<svg class="relief" viewBox="0 0 900 78" preserveAspectRatio="none" aria-hidden="true"><g stroke="currentColor" stroke-width=".85" fill="none">${lines}</g></svg>`
}
function topbar(t,extra=''){
 const close=page==='Dashboard';
 return `<div class="topbar ${close?'mast':''}"><div class="row"><h1>${close?'The <em>Close</em>':t}</h1>${extra}${close?act('profile',`<span id="deskName">${esc(localStorage.strataDesk||'My desk')}</span>${I('pencil',12)}`,'byline','title="Name your research desk"'):''}</div>${close?relief():''}<div class="row meta"><span class="eod"><i></i>${peer?'End of day':'Edition'}</span><span class="date">${I('calendar-days',15)}${day(M.asof,true)}</span></div></div>`
}
function noteKey(){return 'strataNote.'+S.key}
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
function summary(){
 const stocksTotal=M.sizes[0]+M.sizes[1];
 const main=['Nifty 50','Nifty Bank'].map(name=>M.indices.find(x=>x.name===name));
 return `<div class="summary">
 ${main.filter(Boolean).map(m=>act('indices',`<div><label>${m.name.toUpperCase()}</label><div class="value">${fmt(m.price)} <span class="${tone(m.change)}">${m.change>0?'↗':'↘'} ${pc(m.change)}</span></div></div>${spark(m.bars.slice(-26).map(b=>b[1]),m.change>=0?green:red)}`,'tile panel')).join('')}
 ${act('breadth',`<div class="wide"><label>Market breadth</label><div class="breadth"><span class="pos">${I('arrow-up-right',16)}${count(M.up)}</span><div class="breadbar"><i style="flex:${M.up}"></i><i style="flex:${M.unique-M.up-M.down}"></i><i style="flex:${M.down}"></i></div><span class="neg">${count(M.down)}${I('arrow-down-right',16)}</span></div></div>`,'tile panel')}
 ${act('coverage',`<div><label>Listings scanned</label><div class="value">${count(stocksTotal)}<small>${count(M.unique)} unique</small></div></div><div class="radar"><i></i><i></i><i></i></div>`,'tile panel')}</div>`
}
function dashboard(){
 app.innerHTML=topbar('Market overview')+welcome()+summary()+`<div class="grid">
 <section class="panel picks">${title('Paper shortlist',pill(M.picks.length+' / '+M.eligible,'quiet'))}
 <div class="choices">${M.picks.map((p,i)=>`<button class="pick ${S.key===p.key?'active':''}" data-stock="${esc(p.key)}">
 <span class="rankno">${String(i+1).padStart(2,"0")}</span>${badge(p)}<div class="names"><strong>${esc(p.sym)}</strong><small>${esc(p.name)}</small></div>
 ${spark(p.spark,p.change>=0?green:red,55,28)}
 <div class="price"><b data-sym="${esc(p.sym)}">${money(p.price)}</b><small class="${tone(p.change)}">${pc(p.change)}</small></div></button>`).join('')||'<p>No stocks passed the filters.</p>'}</div>
 <button class="explore" data-page="Explorer">Explore all stocks ${I('arrow-right',15)}</button></section>
 <section class="panel chart" id="chart">${chartPanel()}</section>
 ${scoreCard()}
 ${technicals()}${plan()}${facts()}
 </div><section class="panel research" id="research">${research()}</section>
 <footer><span>Paper research only · No orders placed</span>${act('settings','Sources & methodology '+I('arrow-up-right',14))}</footer>`
 attachGraph(S)
}
function chartPanel(){
 if(!peer)return editionChart();
 const r=S,st=chartState,saved=watch.has(r.key);
 return `<div class="stocktop"><div><div class="company"><h2>${esc(r.name)}</h2>${pill(r.ex,'quiet')}${icon('star','star',saved?'Remove from watchlist':'Save to watchlist',saved?'saved':'')}</div>
 <div class="quote"><b>${money(r.price)}</b><span class="${tone(r.change)}">${r.move>0?'+':''}${fmt(r.move)} (${pc(r.change)})</span></div></div>
 <div class="row charticons">${act('journal',I('notebook-pen',16)+'<span>Notes</span>','journal'+(localStorage.getItem(noteKey())?' written':''),'aria-label="Analyst notes" title="Analyst notes"')}${chartLink()}${icon('expand',$('#chart')?.classList.contains('full')?'minimize-2':'maximize-2','Expand or restore chart')}</div></div>
 <div class="graphbar"><div class="periods">${Object.keys(spans).map(k=>act('period',k,k===st.period?'active':'',`data-val="${k}"`)).join('')}</div>
 <div class="row viewbuttons">${act('layers',I('sliders-horizontal',14)+'<span>Indicators</span>','layers','aria-label="Indicators"')}<div class="switch">${icon('line','chart-spline','Line chart',st.type==='line'?'on':'') }${icon('candle','chart-candlestick','Candlesticks',st.type!=='line'?'on':'')}</div></div></div>
 <div id="plot"></div>
 <div class="legend"><span><i class="sample priceline"></i>Price</span>${st.trend?'<span><i class="sample trend"></i>Trend line</span>':''}${st.avg?'<span><i class="sample avg"></i>SMA 20</span>':''}<span><i class="sample vol"></i>Volume</span>${st.bench?'<span class="benchkey"><i class="sample bench"></i>Nifty 50 · rebased</span>':''}<small>${r.ex} · ${esc(r.sym)} · INR</small></div>`
}
function scoreCard(){
 const r=S;
 return `<section class="panel score">${title('Signal score',icon('method','info','How scores work'))}
 ${ring(r.score,r.rank,M.eligible)}
 <div class="bars">${Object.entries(r.factors).map(([k,v],i)=>`<div><span>${k}</span><div class="track"><i style="width:${r.score==null?0:v}%;--color:${['#ffa064','#ff9b5e','#ff9256','#fa8552','#ef7948'][i]}"></i></div><b>${r.score==null?'—':v}</b></div>`).join('')}</div>
 ${act('stress',I('list-filter',17)+' Stress test '+I('arrow-up-right',15),'primary')}</section>`
}
function technicals(){
 const r=S;
 return `<section class="panel tech smallpanel">${title('Technical signals',icon('technical','arrow-up-right','View technical details'))}
 <div class="pairs">${row('RSI (14)',r.n>=15?fmt(r.rsi,1):'—')+row('Relative volume',r.n>=21?fmt(r.rv)+'×':'—')+row('20-day return',r.n>=21?`<span class="${tone(r.ret)}">${pc(r.ret)}</span>`:'—')}</div>
 <div class="tags">${r.patterns.slice(0,2).map((s,i)=>pill(esc(s),i?'violet':'mint')).join('')||pill('No pattern')}</div></section>`
}
function plan(){
 const r=S,p=r.plan,isPick=M.picks.some(x=>x.key===r.key)
 if(!p)return `<section class="panel smallpanel">${title('Paper trade plan')}<p>Not enough usable price history for risk levels.</p></section>`
 return `<section class="panel plan smallpanel">${title(isPick?'Paper trade plan':'Illustrative levels',act('rules',I('scale',14)+' 1 : 1.8 R/R','pill quiet'))}
 <div class="levels">${[['Stop loss','neg',p.stop],['Reference','',p.reference],['Target','pos',p.target]].map(([s,c,v])=>`<div><label>${s}</label><b class="${c}">${money(v)}</b></div>`).join('')}</div>
 <div class="risk"><i></i><i></i><b></b></div>
 <div class="risklabels"><span class="neg">${pc((p.stop/p.reference-1)*100)}</span><span class="pos">${pc((p.target/p.reference-1)*100)}</span></div>
 <div class="timeexit"><div>${I('calendar-clock',15)}Time exit <b>${day(M.exit,true)}</b></div>${act('rules','Paper rules '+I('chevron-right',14))}</div></section>`
}
function facts(){
 const f=S.fin;
 return `<section class="panel facts smallpanel">${title('Fundamentals',icon('facts','arrow-up-right','View full fundamentals'))}
 <div class="factgrid">${[['Market cap',S.cap?('₹'+count(S.cap)+' Cr'):'—'],['P/E ratio',fmt(f.pe)],['Book value',money(f.book)],['P/B ratio',fmt(f.pb)],['Promoters',f.promoter==null?'—':fmt(f.promoter)+'%'],['FII holding',f.fii==null?'—':fmt(f.fii)+'%']].map(([k,v])=>`<div><label>${k}</label><strong>${v}</strong></div>`).join('')}</div></section>`
}
const tabnames=['Overview','Similar setups','Financials'];
function research(){
 return title('Research desk',`<div class="row sources">${href('https://www.screener.in/company/'+encodeURIComponent(S.ex==='NSE'?S.sym:S.code)+'/','Screener')+chartLink()}</div>`)+
 `<div class="tabs">${tabnames.map(k=>act('research',k,section===k?'active':'',`data-val="${k}"`)).join('')}</div><div id="evidence">${evidence()}</div>`
}
function evidence(){
 const r=S,f=r.fin,n=r.n;
 if(section==='Similar setups')return similar();
 if(section==='Financials'){
  const per=v=>v==null?'—':fmt(v)+'%',cr=v=>v==null?'—':money(v)+' Cr';
  const metrics=[['Revenue',cr(f.revenue)],['Net profit',cr(f.profit)],['Sales growth',per(f.growth)],['Earnings growth',per(f.egrowth)],['Operating margin',per(f.opm)],['EPS',money(f.eps)],['Return on equity',per(f.roe)],['Debt / equity',fmt(f.de)],['Free cash flow',cr(f.fcf)],['Current ratio',fmt(f.current)],['Cash cycle (days)',fmt(f.cycle,0)],['Debtor days',fmt(f.debtor,0)],['Promoters',per(f.promoter)],['FII ownership',per(f.fii)],['DII ownership',per(f.dii)],['FII change',f.dfii==null?'—':fmt(f.dfii)+' pp']];
  return `<div class="numbers">${metrics.map(([k,v])=>row(k,v)).join('')}</div><p>${f.source?(f.link?href(f.link,f.source):esc(f.source))+' · retrieved '+day(f.asof,true)+(f.quarter?' · quarter ended '+day(f.quarter,true)+' · trailing revenue and profit':''):'Financial data missing.'} ${f.period?'Ownership as of '+f.period+'.':''} ${f.cyclePeriod?'Cash conversion and debtor days use average balances for the fiscal year ended '+day(f.cyclePeriod,true)+' and are shown for context.':''} Missing fields are shown as dashes. Confirm provider definitions, especially for banks.</p><div></div>`
 }
 let flag=r.flags.length?r.flags.join(' · '):'Ranked '+r.rank+' of '+M.eligible+' candidates after liquidity and trend filters.';
 return `<div class="notes"><article><b>${I('activity')} Price action</b><p>${n>=21?`${esc(r.sym)} closed ${fmt(Math.abs(r.price/r.ma20-1)*100)}% ${r.price>r.ma20?'above':'below'} its 20-day average on ${fmt(r.rv)}× normal volume. It ${r.relative>=0?'beat':'trailed'} the Nifty 50 by ${fmt(Math.abs(r.relative))} percentage points over 20 sessions.`:'Insufficient price history for a 20-session comparison.'}</p></article>
 <article><b>${I('scan-line')} Selection</b><p>${esc(flag)} ${r.without?`It stays in the top five in ${Object.values(r.without).filter(v=>v<=5).length} of 5 factor removal tests.`:''}</p></article>
 <article><b>${I('shield-alert')} Downside</b><p>${r.plan?`The paper stop is ${money(r.plan.stop)}. A gap lower can produce a larger loss. Exit at the fourth close even if the position is underwater.`:'Illiquid or short histories can distort results.'} Scores are not win probabilities.</p></article></div>`
}


function paper(){
 let forward=sub==='Forward test',groups=forward?M.trials:M.replays,c=groups[cohort];
 app.innerHTML=topbar('Paper test',pill('Simulation','mint'))+statusBand()+`<section class="panel paged">
 <div class="subhead"><div class="tabs">${['Forward test','Historical replay'].map(t=>act('cohort',t,t===sub?'active':'',`data-val="${t}"`)).join('')}</div>${act('rules',I('notebook-text',15)+' Test rules','btn')}</div>
 ${c?`<div class="subhead"><h2>Signals from ${day(c.date,true)}</h2>${groups.length>1?`<select id="datepick" aria-label="Select start date">${groups.map((x,i)=>`<option value="${i}" ${i===cohort?'selected':''}>${day(x.date,true)}</option>`).join('')}</select>`:''}${pill(c.sessions.length+' / 4 sessions','quiet')}</div>
 <div class="progress">${Array.from({length:4},(_,i)=>`<div class="${c.sessions[i]?'done':''}">${c.sessions[i]?day(c.sessions[i]):'Day '+(i+1)}</div>`).join('')}</div>
 <div class="metrics">${[['Profitable trades',c.closed?c.wins+' / '+c.closed:'Pending'],['Targets hit',c.closed?c.hits+' / '+c.closed:'Pending'],['Mean return',pc(c.avg)],['Nifty 50',pc(c.index)]].map(([t,v])=>`<div><label>${t}</label><strong class="${v.startsWith('-')?'neg':v.startsWith('+')?'pos':''}">${v}</strong></div>`).join('')}</div>
 <div class="scroll"><table><thead><tr>${['Stock','Score','Next open','Stop','Target','Exit','Outcome','Net return'].map(s=>'<th>'+s+'</th>').join('')}</tr></thead><tbody>${c.picks.map(r=>`<tr><td><button data-stock="${esc(r.key)}">${badge(r)}${esc(r.sym)}</button></td><td>${fmt(r.score,1)}</td><td>${money(r.fill)}</td><td>${money(r.plan.stop)}</td><td>${money(r.plan.target)}</td><td>${money(r.out)}</td><td>${pill(r.state,r.state==='Target'?'mint':r.state.includes('Stop')?'rose':'quiet')} ${r.on?day(r.on):''}</td><td class="${tone(r.return)}">${pc(r.return)}</td></tr>`).join('')}</tbody></table></div>
 <p>${forward?'Saved '+new Date(c.created).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST · Record '+c.digest.slice(0,12)+' · original levels stay fixed.':'Historical simulation using prices and lagged ownership only. No current ratios were added. Current identifiers and revised filings can introduce bias.'} ${c.sessions.length<4?'Expected time exit '+day(c.exit,true)+'.':''}</p>
 <p>Mean return uses closed trades only, with equal weight and a 0.20% round-trip cost. The Nifty comparison is gross from the first open through the latest test close. Four sessions cannot establish predictive accuracy.</p>${act('download',I('download',16)+' Export results','btn')}`:'<p>No forward cohort recorded yet. The next complete scan before market open can start one.</p>'}</section>`
}
function explorer(){
 app.innerHTML=topbar(page==='Watchlist'?'Watchlist':'Stock explorer')+`<section class="panel paged"><div class="subhead filters"><div class="row"><div class="input">${I('search')}<input id="find" placeholder="Filter by company or ticker" value="${esc(filter.q)}" aria-label="Filter stocks"></div><select id="type" aria-label="Filter stocks by group">${(peer?['All stocks','Eligible','NSE','BSE','Advancing','Declining','Under ₹1,000 Cr','₹1,000–10,000 Cr','Over ₹10,000 Cr','Volume surge','Breakout','Cup & handle']:['All stocks','Eligible','NSE','BSE','70+ score','Rising scores','Falling scores','Volume surge','Breakout','Cup & handle']).map(t=>`<option ${t===filter.type?'selected':''}>${t}</option>`).join('')}</select></div></div><div id="stocktable"></div></section>`
 list()
}
const match=(r,q)=>[r.sym,r.name,r.sector,r.code,r.ex==='BSE'?r.key.slice(2):null].some(x=>String(x||'').toLowerCase().includes(q.toLowerCase()))
function list(){
 if(!peer)return publicTable();
 let rows=stocks.filter(r=>(page!=='Watchlist'||watch.has(r.key))&&match(r,filter.q)&&({
  'All stocks':true,'Eligible':!!r.rank,NSE:r.ex==='NSE',BSE:r.ex==='BSE',Advancing:r.change>0,Declining:r.change<0,
  'Under ₹1,000 Cr':r.cap&&r.cap<1000,'₹1,000–10,000 Cr':r.cap>=1000&&r.cap<=1e4,'Over ₹10,000 Cr':r.cap>1e4,
  'Volume surge':r.patterns.includes('Volume surge'),Breakout:r.patterns.some(p=>/breakout/.test(p)),'Cup & handle':r.patterns.includes('Cup & handle candidate')
 })[filter.type]);
 let sort=filter.sort;
 rows.sort((a,b)=>a[sort]==null?(b[sort]==null?0:1):b[sort]==null?-1:(filter.asc?1:-1)*(sort==='sym'?a.sym.localeCompare(b.sym):a[sort]-b[sort]))
 const nt=Math.max(1,Math.ceil(rows.length/30));filter.p=Math.min(nt-1,Math.max(0,filter.p));
 $('#stocktable').innerHTML=`<div class="subhead"><span>${count(rows.length)} equities</span><div class="row">${icon('prev','chevron-left','Previous stocks')}${filter.p+1} / ${nt}${icon('next','chevron-right','Next stocks')}</div></div>
 <div class="scroll"><table><thead><tr><th></th>${Object.entries({sym:'Stock',rank:'Rank',price:'Close',change:'Day',ret:'20 days',rv:'Rel. vol',rsi:'RSI',cap:'Cap (₹ Cr)',score:'Score'}).map(([k,v])=>`<th>${act('sort',v+(k===sort?(filter.asc?' ↑':' ↓'):''),'',`data-val="${k}"`)}</th>`).join('')}</tr></thead><tbody>${rows.slice(filter.p*30,(filter.p+1)*30).map(r=>`<tr data-stock="${esc(r.key)}"><td>${act('watch',I('star',16),watch.has(r.key)?'saved':'',`data-val="${esc(r.key)}" aria-label="Toggle watchlist"`)}</td><td><button class="row" data-stock="${esc(r.key)}">${badge(r)}<div class="names"><b>${esc(r.sym)}</b><small>${r.ex} · ${esc(r.name)}</small></div></button></td><td>${r.rank||'—'}</td><td>${money(r.price)}</td><td class="${tone(r.change)}">${pc(r.change)}</td><td class="${tone(r.ret)}">${pc(r.ret)}</td><td>${fmt(r.rv)}×</td><td>${r.score==null?'—':fmt(r.rsi,1)}</td><td>${count(r.cap)}</td><td>${pill(r.score==null?'—':fmt(r.score,1),r.rank?'mint':'quiet')}</td></tr>`).join('')}</tbody></table></div>${rows.length?'':`<div class="empty">${page==='Watchlist'&&!watch.size?'Star any stock to save it here.':'No matches for those filters.'}${act('search','Search stocks','btn')}</div>`}`
 icons()
}
function lookup(q=''){
 const matches=(q?stocks.filter(r=>match(r,q)).sort((a,b)=>Number(b.sym.startsWith(q.toUpperCase()))-Number(a.sym.startsWith(q.toUpperCase()))):stocks).slice(0,12);
 $('#matches').innerHTML=matches.map(r=>`<button class="match" data-stock="${esc(r.key)}">${badge(r)}<div class="names"><b>${esc(r.sym)}</b><small>${esc(r.name)}</small></div><span>${r.ex}</span><strong>${peer?money(r.price):fmt(r.score,1)}</strong></button>`).join('')||'<p>No matching stocks.</p>';icons()
}
function rules(){
 modalView(dialogHead('Four-session paper test')+`<div class="copy"><h3>Set levels at the close</h3><p>The reference is the unadjusted closing price. The stop sits 1.2 times the 14-session average true range below it. The target is 1.8 times that risk above it. Both are rounded to paise.</p><h3>Simulate the next open</h3><p>Skip a trade opening at or outside its stop and target. For subsequent gaps use the opening price. If both levels are touched in one daily bar, assume the stop came first.</p><h3>Close the position</h3><p>Exit on the fourth trading close if neither level is reached, including at a loss. Projected dates can move with exchange holidays. A missing quote is flagged and excluded from settled results.</p><h3>Measure the outcome</h3><p>Each settled return subtracts 0.20 percentage points for assumed round-trip costs. Actual costs, liquidity, taxes and slippage vary. No orders are sent. Daily cohorts may overlap.</p></div>`)
}
function coverage(){
 return `<div class="counts">${row('NSE equity quotes',count(M.sizes[0]))+row('BSE equity quotes',count(M.sizes[1]))+row('Unique equities',count(M.unique))+row('50+ price observations',count(M.technical))+row('Eligible for ranking',count(M.eligible))+row('Quarterly ownership',count(M.owners))+row('Additional financial data',count(M.ratios))+row('Transcripts stored',count(M.calls))}</div><p>NSE takes precedence where identifiers match. Dormant listings, non-equities and unavailable quotes are excluded. Up to ${M.sessions} exchange sessions are currently loaded.</p>`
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
 modalView(dialogHead('Factor stress test')+(r.rank?state:`<p>${esc(r.flags.join(' · '))}</p>`)+(peer?act('twins','Compare past setups '+I('history',16),'primary'):''),'stresspanel');
 if(factor)$('#dialog [aria-pressed=true]')?.focus({preventScroll:true})
}
function layers(){
 if(!peer)return editionLayers();
 modalView(dialogHead('Chart indicators')+Object.entries({trend:'Linear trend line',bench:'Nifty 50 rebased to the first shared close',avg:'20-day moving average',box:'Prior 20-session price box',levels:'Target and stop levels'}).map(([k,t])=>`<label class="check"><input type="checkbox" id="opt-${k}" ${chartState[k]?'checked':''}>${t}</label>`).join('')+`<p>The line is mint above the first visible close and coral below it. Candles and volume use daily open versus close. The comparison starts at the stock price on the first shared date and follows the index’s percentage changes.</p>${act('apply','Apply indicators','primary')}`)
}


function saveStar(id){
 if(watch.has(id)){watch.delete(id);notice('Removed from watchlist')}else{watch.add(id);notice('Saved to watchlist')}
 localStorage.strataWatch=JSON.stringify([...watch])
}
function updateChart(){
 if(!$('#chart'))return;
 $('#chart').innerHTML=chartPanel();icons();attachGraph(S)
}
function restore(){document.body.classList.remove('locked');$('#chart')?.classList.remove('full');updateChart()}
async function route(e,internal=false){
 const b=e.target.closest('button, [data-stock]');if(!b)return;
 const {page:next,action:a,val,stock}=b.dataset;
 if(next){if(!M)return;filter.p=0;filter.type='All stocks';filter.q='';return visit(next)}
 if(stock)return visit('Stock',stock);
 if(a==='connect'&&peer&&!internal){endConnection();return}
 if(!internal&&toolsList.includes(a))return visit(page,S.key,a);
 if(a==='back'||a==='close')return goBack();
 
 if(a==='testday')return visit('Checkpoint');
 if(a==='research'||a==='twins'||a==='facts')return visit('Research',S.key,'',a==='twins'?'Similar setups':val||'Financials');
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
 case 'rules':rules();break;
 case 'settings':sourceView();break;
 case 'motion':document.body.classList.toggle('still');localStorage.strataMotion=document.body.classList.contains('still')?'off':'on';sourceView();break;
 case 'method':method();break;
 case 'stress':stress();break;
 case 'connect':deskPage();break;
 case 'pair':connectDesk();break;
 case 'strong':filter.type='70+ score';filter.q='';filter.p=0;visit('Explorer');break;
 case 'coverage':modalView(dialogHead('Scan coverage')+(peer?coverage():editionInfo())+act('settings','View sources','btn'));break;
 case 'breadth':if(!peer){modalView(dialogHead('Market breadth')+row('Advancing',count(M.up))+row('Unchanged',count(M.unique-M.up-M.down))+row('Declining',count(M.down))+'<p>Changes in closing price across all unique stocks on '+day(M.asof,true)+'. Score changes appear separately in Explorer.</p>');break}modalView(dialogHead('Market breadth')+row('Advancing',count(M.up))+row('Unchanged',count(M.unique-M.up-M.down))+row('Declining',count(M.down))+`<p>Counts use daily percentage change, rounded to two decimals, across ${count(M.unique)} equities.</p><div class="row">${act('moves','View advances','btn','data-val="Advancing"')+act('moves','View declines','btn','data-val="Declining"')}</div>`);break;
 case 'moves':filter.type=val;filter.p=0;filter.q='';visit('Explorer');break;
 case 'indices':modalView(dialogHead('Index performance')+M.indices.map(m=>`<div class="indexline"><b>${esc(m.name)}</b>${spark(m.bars.slice(-26).map(b=>b[1]),m.change>=0?green:red)}<strong>${fmt(m.price)}</strong><span class="${tone(m.change)}">${pc(m.change)}</span></div>`).join(''));break;
 case 'technical':
  modalView(dialogHead(esc(S.sym)+' · Technical signals')+`<p>${S.n} unadjusted observations · ${day(M.asof,true)}</p>`+row('Average true range (14)',S.n>14?money(S.atr):'—')+row('MACD (12, 26)',S.n>26?fmt(S.macd):'—')+row('20-day average',S.n>=20?money(S.ma20):'—')+row('50-day average',S.n>=50?money(S.ma50):'—')+row('Daily volume',count(S.volume))+row('Median traded value',money(S.turn)+' Cr')+row('Previous 20-day range',S.n>=21?S.box.map(money).join(' – '):'—')+`<div class="tags">${S.patterns.map(p=>pill(esc(p),'mint')).join('')}</div><p>Checks include engulfing candles, doji, hammer and shooting star shapes, box breakouts, and cup and handle candidates.</p>`+act('layers','Chart indicators','btn'));break;
 case 'policy':modalView(dialogHead('Government releases')+`<p>Latest PIB feed in the original language. Dates show when Strata first read a headline.</p>`+M.policy.map(x=>`<article class="news"><span>${day(x.date)}</span>${href(x.url,esc(x.title))}</article>`).join(''));break;
 case 'cohort':sub=val;cohort=0;render();break;
 case 'download':{
  let trial=sub==='Forward test'?M.trials[cohort]:M.replays[cohort];
  let csv=[['Type','Signal','Ticker','Score','Reference','Open','Target','Stop','Exit price','State','Exit date','Net percent'],...trial.picks.map(r=>[sub,trial.date,r.sym,r.score,r.plan.reference,r.fill,r.plan.target,r.plan.stop,r.out,r.state,r.on,r.return])].map(r=>r.map(s=>'"'+String(s??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
  let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));link.download='Strata-'+trial.date+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);break
 }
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
setInterval(async()=>{if(!peer||!M||!modal.hidden||document.hidden||$('#chart.full'))return;try{let s=await api('status');if(!s.working){let latest=await api('market');if(latest.asof!==M.asof||latest.sizes[1]!==M.sizes[1]||latest.ratios!==M.ratios)await start(false)}}catch{}},120000)
function similar(){
 const m=S.analogues;
 if(!m?.cases.length)return '<p>There is too little comparable price and volume history for this stock.</p>';
 const valid=m.cases.filter(q=>q.net!=null),avg=valid.reduce((s,q)=>s+q.net,0)/valid.length;
 const total=Object.fromEntries(['Target','Time exit','Stop'].map(k=>[k,valid.filter(q=>q.state.startsWith(k)).length]));
 return `<div class="subhead"><h2>${m.cases.length} historical matches for ${esc(S.sym)}</h2>${act('rules','Simulation rules '+I('arrow-up-right',14),'btn')}</div>
 <div class="metrics">${[['Cases searched',count(m.pool)],['Targets hit',total.Target+' of '+valid.length],['Stopped out',total.Stop+' of '+valid.length],['Mean after costs',pc(valid.length?avg:null)]].map(([a,b])=>`<div><label>${a}</label><strong class="${b.startsWith('-')?'neg':b.startsWith('+')?'pos':''}">${b}</strong></div>`).join('')}</div>
 <p>The nearest-neighbour model compares daily and 20-session returns, relative volume, distance from the average and prior high, volatility and the Nifty move. Lower distance means a closer match. It uses a different stock and date for each row, then applies the same four-session exit rules.</p>
 <div class="scroll"><table><thead><tr><th>Historical stock</th><th>Signal date</th><th>Distance</th><th>Outcome</th><th>Net return</th></tr></thead><tbody>
 ${m.cases.map(q=>`<tr><td>${esc(q.sym)}</td><td>${day(q.date,true)}</td><td>${fmt(q.distance)}</td><td>${pill(q.state,q.state==='Target'?'mint':q.state.startsWith('Stop')?'rose':'quiet')}</td><td class="${tone(q.net)}">${pc(q.net)}</td></tr>`).join('')}</tbody></table></div>
 <p>These are historical rising-price examples from today’s universe. They can share market conditions and have survivorship bias. This sample is separate from the forward trial and does not estimate a win probability.</p>`
}
