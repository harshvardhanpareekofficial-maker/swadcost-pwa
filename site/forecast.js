const istDate=()=>india(Date.now()).slice(0,10);
const istClock=()=>india(Date.now()).slice(11,16);
const labelDate=d=>new Date(d+'T12:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'Asia/Kolkata'});
const movePct=(price,base)=>100*(price/base-1);
const spanPrice=(q,i)=>money(q.low[i])+' – '+money(q.high[i]);
const currentBatch=()=>M?.forecast?.current;
function phaseNow(){
 const today=istDate(), t=istClock();
 if(M?.holidays?.includes(today)||report?.updated?.startsWith(today)&&report.reason&&report.phase==='Closed'&&report.reason!=='Weekend')return 'Trading holiday';
 if([0,6].includes(new Date(today+'T12:00Z').getUTCDay()))return 'Weekend · Closed';
 return t<'09:15'?'Before open':t<'15:30'?'Market open':'After close'
}
function forecastState(){
 const f=currentBatch();
 if(!f)return 'Unavailable';
 const d=istDate(),t=istClock();
 if(d>f.dates[0]||d===f.dates[0]&&t>='15:30')return 'Awaiting close data';
 if(d===f.dates[0]&&t>='09:15')return 'In session';
 return 'Pre-open'
}
function datedForecast(s){
 const f=currentBatch();
 if(!f||f.signal!==M.asof)return null;
 const entry=f.sheet[s.key];
 return entry&&entry.reference===s.close?entry:null
}
function timeStrip(){
 const fresh=report&&!issue&&!report.pendingBSE&&!isLate();
 return `<div class="clockline"><span><i class="dot ${phaseNow()==='Market open'?'green':''}"></i>${phaseNow()}</span><b>${labelDate(istDate())} ${istDate().slice(0,4)} · ${istClock()} IST</b>
 <span class="lastclose">${page==='Forecasts'&&M.daily?'NSE close · '+day(M.daily.asof):'Last close · '+day(M.asof)}</span><div class="refreshers"><button class="scanline" data-page="Session"><i class="dot ${fresh?'green':''}"></i>${report?(issue?'Cached scan':isLate()?'Cloud delayed':'Cloud scan')+' · '+stampTime(report.updated):'Saved copy'}${I('arrow-up-right',14)}</button>
 ${icon('check','refresh-cw','Check for new forecasts','recheck')}</div></div>`
}
function forecastHeader(){
 if(growthBatch())return growthHeader();
 const f=currentBatch(), state=forecastState();
 const available=f&&state!=='Awaiting close data', validation=f?.validation;
 const tickerCount=f?Object.keys(f.sheet).length:0;
 const countUp=f?.rows.filter(q=>q.estimate[2]>q.estimate[0]*1.002).length;
 const qualifying=f?.rows.filter(q=>q.low[2]>q.high[0]*1.002).length;
 let verdict=!available?'Awaiting the next forecast':!qualifying?'No clear upside':qualifying+' potential setups';
 let summary=!available?'New forecasts require a complete exchange close and a pre-open timestamp.':
    !countUp?'None of the five is projected to beat its opening price after costs by '+day(f.dates[1])+'.':
    countUp+' of five projected to clear 0.20% costs by '+day(f.dates[1])+'. '+(!qualifying?'The ranges leave room for losses.':'Estimates can change direction.');
 return `<div id="deskclock">${timeStrip()}</div>
 <div class="fcHeading">
   <div><div class="fcKicker">India equities <i></i> Paper forecasts</div>
   <h1>${available?'Forecast for <em>'+labelDate(f.dates[0])+'</em>':f?'Forecast archive <em>· '+day(f.dates[0])+'</em>':'Forecast <em>pending</em>'}</h1></div>
   ${relief()}
   <div class="coverage"><button data-action="coverage"><b>${count(M.sizes[0]+M.sizes[1])}</b>listings scanned</button><button data-action="coverage"><b>${count(M.unique)}</b>unique stocks</button><button data-action="allForecasts"><b>${count(tickerCount)}</b>forecasts ${I('arrow-up-right',13)}</button></div>
 </div>
 <div class="verdict"><div><span class="outlookIcon">${I('scan-line',19)}</span><b>${verdict}</b><span>${summary}</span></div><button data-page="Performance">${validation?'Check accuracy':'Model results'} ${I('arrow-right',15)}</button></div>`
}
function forecastRail(s){
 if(page!=='Stock'&&growthPick(s))return growthRail(s);
 const f=currentBatch(),q=datedForecast(s);
 if(!q)return `<section class="panel fcRail">${title('Price forecast')}<p>${f?'Insufficient recent trading history or a price discontinuity.':'No forecast was locked before the open.'}</p>${act('coverage','View coverage','btn')}</section>`;
 const delta=movePct(q.estimate[2],q.reference),clear=q.low[2]>q.reference||q.high[2]<q.reference;
 return `<section class="panel fcRail"><div class="railhead">${title('Price forecast',pill(esc(s.sym),'violet'))}</div>
 <div class="forecastTotal"><span>${labelDate(f.dates[1])} · close estimate</span>
 <div><b>${money(q.estimate[2])}</b><strong class="${tone(delta)}">${pc(delta)}</strong></div>
 <small>vs ${money(q.reference)} at the ${day(f.signal)} close</small></div>
 <div class="fsteps">${[0,1,2].map((i)=>`<div class="fstep"><i></i><div><div><span>${day(f.dates[i===2?1:0])} · ${i?'Close':'Open'}</span><b>${money(q.estimate[i])}</b></div><small>${spanPrice(q,i)}</small></div></div>`).join('')}</div>
 <div class="railnote">${clear?'The estimated range is on one side of the last close.':'The range includes both gains and losses.'} ${act('range','How to read this '+I('arrow-up-right',13),'textbtn')}</div>
 </section>`
}
function forecastTable(){
 if(growthBatch())return growthTable();
 const f=currentBatch();
 if(!f)return '';
 return `<section class="fbook"><div class="bookhead"><div><h2>Five-stock forecast</h2><p>${forecastState()==='Awaiting close data'?'Archived · ':''}Locked ${stampTime(f.created)} · Changes from the ${day(M.asof)} close</p></div>
 <div class="row">${act('range','Forecast method '+I('info',15),'textbtn')}</div></div>
 <div class="scroll"><table class="plans"><thead><tr><th>Stock</th><th>${day(M.asof)} close</th><th>${day(f.dates[0])} open</th><th>${day(f.dates[0])} close</th><th>${day(f.dates[1])} close</th><th>Projected move</th><th>Paper stop</th><th>Paper target</th><th>Exit by</th></tr></thead>
 <tbody>${f.rows.map((q,i)=>{const change=movePct(q.estimate[2],q.reference),s=M.picks[i];
 return `<tr data-stock="${esc(q.key)}"><td><button data-stock="${esc(q.key)}">${esc(s.sym)}${I('arrow-up-right',14)}</button></td><td>${money(q.reference)}</td>${q.estimate.map((v,j)=>`<td title="${spanPrice(q,j)}">${money(v)}</td>`).join('')}<td class="${tone(change)}">${pc(change)}</td><td>${money(q.stop)}</td><td>${money(q.target)}</td><td>${day(f.exit)}</td></tr>`}).join('')}</tbody></table></div>
 <p>The paper plan uses the actual ${day(f.dates[0])} open if it falls between the stop and target. Those two levels are exit rules. The estimates above are model predictions. No orders are placed.</p></section>`
}
function forecastGuide(){
 if(page==='Growth'&&growthBatch())return growthGuide();
 modalView(dialogHead('How the forecast works')+`<h3>Three estimates per stock</h3>
 <p>Strata estimates the next session’s opening and closing prices and the following close. It compares the slopes of 10, 20 and 45 trading observations, distance to support and resistance, market moves, volatility and volume. Only data available before the forecast is used.</p>
 <p>The chart shows how the trend changes across 10, 20 or 45 sessions. Its slope is the average fitted rupee change per session divided by the latest close. The dotted projection shows estimated closes. The shaded area scales past errors to the stock’s volatility. Its width uses the 80th percentile of absolute errors on historical top-five picks. It can miss the actual price, especially for less actively traded stocks.</p>
 <h3>When is there clear upside?</h3><p>The low end of the second close range has to beat the high end of the opening range after 0.20% assumed costs. This is an experimental filter. A high signal score only describes how closely a stock matches the shortlist rules.</p>
 <h3>Can it beat a simple guess?</h3><p>Results compares Strata with carrying forward the last close. Forecasts are recorded before the open. They remain fixed even when the market price moves.</p>
 <button class="primary" data-page="Performance">See model results ${I('arrow-right',15)}</button>`)
}
function forecastLevels(){
 if(growthPick(S))return '';
 const f=currentBatch(),q=f?.rows.find(r=>r.key===S.key);
 if(!q)return levels();
 return `<section class="panel paperlevels"><div class="paneltitle"><h2>${esc(S.sym)} · Paper plan</h2>${pill('Simulation')}</div><div>
 ${row('Entry',day(f.dates[0])+' open')+row('Stop loss',money(q.stop))+row('Target',money(q.target))+row('Time exit',day(f.exit,true))}</div>
 <p>Skip if the session opens at or beyond either exit level. The actual result may be a loss.</p></section>`
}
function projectionResults(){
 const f=currentBatch(),h=M.forecast?.history||[];
 if(!f&&!h.length)return '<p>Waiting for the first pre-open forecast.</p>';
 const tests=[0,1,2].map(i=>h.flatMap(b=>b.rows.filter(q=>q.actual[i]!=null).map(q=>({guess:q.estimate[i],actual:q.actual[i],ref:q.reference}))));
 const rate=rows=>rows.filter(q=>Math.sign(q.guess-q.ref)===Math.sign(q.actual-q.ref)).length;
 const closes=[...tests[1],...tests[2]],n=closes.length,hits=rate(closes);
 const v=f?.validation,score=n?100*hits/n:null;
 const byMarket=h.reduce((r,b)=>[r[0]+b.market[0]+b.market[2],r[1]+b.market[1]+b.market[3]],[0,0]);
 const outcome=(actual,d)=>actual==null?(d<=M.asof?'Missing':'Pending'):money(actual);
 return `<div class="benchmark"><h2>Two-session price forecasts</h2><p>These are the original score-based picks. Their shorter model predicts the next two closes independently of the four-session growth list.</p>
 <p class="proof">${n?'<b>'+fmt(score)+'%</b> · '+hits+' of '+n+' directions correct on the frozen five.':'<b>Awaiting actual prices</b> · No completed forward checks yet.'} Direction is tracked separately from target reach.</p>
 <p>We check whether each of the next two closes went up, down or stayed flat against the original close. Open estimates are measured separately. Results cover up to 20 previous batches. Missing prices stay ungraded.</p>
 ${byMarket[1]?'<p>Across the full forecast universe, '+count(byMarket[0])+' / '+count(byMarket[1])+' observed close directions were correct ('+fmt(100*byMarket[0]/byMarket[1])+'%).</p>':''}
 ${[...(f?[f]:[]),...h].map((b,index)=>`<details class="proofrow" ${index===(h.length&&f?1:0)?'open':''}><summary>${day(b.dates[0])} &amp; ${day(b.dates[1],true)} · Recorded ${stampTime(b.created)}</summary>
 <div class="scroll"><table><thead><tr><th>Stock</th><th>Open est.</th><th>Actual</th><th>${day(b.dates[0])} est.</th><th>Actual close</th><th>${day(b.dates[1])} est.</th><th>Actual close</th></tr></thead>
 <tbody>${b.rows.map(q=>`<tr><td>${esc(stocks.find(s=>s.key===q.key)?.sym||q.key)}</td>${q.estimate.map((x,i)=>`<td>${money(x)}</td><td>${outcome(q.actual?.[i],b.dates[i===2?1:0])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`).join('')}
 ${!v?'':`<h3>Historical test · ${v.observations} top-five observations</h3>
 <div class="scroll"><table><thead><tr><th>Estimate</th><th>Direction correct</th><th>Model error</th><th>Unchanged price error</th></tr></thead><tbody>${['Next open','First close','Second close'].map((name,i)=>`<tr><td>${name}</td><td>${fmt(100*v.direction[i])}%</td><td>${fmt(v.error[i],3)}%</td><td>${fmt(v.baseline[i],3)}%</td></tr>`).join('')}</tbody></table></div>
 <p>Lower error is better. Error is the average absolute distance from the actual price as a share of the original close. Each historical forecast used earlier training dates only. ${v.error[2]>=v.baseline[2]?'At the second close, repeating the last price was at least as accurate.':''}</p>`}</div>`
}
