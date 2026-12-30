// The one-session estimate runs from the next actual opening trade to that close.
const dailyList=()=>M?.daily?.history?.[0];
const dailyStocks=()=>dailyList()?.rows.map(q=>stocks.find(s=>s.key===q.key)).filter(Boolean)||[];
const dayPct=(v,n=4)=>v==null?'—':(v>0?'+':'')+fmt(v,n)+'%';
function dailySwitch(){
 return `<div class="daySwitch" aria-label="Forecast horizon"><button data-page="Dashboard" aria-pressed="${page==='Dashboard'}">Daily five</button><button data-page="Growth" aria-pressed="${page==='Growth'}">4 sessions</button></div>`
}
function dayStatus(b){
 if(b.entry<=M.daily.asof)return 'Completed';
 if(b.entry<istDate()||b.entry===istDate()&&istClock()>='15:30')return 'Awaiting close';
 if(b.entry===istDate()&&istClock()>='09:15')return 'In session';
 return b.lag===2?'Early forecast':'Pre-open forecast'
}
function dayPrice(q){
 const s=stocks.find(t=>t.key===q.key),t=s&&latestQuote(s);
 if(t)return {value:t.price,label:india(t.time).slice(11,16)+' IST'+(Date.now()-t.time>60000?' · delayed':'')};
 if(!s)return {value:q.reference,label:day(dailyList().source)+' close'};
 return {value:s.close,label:day(M.asof)+' close'}
}
function dayRows(b){
 return b.rows.map((q,i)=>{
  const price=dayPrice(q);
  return `<button class="dayRow" data-action="dailyStock" data-val="${esc(q.key)}" aria-pressed="${S.key===q.key}">
  <span class="dayRank">0${i+1}</span><span class="daySym">${esc(q.sym)}<small data-asof>${price.label}</small></span>
  <span class="dayPrice">${money(price.value)}</span><span class="dayMove ${tone(q.estimate)}">${dayPct(q.estimate)}<small class="${tone(q.net)}">${dayPct(q.net)} net</small></span></button>`
 }).join('')
}
function updateDayQuotes(){
 if(!dailyList())return;
 for(const el of $$('.dayRow')){
    const q=dailyList().rows.find(x=>x.key===el.dataset.val);
    if(!q)continue;
    const p=dayPrice(q);
    el.querySelector('.dayPrice').textContent=money(p.value);
    el.querySelector('[data-asof]').textContent=p.label
 }
}
function dailyFocus(q,b){
 const cash=q.actual!=null;
 return `<aside class="dayFocus">
 <div class="dayFocusName"><b>${esc(q.sym)}</b><span>${day(b.entry,true)}</span></div>
 <div class="dayValue"><span>Est. open to close</span><strong class="${tone(q.estimate)}">${dayPct(q.estimate)}</strong><small>After costs <b class="${tone(q.net)}">${dayPct(q.net)}</b></small></div>
 <div class="dayFacts">${row(day(b.source)+' reference',money(q.reference))+row('5-session return',pc(q.week))+row('20-session return',pc(q.month))+row('Volume vs median',fmt(q.volume)+'×')+row('Avg. daily range',fmt(q.range)+'%')}</div>
 <div class="dayAction"><p>${cash?'Actual open-to-close move '+pc(q.gross)+' · '+pc(q.actual)+' after costs.':q.net<=0?'Watch only. The estimate does not cover the 0.20% assumed trading cost.':'Paper estimate only. A positive forecast can still lose money.'}</p>
 <button data-stock="${esc(q.key)}">Open stock page ${I('arrow-up-right',15)}</button></div></aside>`
}
function dailyArchive(b){
 const rows=b.rows.map((q,i)=>`<div class="dailyArchiveRow"><button data-stock="${esc(q.key)}">${esc(q.sym)}</button><span>${dayPct(q.estimate)}</span><span>${money(q.opening)}</span><span>${money(q.closing)}</span><span class="${tone(q.gross)}">${dayPct(q.gross)}</span><span class="${tone(q.actual)}">${dayPct(q.actual)}</span></div>`).join('');
 return `<div class="dailyArchive"><div class="dailyArchiveRow"><b>Stock</b><span>Forecast</span><span>Open</span><span>Close</span><span>Actual</span><span>Net</span></div>${rows}</div>
 <p>${b.lag===2?'Early forecast using two-session-old data.':'Pre-open forecast using the preceding trading session.'} Forecast and actual compare that day’s open to its close. Net subtracts 0.20 percentage points. Missing prices stay ungraded.</p>`
}
function dailyResearch(){
 const d=M.daily,s=d.study,t=s.trading,c=s.calendar;
 const v=dailyList()?.lag===2?s.early:s.next;
 return `<section class="dayResearch"><div class="dayActuals"><div class="daySubhead"><h2>Past NSE leaders</h2><span>Observed prices</span></div>
 <div class="leaderLine"><span>Session</span><span>Open to close</span><span>Previous close to close</span></div>
 ${d.leaders.slice(0,5).map(r=>`<div class="leaderLine"><span>${day(r.date)}</span>${[r.day,r.close].map(x=>`<span><b>${esc(x.symbol)}</b><i class="pos">${pc(x.pct)}</i></span>`).join('')}</div>`).join('')}
 <p>One leader per measure. Thinly traded stocks can top the list. Their published opens may be difficult to trade.</p></div>
 <div class="dayInsights"><div class="daySubhead"><h2>What the model learned</h2><span>${t.sessions} sessions</span></div>
 <p>Of ${t.sessions} intraday leaders, ${t.eligible} qualified the day before. Two patterns stood out among those ${t.eligible} stocks.</p>
 <div class="signalKey"><span>Prior session</span><span>Leaders</span><span>Eligible pool</span></div>
 ${[['Volume above 2× median',t.volume,t.typicalVolume],['20-day breakout',t.breakout,t.typicalBreakout]].map(([name,a,b])=>`<div class="signalKey"><span>${name}</span><span>${a}%</span><span>${b}%</span><i style="--bars:${a}%;--base:${b}%"></i></div>`).join('')}
 <p>In the 730 calendar days through ${day(c.end,true)} (${c.sessions} sessions), ${c.flat} close-to-close winners finished flat or down from their open.</p>
 <details><summary>Historical test · ${v.days} sessions</summary><p>${day(v.first,true)} to ${day(v.last,true)}. This ${dailyList().lag===2?'early':'one-session'} model averaged ${dayPct(v.mean,4)} after costs. The eligible pool averaged ${dayPct(v.average,4)}. It picked the NSE intraday leader ${v.best} times and the best eligible stock ${v.eligibleBest} times. ${v.wins} of ${v.graded} picks made money. These dates were used for model development.</p></details></div></section>`
}
function dailyPage(){
 const b=dailyList(),q=b.rows.find(q=>q.key===S.key)||b.rows[0],n=b.rows.filter(x=>x.net>0).length;
 const info=b.entry<=M.daily.asof?'Completed list. See History for the closing returns.':b.entry<istDate()?'Waiting for the NSE closing file. This list is past its forecast date.':b.lag===2?'Early list using '+day(b.source)+' data. The next closing file will update the ranking.':'Based on '+day(b.source)+' data. Ranked before the open.';
 const stat=n? n+' of 5 clear the 0.20% cost assumption.':'None of the five clears the 0.20% cost assumption.';
 const test=b.lag===2?M.daily.study.early:M.daily.study.next;
 app.innerHTML=`<div class="dayHome"><div id="deskclock">${timeStrip()}</div>
 <div class="dayHero"><div><div class="fcKicker">NSE equities <i></i> ${dayStatus(b)}</div><h1>Daily five <em>${labelDate(b.entry)}</em></h1></div>${relief()}${dailySwitch()}</div>
 <div class="dayStrip"><span><i class="bang">!</i> <b>${n?'Paper forecast':'Watch only'}</b> ${stat}</span><span>${info}${b.source>M.asof?' Charts use '+day(M.asof)+' closes until both exchange files arrive.':''}</span></div>
 <div class="dayGrid"><section class="dayRoster"><div class="daySubhead"><h2>Top 5 · Open to close</h2><span>${count(b.eligible)} ranked</span></div>
 <div class="dayColumns"><span>Stock</span><span>Price (₹)</span><span>Est. move</span></div>${dayRows(b)}
 <button data-page="History" class="dayPast">Forecasts by date ${I('arrow-right',15)}</button></section>
 <section id="chart" class="panel chart">${editionChart()}</section>${dailyFocus(q,b)}</div>
 <div class="dayByline"><span>Open to close · Paper forecast saved ${stampTime(b.created)}</span><button data-page="Results">${test.days}-session replay · ${dayPct(test.mean,4)} net per pick ${I('arrow-up-right',14)}</button></div>
 ${dailyResearch()}
 <footer><span>Strata · Indian equity research</span><button data-page="Explorer">Explore all stocks ${I('arrow-right',15)}</button></footer></div>`;
 attachGraph(S)
}
async function selectDay(key){
 const row=dailyList()?.rows.find(q=>q.key===key);
 if(!row||page!=='Dashboard')return;
 const token=++detailToken;
 const value=await loadDetails(key);
 if(token!==detailToken||page!=='Dashboard')return;
 S=value;
 history.replaceState({...history.state},'','#/Dashboard/'+encodeURIComponent(key));
 $$('.dayRow').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.val===key)));
 $('.dayFocus').outerHTML=dailyFocus(row,dailyList());
 updateChart();watchPrices();icons();
 if(matchMedia('(max-width:745px)').matches)$('#chart').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
function dailyResults(){
 if(!M.daily)return '';
 const data=M.daily.history.filter(d=>d.entry<=M.daily.asof&&d.lag===1);
 const net=data.flatMap(d=>d.rows.map(q=>q.actual).filter(v=>v!=null));
 return `<div class="benchmark"><h2>Daily five · Open to close</h2><p>${net.length?net.filter(v=>v>0).length+' of '+net.length+' observed trades finished positive. Mean net '+dayPct(net.reduce((a,b)=>a+b,0)/net.length)+'.':'No settled daily forecasts yet.'} Only the final pre-open lists count here. Early versions stay in History.</p>
 ${[['Previous close',M.daily.study.next],['Early forecast',M.daily.study.early]].map(([k,s])=>`<p><b>${k} · development test</b> · ${s.graded} picks across ${s.days} sessions. Mean after costs ${dayPct(s.mean,4)} against ${dayPct(s.average,4)} for the eligible pool. Ranked the actual market leader in the five on ${s.best} days.</p>`).join('')}
 <p>The daily model ranks liquid NSE equities using past prices, volume, volatility, gaps and trend patterns. Up to two stocks can repeat from the previous list. The model refits after each new NSE file. Performance is simulated and may be worse with slippage.</p></div>`
}
