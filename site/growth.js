const growthBatch=()=>M?.growth?.current;
const growthPick=s=>growthBatch()?.rows.find(q=>q.key===s?.key);
const growthRate=v=>v.closed?100*v.wins/v.closed:0;
function growthMode(){
 const g=growthBatch();
 if(!g)return 'Waiting for data';
 if(istDate()<g.entry||istDate()===g.entry&&istClock()<'09:15')return 'Before entry';
 if(istDate()===g.entry&&istClock()<'15:30')return 'In session';
 return 'Awaiting exchange files'
}
function reasonButton(k,copy=''){
 return act('why','<i class="bang">!</i>'+copy,'whyPick','aria-label="View evidence and risk for '+esc(k)+'" data-val="'+esc(k)+'"')
}
function growthHeader(){
 const g=growthBatch(),v=g.validation,n=g.rows.filter(q=>q.supported).length;
 const old=growthMode()==='Awaiting exchange files';
 return `<div id="deskclock">${timeStrip()}</div><div class="fcHeading"><div><div class="fcKicker">India equities <i></i> Four-session paper test</div>
 <h1>${old?'Tracking':'Paper plans'} <em>${labelDate(g.entry)}</em></h1></div>${relief()}
 ${dailyList()?dailySwitch():''}<div class="coverage growthCoverage"><button data-action="coverage"><b>${count(M.sizes[0]+M.sizes[1])}</b>listings scanned</button><button data-action="coverage"><b>${count(M.unique)}</b>unique stocks</button><button data-action="coverage"><b>${count(g.screened)}</b>plans ranked ${I('arrow-up-right',13)}</button></div></div>
 <div class="verdict"><div><span class="outlookIcon"><i class="bang">!</i></span><b>Paper only</b><span>${n<5?n+' of five meet both growth tests. The rest are watch only. ':''}${reachHeadline()}</span></div><button data-page="Performance">Check results ${I('arrow-right',15)}</button></div>`
}
function growthRail(s){
 const g=growthBatch(),p=growthPick(s),cost=0.20;
 const q=datedForecast(s),open=q?.estimate[0];
 const early=q?movePct(q.estimate[2],open)-cost:null;
 const weak=!p.supported;
 return `<section class="panel fcRail growRail"><div class="railhead">${title(weak?'Watch only':'Growth estimate',reasonButton(p.key,esc(s.sym)))}</div>
 <div class="forecastTotal"><span>Estimated net return · up to 4 sessions</span>
 <div><b class="${tone(p.net)}">${pc(p.net)}</b><strong>by ${day(g.exit)}</strong></div><small>From the ${day(g.entry)} open · 0.20% cost included</small></div>
 <div class="tradeDates">${row('Entry',day(g.entry)+' open')+row('Est. open',money(open))+row('Target',money(p.target))+row('Stop loss',money(p.stop))+row('Exit by',day(g.exit,true))}</div>
 <div class="railnote"><p>${weak?'This plan missed at least one growth test. ':''}${early==null?'No two-session comparison available.':'The shorter price model estimates <b class="'+tone(early)+'">'+pc(early)+'</b> after costs by '+day(currentBatch().dates[1])+'.'}${early<0&&p.net>0?' The two models disagree.':''}</p>${reasonButton(p.key,'See reasoning and risks')}</div></section>`
}
function growthTable(){
 const g=growthBatch();
 return `<section class="fbook growthBook"><div class="bookhead"><div><h2>Five growth candidates</h2><p>Locked ${stampTime(g.created)} · ${count(g.positive)} positive estimates · ${count(g.supported)} also passed the model’s likelihood test</p></div>${act('range','Ranking method '+I('info',15),'textbtn')}</div>
 <div class="scroll"><table class="plans"><thead><tr><th>Stock</th><th>${day(g.date)} close</th><th>Est. open</th><th>Actual open</th><th>Latest</th><th>From open¹</th><th>Est. net²</th><th>Stop</th><th>Target</th><th>Exit by</th></tr></thead>
 <tbody>${g.rows.map((q,i)=>`<tr><td>${reasonButton(q.key)}<button data-stock="${esc(q.key)}">${esc(q.sym)}</button></td><td>${money(q.reference)}</td><td>${money(datedForecast(M.picks[i])?.estimate[0])}</td><td id="opened${i}">—</td><td id="latest${i}">—</td><td id="mark${i}">—</td><td class="${tone(q.net)}">${pc(q.net)}${q.supported?'':' · Watch'}</td><td>${money(q.stop)}</td><td>${money(q.target)}</td><td>${day(g.exit)}</td></tr>`).join('')}</tbody>
 </table></div><p>¹ Price change from the observed open after 0.20% assumed costs. Quotes may be delayed. The closing report checks fills and exits. &nbsp; ² Estimated paper return through the first stop, target or time exit. Results can be negative.</p></section>`
}
function updateGrowthTape(){
 const g=growthBatch();
 if(!g||!document.getElementById('opened0'))return;
 g.rows.forEach((q,i)=>{
    const obs=report?.rows?.find(r=>r.key===q.key&&r.date===g.entry&&r.end&&r.price>0&&!r.failed);
    let t=latestQuote(M.picks[i]);
    if(t?.day!==g.entry)t=null;
    const socket=t&&(!obs||t.time>=Date.parse(obs.end));
    const price=socket?t.price:obs?.price, open=obs?.opening||t?.open;
    const when=socket?india(t.time).slice(11,19):obs?.end?.slice(11,16);
    const age=Date.now()-(socket?t.time:Date.parse(obs?.end));
    const late=age>(socket?60000:600000);
    const skipped=open>0&&(open<=q.stop||open>=q.target);
    const move=open>0&&price>0?movePct(price,open)-.20:null;
    document.getElementById('opened'+i).textContent=open>0?money(open):'Pending';
    document.getElementById('latest'+i).innerHTML=price>0?money(price)+'<small>'+esc(when)+' IST'+(late?' · delayed':'')+'</small>':'Pending';
    const mark=document.getElementById('mark'+i);
    mark.className=skipped||move==null?'muted':tone(move);
    mark.textContent=skipped?'Gap skipped':pc(move)
 })
}
function growthEvidence(){
 const p=growthPick(S),g=growthBatch();
 if(!p)return modalView(dialogHead('Evidence')+'<p>This stock is outside the current growth five.</p>');
 const c=p.context,r=c.financials,q=datedForecast(S);
 const num=x=>x==null?'Unavailable':fmt(x);
 const pct=x=>x==null?'Unavailable':fmt(x)+'%';
 const moneyOrNA=x=>x==null?'Unavailable':money(x);
 const crore=x=>x==null?'Unavailable':money(x)+' Cr';
 const quote=q?movePct(q.estimate[2],q.estimate[0])-.20:null;
 const risks=[
   !p.supported?'This plan did not clear both growth tests. It is tracked for comparison only.':'',
   quote<0&&p.net>0?'The separate two-session model projects a loss after costs. A longer holding period may also lose money.':'',
   c.volumeRatio<1?'Volume was below the prior 20-session average.':'',
   c.rsi>70?'RSI is above 70. The stock has already risen sharply.':'',
   r.dfii<0?'Reported foreign institutional ownership declined.':'',
   r.pe>60?'The share price exceeds 60 times trailing earnings.':'',
   c.patterns.includes('Bearish engulfing')?'The latest bearish engulfing candle points to selling pressure.':'',
   'The stop sits '+fmt(100*(1-p.stop/p.reference))+'% below the last close. A gap can cause a larger loss.'
 ].filter(Boolean);
 modalView(dialogHead(esc(p.sym)+' · Evidence and risks')+`<p>Ranked ${g.rows.indexOf(p)+1} of ${count(g.screened)} plans. The model estimates <b class="${tone(p.net)}">${pc(p.net)}</b> net from the next open through the first exit, no later than ${day(g.exit,true)}. Ranking considers profit frequency, size of gains and losses, and how consistently the models agree.</p>
 <h3>What could go wrong</h3><ul>${risks.map(s=>'<li>'+s+'</li>').join('')}</ul>
 <h3>Price and volume · ${day(g.date)}</h3>
 ${row('Close',money(p.reference))+row('Trading volume vs average',num(c.volumeRatio)+'×')+row('RSI',num(c.rsi))+row('20-session move vs Nifty 50',points(c.relative)+' pts')+row('Median daily turnover',crore(c.turnover))+row('Chart patterns',esc(c.patterns.join(' · ')||'None detected'))}
 <h3>Valuation and operations</h3><p>${r.asof?'Financial data checked '+day(r.asof,true)+'.':'Financial data unavailable for this snapshot.'} ${r.quarter?'Latest reported quarter ended '+day(r.quarter,true)+'.':''}</p>
 ${row('P/E',num(r.pe))+row('P/B',num(r.pb))+row('Book value per share',moneyOrNA(r.book))+row('Trailing revenue',crore(r.revenue))+row('Trailing profit',crore(r.profit))+row('Revenue growth',pct(r.growth))+row('Return on equity',pct(r.roe))+row('Debt to equity',num(r.de))+row('Receivables days',num(r.debtor))+row('Cash conversion days',num(r.cycle))}
 <h3>Ownership · ${esc(r.period||'Unavailable')}</h3>
 ${row('Promoter holding',pct(r.promoter))+row('FII holding',pct(r.fii))+row('Change in FII holding',r.dfii==null?'Unavailable':points(r.dfii)+' pts')}
 <h3>Company and policy context</h3>
 <p>${c.call?esc(c.call.summary)+' '+href(c.call.url,'Company source · '+c.call.date):'No verified call or company brief is attached.'}</p>
 <p>${c.policy?href(c.policy,'Possible sector policy match')+' · A topic match does not establish a benefit to this company.':'No matched government release in this scan.'} These sources provide context only. They do not add a price premium.</p>
 <p>${href('https://www.screener.in/company/'+encodeURIComponent(S.ex==='BSE'?S.key.slice(2):S.sym)+'/','Screener')} · ${href('https://www.tradingview.com/chart/?symbol='+encodeURIComponent(S.ex+':'+S.sym),'TradingView')}</p>
 ${act('range','How the five are chosen','primary')}`,'evidence')
}
function growthResults(){
 const g=growthBatch(), history=M.growth?.history||[], v=g?.validation;
 if(!g&&!history.length)return '';
 const closed=history.flatMap(d=>d.rows).filter(p=>p.net!=null);
 const achieved=closed.filter(p=>p.net>0).length;
 return `<div class="benchmark"><h2>Growth five · Returns after costs</h2><p>${closed.length?achieved+' of '+closed.length+' closed plans finished positive after costs ('+fmt(100*achieved/closed.length)+'%). Average '+pc(closed.reduce((a,p)=>a+p.net,0)/closed.length)+'.':'No completed paper exits yet. Profitability is reported separately from target reach.'} ${g?'The latest five start at the '+day(g.entry)+' open.':''}</p>
 ${history.map((d,i)=>`<details class="proofrow" ${!i?'open':''}><summary>${day(d.entry)} through ${day(d.exit,true)}</summary><div class="scroll"><table><thead><tr><th>Stock</th><th>Est. net</th><th>Open</th><th>Last close</th><th>Exit</th><th>Net / mark</th><th>Status</th></tr></thead><tbody>${d.rows.map(p=>`<tr><td>${esc(p.sym)}</td><td>${pc(p.estimate)}</td><td>${money(p.opened)}</td><td>${money(p.last)}</td><td>${money(p.closed)}</td><td>${pc(p.net??p.mark)}</td><td>${esc(p.state)} · ${day(p.on)}</td></tr>`).join('')}</tbody></table></div></details>`).join('')}
 ${!v?'':`<h3>Historical simulation · ${v.days} lists</h3><p>${day(v.first,true)} – ${day(v.last,true)} · ${v.wins} profitable exits out of ${v.closed} completed plans (${fmt(growthRate(v))}%). Average after costs <b class="${tone(v.mean)}">${pc(v.mean)}</b> per plan. The eligible stock pool averaged ${pc(v.pool)}. ${v.selected-v.closed} ungraded. The subset passing both filters made money on ${v.qualifiedWins} of ${v.qualified} completed plans.</p><p>The replay uses only earlier outcomes to train each day. Holding periods overlap. Historical fundamentals have less coverage than the current scan. The model was developed using these dates, so forward results matter most.</p>`}</div>`
}
function growthGuide(){
 modalView(dialogHead('How the growth five are chosen')+`<p>The scanner reads both exchanges each day, keeps one verified listing per company, and checks price, liquidity, continuity, volatility and trading restrictions. A stock can qualify after a pullback.</p>
 <h3>Predict the result from entry</h3><p>For each candidate, Strata studies similar conditions across stocks and the company’s own earlier four-session trades. It considers trend slopes, volume, price patterns, ownership and available company ratios. It ranks the estimated likelihood of a positive exit, the expected net move relative to volatility, and downside risk.</p>
 <p>The first filter requires a positive estimated net result after 0.20% costs. The second requires the model to favour a gain over a loss. This estimate is uncalibrated. If fewer than five qualify, the remaining names are marked Watch only. Up to two names can return from yesterday’s list.</p>
 <h3>Check what actually happens</h3><p>The simulated entry is the next session’s opening price. Skip an opening outside the stop and target. Exit at the first stop or target or the fourth close. The stop takes precedence if both levels are touched on the same day. Overnight gaps can change the exit price.</p>
 <h3>Why two estimates can differ</h3><p>The blue chart shows a separate, shorter two-session price forecast. The growth list estimates the four-session plan after costs, including its exit rules. The previous momentum shortlist remains in Results for independent evaluation.</p>
 <button class="primary" data-page="Performance">Check the evidence ${I('arrow-right',14)}</button>`)
}
