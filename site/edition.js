// A dated Strata publication is available without connecting a local scanner.
const localDesk='http://127.0.0.1:8731';
let publication=null,peer=null,deskWindow=null,requestId=0,checkWindow,handshake;
const awaiting=new Map();
async function deskData(path){
 if(peer)return new Promise((resolve,reject)=>{
    const id=++requestId;
    const timer=setTimeout(()=>{awaiting.delete(id);reject(Error('Scanner timeout. Check your desktop window.'))},15000);
    awaiting.set(id,{resolve,reject,timer});peer.postMessage({id,path})
 });
 if(path==='status')return {ready:true};
 if(!publication){
   const response=await fetch('/edition.json',{cache:'no-cache'});
   if(!response.ok)throw Error('The published edition could not be loaded.');
   const data=await response.json();
   if(!data.stocks?.length)throw Error('Edition unavailable. Please reload.');
   for(const s of data.stocks){
      s.factors??={Trend:0,Momentum:0,Volume:0,Structure:0,Fundamentals:0};
      s.delta=s.path.at(-2)!=null?Math.round(10*s.score-s.path.at(-2))/10:null;
      s.previous=s.path.at(-2)==null?null:s.path.at(-2)/10;
      s.five=s.path.at(-6)==null?null:Math.round(10*s.score-s.path.at(-6))/10
   }
   data.picks=data.stocks.filter(s=>s.rank).slice(0,5);
   publication=data
 }
 if(path==='market')return publication;
 if(path==='all')return publication.stocks;
 if(path==='comparison')return publication.comparison;
 if(path.startsWith('stock?id=')){
    const key=decodeURIComponent(path.slice(9));
    const s=publication.stocks.find(x=>x.key===key);
    if(!s)throw Error('No such symbol in this edition.');
    const bars=s.path.flatMap((v,i)=>v==null?[]:[[publication.dates[i],(s.path[i-1]??v)/10,null,null,v/10,s.volume[i]]]);
    return {...s,bars}
 }
 throw Error('This view requires your scanner.')
}
function endConnection(){
 if(peer){peer.close();peer=null}
 if(deskWindow&&!deskWindow.closed)deskWindow.close();
 location.replace('/#/Dashboard');location.reload()
}
function connectDesk(){
 if(peer)return endConnection();
 if(deskWindow&&!deskWindow.closed){deskWindow.close();deskWindow=null}
 deskWindow=window.open(localDesk+'/connect.html','_blank','popup,width=495,height=550');
 if(!deskWindow){notice('Allow a popup to connect this tab.');return}
 clearInterval(checkWindow);clearTimeout(handshake);
 handshake=setTimeout(()=>{if(!peer){if(deskWindow&&!deskWindow.closed)deskWindow.close();notice('No scanner found. Start Open Strata.cmd on this PC and try again.')}},4000);
 checkWindow=setInterval(()=>{
   if(!deskWindow||deskWindow.closed){clearInterval(checkWindow);clearTimeout(handshake);deskWindow=null;if(peer)endConnection()}
 },900);
}
addEventListener('message',e=>{
 if(e.origin!==localDesk||!deskWindow||e.source!==deskWindow||peer)return;
 if(e.data==='strata:ready'){deskWindow.postMessage('strata:request',localDesk);clearTimeout(handshake)}
 if(e.data!=='strata:granted'||!e.ports[0])return;
 peer=e.ports[0];
 peer.onmessage=({data:{id,data,error,closed}})=>{
   if(closed)return endConnection();
   let req=awaiting.get(id);if(!req)return;
   clearTimeout(req.timer);awaiting.delete(id);
   if(error)req.reject(Error(error));else req.resolve(data)
 };
 for(const key of Object.keys(tabs))delete tabs[key];Object.assign(tabs,fullTabs);
 modal.hidden=true;modal.innerHTML='';app.hidden=false;app.innerHTML='<div class="loading">Connecting to your desk…</div>';
 S=null;M=null;stocks=[];publication=null;document.body.classList.remove('edition');
 $('#connect').innerHTML=I('unplug',16)+'<span>Disconnect</span>';$('#connect').title='Disconnect scanner';
 history.replaceState({},'','#/Dashboard');filter={q:'',type:'All stocks',sort:'rank',asc:true,p:0};
 Object.assign(chartState,{type:'line',avg:false});start();notice('Personal scanner connected · Read only');
});
addEventListener('pagehide',()=>{if(deskWindow&&!deskWindow.closed)deskWindow.close()});
addEventListener('pageshow',e=>{if(e.persisted&&peer)location.reload()});
function deskPage(){
 modalView(dialogHead(peer?'Connected desk':'Connect your scanner')+`<p>${peer?'This tab reads market data and paper results from your own computer. Keep the scanner window open for updates. Use your desktop dashboard to change sources or import files.':'The published edition shows Strata scores at the close on '+day(M.asof,true)+'. Connect your personal scanner for daily prices, five-minute charts, financials and paper tests.'}</p>
 ${peer?'':'<h3>On your Strata computer</h3><p>Run <b>Open Strata.cmd</b> and wait for the dashboard. Select Connect below and approve read-only access in the window that opens. Only this browser tab connects. Close that window to disconnect.</p>'}
 ${act('pair',peer?'Disconnect':'Connect to this PC','primary')}
 <p>Private notes and uploaded documents stay on the device. The public edition works on its own.</p>`)
}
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
 <div class="quote"><b>${fmt(r.score,1)}</b><span class="${tone(r.delta)}">${r.delta!=null?points(r.delta)+' pts':''}</span></div></div>
 <div class="row charticons">${act('journal',I('notebook-pen',16)+'<span>Notes</span>','journal','aria-label="Notes"')}${chartLink()}${icon('expand','maximize-2','Expand or restore chart')}</div></div>
 <div class="graphbar"><div class="periods">${['1W','1M','2M','3M'].map(k=>act('period',k,k===chartState.period?'active':'',`data-val="${k}"`)).join('')}</div>
 ${act('layers',I('sliders-horizontal',14)+' Indicators','layers')}</div>
 <div id="plot"></div><div class="legend"><span><i class="sample priceline"></i>Signal score</span>${chartState.trend?'<span><i class="sample trend"></i>Trend line</span>':''}${chartState.avg?'<span><i class="sample avg"></i>SMA 20</span>':''}<span><i class="sample vol"></i>Volume score</span><small>${esc(r.sym)} · / 100</small></div>`
}
function editionPage(detail=false){
 const countStrong=Object.values(S.without||{}).filter(x=>x<=5).length;
 const lead=detail?backlink()+`<div class="bighead"><div><span class="mono copper">${esc(S.sym)} &nbsp; / &nbsp; ${S.ex} &nbsp; / &nbsp; ${day(M.asof,true)}</span><h1>${esc(S.name)}</h1></div></div>`:
 topbar('Market overview')+`<div class="launchlinks editionbar"><span class="quick">Published scores · Paper research</span><button data-page="Results" class="quick hold">Model results · On hold ${I('arrow-up-right',15)}</button></div>`+editionSummary();
 const picks=`<section class="panel picks">${title('Paper shortlist',pill('5 / '+M.eligible,'quiet'))}
 <div class="choices">${M.picks.map((p,i)=>`<button class="pick ${S.key===p.key?'active':''}" data-stock="${esc(p.key)}"><span class="rankno">0${i+1}</span>${badge(p)}<div class="names"><strong>${esc(p.sym)}</strong><small>${esc(p.name)}</small></div>${spark(p.path.filter(v=>v!=null).slice(-22),p.delta>=0?green:red,55,28)}<div class="price"><b data-sym="${esc(p.sym)}">${fmt(p.score,1)}</b><small class="${tone(p.delta)}">${points(p.delta)}</small></div></button>`).join('')}</div>
 <button class="explore" data-page="Explorer">Explore all stocks ${I('arrow-right',15)}</button></section>`;
 app.innerHTML=lead+`<div class="${detail?'detailgrid':'grid'}">${detail?'':picks}<section class="panel chart" id="chart">${editionChart()}</section>${scoreCard()}
 <section class="panel smallpanel tech">${title('Signal history')}<div class="pairs">${row('Previous score',fmt(S.previous,1))+row('Five-session change',points(S.five))+row('Scores available',S.bars.length+' / '+M.dates.length)}</div><div class="tags">${S.patterns.map(p=>pill(esc(p),'mint')).join('')}</div></section>
 <section class="panel smallpanel"><div class="paneltitle"><h2>Rank stability</h2>${I('list-filter',16)}</div><p>${S.rank?`${esc(S.sym)} stays in the top five in <b>${countStrong} of 5</b> tests. Each test removes a different scoring factor from every candidate.`:esc(S.flags.join(' · ')||'No rank available.')}</p>
 ${S.rank?act('stress','Inspect the rankings '+I('arrow-right',14),'textbtn'):''}</section>
 <section class="panel smallpanel">${title('Research links')}<div class="pubrefs">${href('https://www.screener.in/company/'+encodeURIComponent(S.ex==='BSE'?S.key.slice(2):S.sym)+'/','Screener financials')+href('https://www.tradingview.com/chart/?symbol='+encodeURIComponent(S.ex+':'+S.sym),'TradingView prices')}</div></section>
 </div><footer><span>Scores out of 100 · Changes in points · No orders placed</span>${act('settings','Sources & settings '+I('arrow-up-right',14))}</footer>`;
 attachGraph(S)
}
function publicTable(){
 let rows=stocks.filter(r=>(page!=='Watchlist'||watch.has(r.key))&&match(r,filter.q)&&({'All stocks':true,'Eligible':!!r.rank,'NSE':r.ex==='NSE','BSE':r.ex==='BSE','70+ score':r.score>=70,'Rising scores':r.delta>0,'Falling scores':r.delta<0,'Volume surge':r.patterns.includes('Volume surge'),'Breakout':r.patterns.some(p=>/breakout/.test(p)),'Cup & handle':r.patterns.some(p=>/cup/i.test(p))})[filter.type]);
 const sort=filter.sort;rows.sort((a,b)=>a[sort]==null?(b[sort]==null?0:1):b[sort]==null?-1:(filter.asc?1:-1)*(sort==='sym'?a.sym.localeCompare(b.sym):a[sort]-b[sort]));
 const nt=Math.max(1,Math.ceil(rows.length/30));filter.p=Math.min(nt-1,Math.max(0,filter.p));
 $('#stocktable').innerHTML=`<div class="subhead"><span>${count(rows.length)} equities · Score changes in points</span><div class="row">${icon('prev','chevron-left','Previous stocks')}${filter.p+1} / ${nt}${icon('next','chevron-right','Next stocks')}</div></div>
 <div class="scroll"><table><thead><tr><th></th>${Object.entries({sym:'Stock',rank:'Rank',score:'Score',delta:'1 day',five:'5 days'}).map(([k,v])=>`<th>${act('sort',v+(k===sort?(filter.asc?' ↑':' ↓'):''),'',`data-val="${k}"`)}</th>`).join('')}<th>Signals</th></tr></thead><tbody>${rows.slice(filter.p*30,(filter.p+1)*30).map(r=>`<tr data-stock="${esc(r.key)}"><td>${act('watch',I('star',16),watch.has(r.key)?'saved':'',`data-val="${esc(r.key)}" aria-label="Toggle watchlist"`)}</td><td><button class="row" data-stock="${esc(r.key)}">${badge(r)}<div class="names"><b>${esc(r.sym)}</b><small>${r.ex} · ${esc(r.name)}</small></div></button></td><td>${r.rank||'—'}</td><td>${pill(fmt(r.score,1),r.rank?'mint':'quiet')}</td><td class="${tone(r.delta)}">${points(r.delta)}</td><td class="${tone(r.five)}">${points(r.five)}</td><td>${esc(r.patterns.slice(0,2).join(' · ')||'—')}</td></tr>`).join('')}</tbody></table></div>${rows.length?'':`<div class="empty">${!watch.size&&page==='Watchlist'?'Star any stock to save it here.':'No matching stocks.'}${act('search','Search stocks','btn')}</div>`}`;
 icons()
}
function editionResults(){
 const g=M.comparison,t=M.tested;
 const tr=(name,x)=>`<tr><td>${name}</td><td>${x.hits} / ${x.n}</td><td>${fmt(x.accuracy)}%</td><td class="${tone(x.mean)}">${pc(x.mean)}</td></tr>`;
 app.innerHTML=`<div class="reading">${backlink()}<div class="bighead"><div><span class="mono copper">Paper research &nbsp; / &nbsp; ${day(M.asof,true)}</span><h1>Model <em>results.</em></h1></div><span class="statusLabel">On hold</span></div>
 <p class="lead">${g.original.hits===g.challenger.hits?'Both models recorded the same number of hits.':(g.original.hits>g.challenger.hits?'The original':'The challenger')+' recorded '+count(Math.abs(g.original.hits-g.challenger.hits))+' more correct '+(Math.abs(g.original.hits-g.challenger.hits)===1?'prediction':'predictions')+'.'} This comparison uses historical data. The forward test is separate.</p>
 <div class="benchmark"><h2>Historical comparison</h2><p>${day(g.first,true)} – ${day(g.last,true)} · ${g.tested} signal dates · ${g.excluded} excluded</p>
 <div class="scroll"><table><thead><tr><th>Model</th><th>Correct</th><th>Hit rate</th><th>Mean two-day move</th></tr></thead><tbody>${tr('Original',g.original)+tr('Challenger',g.challenger)}</tbody></table></div>
 <p>Five stocks per date. Each of the next two closes had to beat the first open after 0.20% costs. These observations overlap. The two-day move uses the second close.</p></div>
 <div class="benchmark"><h2>Forward test · ${day(t.dates[0])} and ${day(t.dates[1],true)}</h2><p>${esc(t.state)} at publication · ${t.done} / ${t.total} checked. More than 95% requires ten correct calls. Even a perfect result across two days cannot establish consistent accuracy.</p>${act('connect','View newer results with your scanner '+I('arrow-right',16),'textbtn')}</div></div>`;icons()
}
function editionInfo(){
 return `<div class="counts">${row('NSE listings',count(M.sizes[0]))+row('BSE listings',count(M.sizes[1]))+row('Unique stocks',count(M.unique))+row('Scored',count(M.technical))+row('Ranked',count(M.eligible))}</div><p>Published from the ${day(M.asof,true)} close. NSE takes precedence for dual listings. The mean includes all scored stocks. The 70+ count includes unranked stocks.</p>`
}
function webSettings(){
 modalView(dialogHead('Sources & settings')+`<div class="subhead"><b>Chart and dial motion</b>${act('motion',document.body.classList.contains('still')?'Off':'On','btn')}</div>
 <h3>${peer?'Personal scanner':'Published edition'}</h3>
 <p>${peer?'This tab is connected to your read-only desktop scanner. Use the local dashboard for imports, filings and transcripts.':'The public chart tracks Strata’s daily signal score. The bars show the volume factor. A score measures how closely a stock fits the model. It is neither a price nor a probability of profit.'}</p>
 ${peer?coverage():editionInfo()}
 <div class="row">${act('connect',peer?'Manage connection':'Connect desk','btn')+act('method','Signal scores','btn')}</div>
 <p>Watchlists and notes are saved in this browser only. External chart and financial links open separately.</p>`)
}
function webMethod(){
 modalView(dialogHead('Signal scores')+`<p>Strata combines trend, momentum, trading volume, price structure and available fundamentals. Scores run from zero to 100. Higher values mean closer alignment with the screen.</p>
 <p>Liquidity, volatility, continuity and momentum checks decide which stocks can be ranked. The stress test drops one input at a time and ranks the same candidates again.</p>
 ${peer?'':'<p>Earlier scores use historical market data and lagged ownership. The last observation may also include newer financial reports. Only sessions with a score appear on the chart.</p>'}
 <p>Scores are not probabilities. Strata places no trades. The model comparison remains on hold.</p>`)
}
function editionLayers(){
 modalView(dialogHead('Score indicators')+Object.entries({trend:'Linear trend line',avg:'20-observation moving average'}).map(([k,t])=>`<label class="check"><input type="checkbox" id="opt-${k}" ${chartState[k]?'checked':''}>${t}</label>`).join('')+`<p>The curve is green above the first visible score and red below it. The bars show the volume factor on a scale from 0 to 100.</p>${act('apply','Apply indicators','primary')}`)
}
