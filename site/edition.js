const points=x=>x==null?'—':(x>0?'+':'')+fmt(x,1);
function editionSummary(){
 const tile=(key,name,arr,format)=>act(key,`<div><label>${name}</label><div class="value">${format(arr.at(-1))} <span class="${tone(arr.at(-1)-arr.at(-2))}">${points(arr.at(-1)-arr.at(-2))}</span></div></div>${spark(arr.slice(-25),arr.at(-1)>=arr.at(-2)?green:red)}`,'tile panel');
 return `<div class="summary">${tile('coverage','Mean score',M.averages,x=>fmt(x,1))}${tile('strong','Scoring 70+',M.strong,count)}
 ${act('breadth',`<div class="wide"><label>Market breadth</label><div class="breadth"><span class="pos">${I('arrow-up-right',16)}${count(M.up)}</span><div class="breadbar"><i style="flex:${M.up}"></i><i style="flex:${M.unique-M.up-M.down}"></i><i style="flex:${M.down}"></i></div><span class="neg">${I('arrow-down-right',16)}${count(M.down)}</span></div></div>`,'tile panel')}
 ${act('coverage',`<div><label>Listings scanned</label><div class="value">${count(M.sizes[0]+M.sizes[1])}<small>${count(M.unique)} unique</small></div></div><div class="radar"><i></i><i></i><i></i></div>`,'tile panel')}</div>`
}
function chartLink(){
 const sym=S.ex+':'+S.sym;
 return `<a class="tv" href="https://www.tradingview.com/chart/?symbol=${encodeURIComponent(sym)}" title="Price chart on TradingView" target="_blank" rel="noopener noreferrer">TV ${I('arrow-up-right',14)}</a>`
}
function editionChart(){
 const r=S;
 return `<div class="stocktop"><div><div class="company"><h2>${esc(r.name)}</h2>${pill(r.ex,'quiet')}${icon('star','star','Toggle watchlist',watch.has(r.key)?'saved':'')}</div>
 <div class="quoteArea"><div class="quote">${quoteRow(r)}</div>${r.score!=null?act('method','Signal '+fmt(r.score,0)+'/100','scoreMarker'):''}</div><div id="quote-time">${priceTime(r)}</div></div>
 <div class="row charticons">${act('journal',I('notebook-pen',16)+'<span>Notes</span>','journal','aria-label="Notes"')}${chartLink()}${icon('expand','maximize-2','Expand or restore chart')}</div></div>
 <div class="graphbar"><div class="periods">${['1W','1M','2M','3M'].map(k=>act('period',k,k===chartState.period?'active':'',`data-val="${k}"`)).join('')}</div>
 ${act('layers',I('sliders-horizontal',14)+' Indicators','layers')}</div>
 <div id="plot"></div><div class="legend"><span><i class="sample priceline"></i>Price (₹)</span>${chartState.trend?'<span><i class="sample trend"></i>'+chartState.window+'D trend</span>':''}${chartState.avg?'<span><i class="sample avg"></i>SMA 20</span>':''}${page!=='Forecasts'&&datedForecast(r)?'<span><i class="sample projection"></i>2-session forecast</span>':''}<span><i class="sample vol"></i>Volume</span><small>${esc(r.sym)}</small></div>${trendReadout(r)}`
}
function editionPage(detail=false){
 const countStrong=S.stability;
 const lead=detail?backlink()+`<div class="bighead"><div><span class="mono copper">${esc(S.sym)} &nbsp; / &nbsp; ${S.ex} &nbsp; / &nbsp; ${day(priceDate(S),true)}</span><h1>${esc(S.name)}</h1></div></div>`:
 forecastHeader();
 const picks=`<section class="panel picks">${title(growthBatch()?'Growth five':'Score watchlist',pill(growthBatch()?'Est. net · 4 sessions':'5 of '+M.eligible,'quiet'))}
 <div class="choices">${M.picks.map((p,i)=>`<button class="pick ${S.key===p.key?'active':''}" data-stock="${esc(p.key)}"><span class="rankno">0${i+1}</span>${badge(p)}<div class="names"><strong>${esc(p.sym)}</strong><small>${M.repeated?.includes(p.key)?'Repeat · ':''}${growthBatch()?'<span class="'+tone(p.planNet)+'">'+pc(p.planNet)+'</span> · '+(growthPick(p).supported?'Est. net':'Watch only'):esc(p.name)}</small></div><span class="mini-price">${smallChart(p)}</span><div class="price" title="${priceTime(p)}"><span class="mobile-sym">${esc(p.sym)}${M.repeated?.includes(p.key)?' · Repeat':''}</span>${growthBatch()?'<span class="mobileNet '+tone(p.planNet)+'">'+pc(p.planNet)+' est.</span>':''}<b>${money(currentPrice(p))}</b><small class="${tone(priceChange(p))}">${pc(priceChange(p))}</small><span class="asof-mark">${latestQuote(p)?india(latestQuote(p).time).slice(11,19):'Close'}</span></div></button>`).join('')}</div>
 <button class="explore" data-page="Explorer">Explore all stocks ${I('arrow-right',15)}</button></section>`;
 app.innerHTML=lead+`<div class="${detail?'detailgrid':'grid'}">${detail?'':picks}<section class="panel chart" id="chart">${editionChart()}</section>${forecastRail(S)}</div>${detail?forecastLevels():forecastTable()}
 <div class="researchExtras">${scoreCard()}
 <section class="panel smallpanel tech">${title('Signal history')}<div class="pairs">${row('Previous score',fmt(S.previous,0))+row('Five-session change',points(S.five))+row('Scores available',(S.historyCount??'—')+' / '+M.dates.length)}</div><div class="tags">${S.patterns.map(p=>pill(esc(p),'mint')).join('')}</div></section>
 <section class="panel smallpanel"><div class="paneltitle"><h2>Rank stability</h2>${I('list-filter',16)}</div><p>${S.rank&&Number.isInteger(countStrong)?`${esc(S.sym)} ranks in the top five by score in <b>${countStrong} of 5</b> tests. Each test varies the scoring assumptions.`:esc(S.flags.join(' · ')||'No rank available.')}</p>
 ${S.rank?act('stress','View stability '+I('arrow-right',14),'textbtn'):''}</section>
 <section class="panel smallpanel">${title('Research links')}<div class="pubrefs">${href('https://www.screener.in/company/'+encodeURIComponent(S.ex==='BSE'?S.key.slice(2):S.sym)+'/','Screener financials')+href('https://www.tradingview.com/chart/?symbol='+encodeURIComponent(S.ex+':'+S.sym),'TradingView prices')}</div></section>
 </div><footer>${act('profile',`<span id="deskName">${esc(localStorage.strataDesk||'My desk')}</span>${I('pencil',12)}`,'byline','title="Name your research desk"')}<span>Paper research · Prices in ₹ · Scores are not probabilities</span>${act('settings','Sources & settings '+I('arrow-up-right',14))}</footer>`;
 attachGraph(S)
}
function publicTable(){
 let rows=stocks.filter(r=>(page!=='Watchlist'||watch.has(r.key))&&match(r,filter.q)&&({'All stocks':true,'Forecast available':r.est!=null,'Projected rise':r.changeEst>0,'Projected fall':r.changeEst<0,'Eligible':!!r.rank,'NSE':r.ex==='NSE','BSE':r.ex==='BSE','70+ score':r.score>=70,'Rising scores':r.delta>0,'Falling scores':r.delta<0,'Volume surge':r.patterns.includes('Volume surge'),'Breakout':r.patterns.some(p=>/breakout/.test(p)),'Cup & handle':r.patterns.some(p=>/cup/i.test(p))})[filter.type]);
 const sort=filter.sort;rows.sort((a,b)=>a[sort]==null?(b[sort]==null?0:1):b[sort]==null?-1:(filter.asc?1:-1)*(sort==='sym'?a.sym.localeCompare(b.sym):sort==='close'?settledPrice(a)-settledPrice(b):a[sort]-b[sort]));
 const nt=Math.max(1,Math.ceil(rows.length/30));filter.p=Math.min(nt-1,Math.max(0,filter.p));
 $('#stocktable').innerHTML=`<div class="subhead"><span>${count(rows.length)} equities · ${currentBatch()?"Close forecast for "+day(currentBatch().dates[1],true):"No active forecast"}</span><div class="row">${icon('prev','chevron-left','Previous stocks')}${filter.p+1} / ${nt}${icon('next','chevron-right','Next stocks')}</div></div>
 <div class="scroll"><table><thead><tr><th></th>${Object.entries({sym:'Stock',rank:'Rank',close:'Close (₹)',est:'Est. close',changeEst:'Est. vs '+day(M.asof),score:'Signal / 100',delta:'Score Δ'}).map(([k,v])=>`<th>${act('sort',v+(k===sort?(filter.asc?' ↑':' ↓'):''),'',`data-val="${k}"`)}</th>`).join('')}<th>Signals</th></tr></thead><tbody>${rows.slice(filter.p*30,(filter.p+1)*30).map(r=>`<tr data-stock="${esc(r.key)}"><td>${act('watch',I('star',16),watch.has(r.key)?'saved':'',`data-val="${esc(r.key)}" aria-label="Toggle watchlist"`)}</td><td><button class="row" data-stock="${esc(r.key)}">${badge(r)}<div class="names"><b>${esc(r.sym)}</b><small>${r.ex} · ${esc(r.name)}</small></div></button></td><td>${r.rank||'—'}</td><td>${money(settledPrice(r))}<small style="display:block">${day(priceDate(r))}</small></td><td>${money(r.est)}</td><td class="${tone(r.changeEst)}">${pc(r.changeEst)}</td><td>${pill(fmt(r.score,0),r.rank?'mint':'quiet')}</td><td class="${tone(r.delta)}">${points(r.delta)}</td><td>${esc(r.patterns.slice(0,2).join(' · ')||'—')}</td></tr>`).join('')}</tbody></table></div>${rows.length?'':`<div class="empty">${!watch.size&&page==='Watchlist'?'Star any stock to save it here.':'No matching stocks.'}${act('search','Search stocks','btn')}</div>`}`;
 icons()
}
function editionResults(){
 const g=M.comparison,t=M.tested;
 const tr=(name,x)=>`<tr><td>${name}</td><td>${x.hits} / ${x.n}</td><td>${fmt(x.accuracy)}%</td><td class="${tone(x.mean)}">${pc(x.mean)}</td></tr>`;
 app.innerHTML=`<div class="reading">${backlink()}<div class="bighead"><div><span class="mono copper">Paper research &nbsp; / &nbsp; ${day(istDate(),true)}</span><h1>Model <em>results.</em></h1></div><span class="statusLabel">Paper only</span></div>
 <button class="textbtn" data-page="History">View predictions by date ${I('arrow-right',14)}</button>
  ${studySummary()}${dailyResults()}${targetBoard()}${projectionResults()}<h2 class="legacy">Original long-only test</h2><p class="lead">${g.original.hits===g.challenger.hits?'Both models recorded the same number of hits.':(g.original.hits>g.challenger.hits?'The original':'The challenger')+' recorded '+count(Math.abs(g.original.hits-g.challenger.hits))+' more correct '+(Math.abs(g.original.hits-g.challenger.hits)===1?'prediction':'predictions')+'.'} This comparison uses historical data. The forward test is separate.</p>
 <div class="benchmark"><h2>Historical comparison · positive after costs</h2><p>${day(g.first,true)} – ${day(g.last,true)} · ${g.tested} signal dates · ${g.excluded} excluded</p>
 <div class="scroll"><table><thead><tr><th>Model</th><th>Correct</th><th>Hit rate</th><th>Mean two-day move</th></tr></thead><tbody>${tr('Original',g.original)+tr('Challenger',g.challenger)}</tbody></table></div>
 <p>Five stocks per date. Each of the next two closes had to beat the first open after 0.20% costs. These observations overlap. The two-day move uses the second close.</p></div>
 <div class="benchmark"><h2>Original forward test · ${day(t.dates[0])} and ${day(t.dates[1],true)}</h2><p>${esc(t.state)} at publication · ${t.done} / ${t.total} checked. This earlier test kept its original 95% threshold and requires all ten checks. This directional test does not count toward the target goal. Even a perfect result across two days cannot establish consistent accuracy.</p>${forwardReport(t,g)}</div></div>`;icons()
}
function editionInfo(){
 return `<div class="counts">${row('NSE listings',count(M.sizes[0]))+row('BSE listings',count(M.sizes[1]))+row('Verified stocks after deduplication',count(M.unique))+row('Ownership records',count(M.owners))+row('Financial ratio coverage',count(M.ratios))+row('Scored',count(M.technical))+row('Momentum screen',count(M.eligible))+row('Plans ranked for growth',count(growthBatch()?.screened))+row('Two-session forecasts',count(Object.keys(currentBatch()?.sheet||{})))}</div><p>Published from the ${day(M.asof,true)} close. Unverified identifiers are excluded and NSE takes precedence for dual listings. Projections require 45 recent price observations, traded volume and continuity. The mean includes all scored stocks. The 70+ count includes unranked stocks.</p>`
}
function webMethod(){
 modalView(dialogHead('Signal scores')+`<p>Strata combines trend, momentum, trading volume, price structure and available fundamentals. Scores run from zero to 100. Higher values mean closer alignment with the screen.</p>
 <p>Liquidity, volatility, continuity and momentum checks decide which stocks can be ranked. The growth five are ranked separately using simulated trade outcomes. A stock can appear on that list without passing the momentum screen. Scores are rounded for display. Strata ranks stocks using the full scores. The stability check compares five scoring variations.</p>
 <p>The scanner combines historical data, lagged ownership and available financial reports. The share price chart uses exchange closes. The signal score is rated out of 100.</p>
 <p>Scores are not probabilities. Strata places no trades. The model comparison remains on hold.</p>`)
}
function editionLayers(){
 modalView(dialogHead('Price indicators')+Object.entries({trend:'Trend, support and resistance',avg:'20-observation moving average'}).map(([k,t])=>`<label class="check"><input type="checkbox" id="opt-${k}" ${chartState[k]?'checked':''}>${t}</label>`).join('')+`<p>The curve is green above the first visible price and red below it. Each bar represents trading volume in shares. The dashed channel uses the selected trend length with parallel support and resistance. The blue projection shows frozen estimates and an error range.</p>${act('apply','Apply indicators','primary')}`)
}
