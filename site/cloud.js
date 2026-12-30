const endpoint='https://strata-hvp-2026.web.app/';
let publication=null,report=null,checking=false,memberInfo=null,issue='',lastEdition='';
async function readData(url,timeout=12000){
 const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(timeout)});
 if(!response.ok)throw Error('Could not reach the latest scan.');
 return response.json()
}
function prepare(d){
 if(!Array.isArray(d.stocks)||!d.stocks.length||!d.dates?.length||!d.comparison?.ready)throw Error('Edition incomplete.');
 if(d.business)checkBusiness(d.business);
 for(const [key,rows] of Object.entries(d.priceUpdates||{})){
   let prior=d.asof;
   for(const [date,o,h,l,c,v] of rows){
     if(!key.startsWith('N:')||date<=prior||date>[d.asof,d.daily?.asof,d.business?.date].filter(Boolean).sort().at(-1)||
        ![o,h,l,c,v].every(Number.isFinite)||!(v>0&&l>0&&l<=Math.min(o,c)&&Math.max(o,c)<=h))
       throw Error('Unverified NSE candle.');
     prior=date
   }
 }
 if(d.daily){
  for(const b of d.daily.history){
   for(const q of b.rows){
     const candle=d.priceUpdates?.[q.key]?.find(v=>v[0]===b.source);
     if(candle&&candle[4]!==q.reference)throw Error('NSE close differs from locked reference.')
   }
   if(b.rows.length!==5||new Set(b.rows.map(x=>x.key)).size!==5||!(b.source<b.entry&&Date.parse(b.created)<Date.parse(b.entry+'T09:00:00+05:30'))||
      b.rows.some((r,i)=>!(r.reference>0)||!Number.isFinite(r.estimate)||Math.abs(r.estimate-r.net-d.daily.cost)>.00011||i&&r.estimate>b.rows[i-1].estimate))throw Error('Daily ranking could not be verified.');
  }
 }
 const f=d.forecast?.current;
 if(f&&(f.signal!==d.asof||f.rows.length!==5||!f.sheet||f.rows.some((r,i)=>r.key!==d.shortlist[i]||!f.sheet[r.key]||r.estimate.some((p,j)=>p!==f.sheet[r.key].estimate[j]))||!(f.signal<f.dates[0]&&f.dates[0]<f.dates[1])||!(Date.parse(f.created)<Date.parse(f.dates[0]+'T09:15:00+05:30'))))throw Error('Forecast dates or prices are inconsistent.');
 for(const s of d.stocks){
  const q=f?.sheet[s.key];
  if(q&&(q.reference!==s.close||q.estimate.length!==3||q.estimate.some((v,i)=>!Number.isFinite(v)||!(0<q.low[i]&&q.low[i]<=v&&v<=q.high[i]))))throw Error('Inconsistent projection.');
  s.est=q?.estimate[2]??null;
  s.changeEst=s.est==null?null:movePct(s.est,s.close);
  s.delta=s.previous==null||s.score==null?null:s.score-s.previous;
  s.five=s.weekAgo==null||s.score==null?null:s.score-s.weekAgo;
 }
 if(!d.featured||d.asof!==d.dates.at(-1)||d.stocks.some(s=>!Number.isFinite(s.close)||s.close<=0))throw Error('Missing daily closing prices.');
 // Rank only eligible rows. Preserve the scanner order when display scores tie.
 const ranked=d.stocks.filter(s=>Number.isInteger(s.rank)&&s.rank>0)
   .sort((a,b)=>b.score-a.score||a.rank-b.rank);
 if(ranked.length!==d.eligible||ranked.length<5||
    ranked.some((s,i)=>s.rank!==i+1||!Number.isFinite(s.score)||s.score<0||s.score>100)||
    new Set(ranked.map(s=>s.key)).size!==ranked.length)throw Error('Incomplete or inconsistent daily stock rankings.');
 // The frozen paper list can skip a third returning name without changing its score.
 const selected=d.shortlist??ranked.slice(0,5).map(s=>s.key);
 const repeats=d.repeated??[];
 if(!Array.isArray(selected)||selected.length!==5||new Set(selected).size!==5||
    !Array.isArray(repeats)||repeats.length>2||repeats.some(k=>!selected.includes(k)))
   throw Error('Invalid daily shortlist.');
 d.picks=selected.map(key=>ranked.find(s=>s.key===key));
 if(d.picks.some(s=>!s))throw Error('Shortlisted stock missing from today’s ranking.');
 for(const s of d.picks){
   s.bars=mapHistory(d,s,d.featured[s.key]);
   if(!s.bars.length)throw Error('Could not verify closing prices.')
 }
 const g=d.growth?.current;
 if(g){
    if(g.date!==d.asof||g.rows.length!==5||new Set(g.rows.map(p=>p.key)).size!==5||g.repeated.length>2||!(g.date<g.entry&&g.entry<g.exit)||!(Date.parse(g.created)<Date.parse(g.entry+'T09:15:00+05:30')))throw Error('Invalid growth record');
    d.picks=g.rows.map((q,i)=>{
      const s=d.stocks.find(x=>x.key===q.key);
      if(!s||s.close!==q.reference||s.sym!==q.sym||!Number.isFinite(q.net)||!(q.stop<q.reference&&q.reference<q.target))throw Error('Growth plan mismatch');
      s.bars=mapHistory(d,s,q.bars);
      if(!s.bars.length)throw Error('Growth history unavailable');
      s.growthRank=i+1;s.planNet=q.net;
      return s
    });
    d.repeated=g.repeated
 }
 return d
}
// Keep a verified public snapshot for outages. Never persist private account data.
const publicCache='strata-public-v1';
async function readEdition(info,text){
 if(!text||text.length>10000000)throw Error('Incomplete edition');
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 const revision=Array.from(new Uint8Array(bytes).slice(0,8),b=>b.toString(16).padStart(2,'0')).join('');
 if(revision!==info.revision)throw Error('Waiting for matching data');
 const data=prepare(JSON.parse(text));
 if(info.asof!==data.asof)throw Error('Wrong edition');
 return data
}
async function savedEdition(){
 try{
   const cache=await caches.open(publicCache);
   const stored=await (await cache.match('/saved-public')).json();
   const data=await readEdition(stored.info,stored.text);
   lastEdition=stored.info.revision;report=stored.info;
   return data
 }catch{return prepare(await readData('/edition.json'))}
}
async function refreshPublished(){
 const info=await readData(endpoint+'status.json?check='+Date.now(),9000);
 if(!/^[a-f0-9]{16}$/.test(info.revision)||!info.updated)throw Error('No valid status available.');
 if(report&&report.updated>info.updated)throw Error('Older status response');
 const changed=lastEdition!==info.revision;
 if(changed){
   if(publication&&info.asof<publication.asof)throw Error('Older edition');
   const file=await fetch(endpoint+'edition.json?edition='+info.revision,{cache:'no-store',signal:AbortSignal.timeout(18000)});
   if(!file.ok)throw Error('Unable to fetch forecasts');
   const text=await file.text();
   const data=await readEdition(info,text);
   publication=data;lastEdition=info.revision;
   if('caches' in window)caches.open(publicCache).then(c=>c.put('/saved-public',new Response(JSON.stringify({info,text})))).catch(()=>{})
 }
 report=info;issue='';return changed
}
async function deskData(path){
 if(path==='status')return {ready:true};
 if(!publication){
   try{await refreshPublished()}catch{issue='Cloud check unavailable. Showing the saved edition.';publication=await savedEdition()}
 }
 if(path==='market')return publication;
 if(path==='all')return publication.stocks;
 if(path.startsWith('stock?id=')){
    const key=decodeURIComponent(path.slice(9));
    const s=publication.stocks.find(x=>x.key===key);
    if(!s)throw Error('No such symbol in this edition.');
    const bars=await loadHistory(publication,s);
    return {...s,bars}
 }
 throw Error('No results available.')
}
const stampTime=t=>t?day(t.slice(0,10))+' · '+t.slice(11,16)+' IST':'Awaiting first scan';
const isLate=()=>report&&Date.now()-Date.parse(report.updated)>(phaseNow()==='Market open'?55:140)*60000;
function health(){
 const status=document.getElementById('status');
 if(!status||!M)return;
 const state=forecastState();
 let old=state==='Awaiting close data';
 if((page==='Dashboard'||page==='Forecasts'||page==='History'||page==='Results'||page==='Performance'||page==='Watchlist'||page==='Explorer'||page==='Stock')&&!issue){status.innerHTML=isLate()?'<div class="warning">Cloud check delayed · Last successful scan '+stampTime(report.updated)+'.</div>':'';return}
 if(!issue&&report?.pendingBSE&&page==='Session'){
   status.innerHTML='<div class="warning">NSE data received for '+day(report.pendingBSE)+'. Waiting for the BSE file. The latest complete prices are from '+day(M.asof,true)+'.</div>';return
 }
 if(!issue&&M.growth&&!growthBatch()){
   status.innerHTML='<div class="warning">No pre-open growth list was recorded. The score list below is for reference only.</div>';return
 }
 if(!issue&&old){
   status.innerHTML='<div class="warning">The first forecast session has ended. Waiting for both exchange files. Showing the previous forecast for comparison.</div>';return
 }
 let warning=issue||(isLate()?'Cloud check delayed. Showing the last completed scan.':!currentBatch()?'No pre-open estimates are available for this edition.':'');
 status.innerHTML=warning?' <div class="warning">'+esc(warning)+'</div>':''
}
function pulseLink(){
 return `<button class="quick feedlink" data-page="Session"><i class="lamp ${report&&!issue&&!isLate()?'lit':''}"></i>${report?'Cloud scan · '+stampTime(report.updated):'Saved edition'} ${I('arrow-up-right',14)}</button>`
}
async function pollMarket(){
 if(checking||!M||!modal.hidden||document.hidden||$('#chart.full'))return;
 checking=true;
 try{
   const changed=await refreshPublished();
   if(changed||publication!==M){
     if(modal.hidden&&!$('#chart.full')){await start(false);notice('Updated forecast data · '+day(M.asof,true))}
   }else if(page==='History')openArchive();
   else if(page==='Results'){sessionResults();icons()}
   else if(page==='Session')sessionPage();
   else if($('.feedlink')){$('.feedlink').outerHTML=pulseLink();icons()}
 }catch{issue='Unable to check for updates. Showing the last completed scan.'}
 finally{health();checking=false;refreshClock()}
}
let clockState='';
function refreshClock(){
 if(!M||!$('#deskclock'))return;
 const state=istDate()+forecastState()+phaseNow();updateGrowthTape();
 if(clockState&&state!==clockState){if(!modal.hidden||$('#chart.full')||!['Forecasts','Growth'].includes(page))return;clockState=state;render();return}
 clockState=state;
 $('#deskclock').innerHTML=timeStrip();icons()
}
setInterval(()=>{if(!document.hidden){refreshClock();health()}},30000);
setInterval(pollMarket,60000);
addEventListener('online',pollMarket);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)pollMarket()});
function sessionPage(){
 const r=report;
 if(!r){app.innerHTML=backlink()+'<div class="reading"><h1>Cloud scanner</h1><p>Unable to reach the latest check.</p>'+act('check','Retry','primary')+'</div>';return}
 const recent=r.rows.filter(s=>s.strength?.length);
 const value=q=>q.strength?.at(-1);
 app.innerHTML=`<div class="reading tape">${backlink()}<div class="bighead"><div><span class="mono copper">India &nbsp; / &nbsp; ${stampTime(r.updated)}</span><h1>Market <em>session.</em></h1></div><span class="statusLabel">${isLate()?'Delayed':esc(r.phase)}${r.reason?' · '+esc(r.reason):''}</span></div>
 <p class="studyIntro">Strata checks the shortlist, active paper tests, a rotating group of stocks and the Nifty 50 during market hours. It checks the daily exchange files around the clock. Each forecast stays fixed for comparison. A new complete close enables the next pre-open forecast.</p>
 <div class="pulseStat"><div><span>Last cloud run</span><b>${stampTime(r.updated)}</b></div><div><span>Last session check</span><b>${stampTime(r.checked)}</b></div><div><span>Session feeds returned</span><b>${r.received} / ${r.requested}</b></div><div><span>Last complete close</span><b>${day(r.asof,true)}</b></div></div>
 <div class="benchmark"><h2>Intraday strength</h2><p>Each point shows the share of the last 12 five-minute intervals that ended higher. The first interval compares with the opening price. The first hour uses available intervals. Observations may be delayed.</p>
 <div class="scroll"><table><thead><tr><th>Instrument</th><th>Last observation</th><th>Open</th><th>Observed price</th><th>From open</th><th>Strength</th><th>Higher intervals</th><th>Reading</th></tr></thead><tbody>${r.rows.map(q=>`<tr><td>${q.key==='NIFTY'?'Nifty 50':`<button data-stock="${esc(q.key)}">${esc(q.sym)}</button>`}</td><td>${q.end?stampTime(q.end):'Unavailable'}</td><td>${money(q.opening)}</td><td>${money(q.price)}</td><td>${q.opening>0&&q.price>0?pc(movePct(q.price,q.opening)):'—'}</td><td>${q.strength?.length>1?spark(q.strength,value(q)>=50?green:red,95,26):'—'}</td><td>${value(q)!=null?value(q)+'%':'—'}</td><td>${q.failed?'Latest request failed':esc(q.status)}${q.gap?' · '+q.gap+' missing':''}</td></tr>`).join('')}</tbody></table></div>
 <p>${recent.length?'The open and observed price are for the indicated session. The change excludes costs. The strength reading describes past movement. It does not predict the next interval.':'Session information is temporarily unavailable.'} Daily scores are independent of these readings.</p></div>
 <p>Exchange files checked ${stampTime(r.filesChecked)} · ${r.warnings?r.warnings+' source warnings':'No source warnings'}.</p>${act('check','Check for updates','btn')}</div>`;
 icons()
}
function accountPage(){
 if(!memberInfo){window.member?.login();return}
 modalView(dialogHead('Your account')+`<h3>${esc(memberInfo.name||'Google account')}</h3><p>${esc(memberInfo.email)}</p><p>Your signed-in watchlist syncs with this Google account. Guest watchlists are kept separately. Analyst notes and desk names stay in this browser.</p>${act('signout','Sign out','primary')}`)
}
addEventListener('strata-account',e=>{
 memberInfo=e.detail.user;
 watch=new Set(e.detail.stars??JSON.parse(localStorage.strataWatch||'[]'));
 if(!M)return;
 if($('#stocktable'))list();else if($('#chart'))updateChart()
});
function saveWatch(id){
 if(!memberInfo){localStorage.strataWatch=JSON.stringify([...watch]);return}
 window.member.star(id,watch.has(id)).catch(()=>notice('Could not save this change. Check your connection.'))
}
function forwardReport(t,g){
 const pending=hit=>hit==null?'Pending':hit?'Hit':'Miss';
 const table=t.rows?.length?`<div class="scroll"><table><thead><tr><th>Stock</th><th>Initial score</th>${t.dates.map(d=>'<th>'+day(d)+'</th>').join('')}</tr></thead><tbody>${t.rows.map(x=>`<tr><td>${esc(x.sym)}</td><td>${fmt(x.score,0)}</td>${x.checks.map(h=>`<td class="${h==null?'muted':h?'pos':'neg'}">${pending(h)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'';
 return table+`<p>${t.accuracy==null?'Waiting for both closes.':fmt(t.accuracy,1)+'% hit rate across ten checks.'} The shortlist is for paper research only.</p>`+
 (g.forwardCount?`<p>Across ${g.forwardCount} completed forward dates the original model recorded ${fmt(g.forwardOriginal.accuracy)}% hits and the challenger recorded ${fmt(g.forwardSecond.accuracy)}%.</p>`:'')
}
function levels(){
 if(!S.levels)return '';
 return `<section class="panel paperlevels">${title('Paper levels',pill('Simulation'))}<div>${row('Stop from close',pc(S.levels.stop))}${row('Target from close',pc(S.levels.target))}${row('Planned time exit',day(M.exit,true))}</div><p>Measured from the ${day(M.asof)} closing price. The fourth-session exit can be a loss. No orders are placed.</p></section>`
}
function webSettings(){
 modalView(dialogHead('Sources & settings')+`<div class="subhead"><b>Chart and dial motion</b>${act('motion',document.body.classList.contains('still')?'Off':'On','btn')}</div>
 <h3>Cloud scanner</h3><p>Latest report · ${stampTime(report?.updated)}. During regular trading hours the scanner is scheduled about every 20 minutes. It checks hourly through the night. Publication times depend on exchange files and provider availability.</p>
 ${editionInfo()}
 <p>The shortlist and chart use daily NSE or BSE closes in rupees. During regular trading hours the displayed price can update from Yahoo Finance. Check the quote time. Prices may be delayed. Scores and paper levels stay tied to the dated close. Session strength uses completed five-minute observations. TradingView and Screener links open separately. Availability varies by symbol.</p>
 <div class="row">${act('method','Signal scores','btn')}<button class="btn" data-page="Session">Session report</button></div>
 <h3>Privacy</h3><p>Sign-in is optional. Firebase handles your Google identity and keeps your watchlist tied to your account. Guest watchlists, chart notes and display settings stay in this browser.</p>`)
}
