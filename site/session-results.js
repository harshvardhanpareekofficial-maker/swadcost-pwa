// Only compare a forecast with prices from its own entry date.
// An observed daily move is not the return on a four-session trade.
function resultsDay(){
 const latest=[M.asof,M.daily?.asof,M.lastSession?.date,M.business?.date].filter(Boolean).sort().at(-1);
 const today=istDate();
 return today>latest&&['Market open','After close'].includes(phaseNow())&&
   (report?.updated?.startsWith(today)||M.daily?.history.some(b=>b.entry===today)||growthBatch()?.entry===today)
   ?today:latest
}
function sessionRows(rows,date,kind){
 return rows.map(q=>{
   const intraday=report?.rows?.find(t=>t.key===q.key&&t.date===date&&!t.failed&&
     t.opening>0&&t.price>0&&t.end?.startsWith(date));
   const verified=q.opening>0&&q.closing>0;
   const quote=verified?null:intraday;
   const opening=verified?q.opening:quote?.opening,closing=verified?q.closing:quote?.price;
   const move=opening&&closing?(closing/opening-1)*100:null;
   const status=kind==='daily'?pc(q.actual):q.reach==='hit'?'Target hit':q.reach==='near'?'Near target':
     q.state==='Stop'?'Stopped out':q.state==='Skipped gap'?'Skipped':q.state==='Open'?'Still open':'Pending';
   const color=kind==='daily'?tone(q.actual):q.reach==='hit'?'pos':q.state==='Stop'?'neg':'';
   return {key:q.key,sym:q.sym,opening,closing,move,verified,preview:quote?.end,
     status:verified?status:quote?'Provisional':'Pending',color:verified?color:'muted'}
 })
}
function sessionTable(rows,kind){
 const max=Math.max(.01,...rows.map(q=>Math.abs(q.move||0)));
 const market=kind==='market';
 const anyPreview=rows.some(q=>q.preview);
 const headings=[market?'Growth watch':'Stock',market?'Prev. close':'Open',anyPreview?'Last price':'Close',market?'Day change':'From open',market?'20 sessions':kind==='daily'?'After costs':'Plan status'];
 const cells=rows.map(q=>{
   const width=48*Math.abs(q.move||0)/max;
   const sym=stocks.some(s=>s.key===q.key)?'<button data-stock="'+esc(q.key)+'">'+esc(q.sym)+I('arrow-up-right',13)+'</button>':esc(q.sym);
   return '<div class="resultLine" role="row"><div role="cell">'+sym+'</div>'+
     '<span role="cell" data-label="'+headings[1]+'">'+money(q.opening)+'</span>'+
     '<span role="cell" data-label="'+headings[2]+'">'+money(q.closing)+(q.preview?'<small>'+esc(q.preview.slice(11,16))+' IST</small>':'')+'</span>'+
     '<span role="cell" data-label="'+headings[3]+'" class="resultMove '+tone(q.move)+'"><i aria-hidden="true"><b style="width:'+width+'%;'+(q.move<0?'right':'left')+':50%"></b></i>'+pc(q.move)+'</span>'+
     '<strong role="cell" data-label="'+headings[4]+'" class="'+q.color+'">'+esc(q.status)+'</strong></div>'
 }).join('');
 return '<div role="table" aria-label="'+headings[4]+' by stock" class="resultTable"><div class="resultLine resultHead" role="row">'+headings.map(h=>'<span role="columnheader">'+h+'</span>').join('')+'</div>'+cells+'</div>'
}
function resultPanel(title,meta,body,note){
 return '<section class="resultPanel"><div class="resultTitle"><h2>'+title+'</h2><span>'+meta+'</span></div>'+body+'<p>'+note+'</p></section>'
}
function sessionResults(){
 const date=resultsDay(),today=date===istDate(),same=b=>b.entry===date;
 const daily=M.daily?.history.find(b=>same(b)&&b.lag===1);
 const plan=M.lastSession?.date===date?M.lastSession.rows:growthBatch()?.entry===date?growthBatch().rows:[];
 const business=M.business?.date===date?M.business.rows:[];
 const parts=[];
 if(daily){
   const rows=sessionRows(daily.rows,date,'daily');
   const graded=rows.filter(q=>q.verified);
   const n=daily.rows.filter(q=>q.actual>0).length;
   const meta=graded.length===rows.length?n+' of '+rows.length+' positive after costs':graded.length+' of '+rows.length+' verified';
   parts.push(resultPanel('Daily five',meta,sessionTable(rows,'daily'),
     'Open to close. Net returns deduct '+fmt(M.daily.cost)+'% in assumed costs. Only confirmed closes count.'))
 }
 if(plan.length){
   const rows=sessionRows(plan,date,'plan');
   const hits=plan.filter(q=>q.reach==='hit').length,near=plan.filter(q=>q.reach==='near').length;
   const complete=rows.every(q=>q.verified);
   const meta=complete?hits+' target hits · '+near+' near target':'Awaiting exchange closes';
   parts.push(resultPanel('4-session plans',meta,sessionTable(rows,'plan'),
     'Day one of the morning plans. Price changes run from the open and exclude costs. A plan can exit before the close or stay open for up to four sessions.'))
 }
 if(!daily)parts.push('<p class="resultEmpty">No final Daily Five was recorded before the open for '+day(date,true)+'.</p>');
 if(business.length){
   const rows=business.map(q=>({key:'N:'+q.sym,sym:q.sym,opening:q.bars.at(-2)?.[4],closing:q.price,
     move:q.technical.move,status:pc(q.technical.month),color:tone(q.technical.month)}));
   parts.push(resultPanel('2× / 3× Growth','NSE · '+day(date)+' close',sessionTable(rows,'market'),
     'These companies were screened after the close. The changes describe past prices and do not count as forecast wins.'))
 }
 app.innerHTML='<div class="dayHome sessionSheet"><div class="bizTop"><span>India · Equities</span>'+pulseLink()+icon('check','refresh-cw','Check for updates')+'</div>'+
   '<div class="dayHero"><div><div class="fcKicker">Paper tracking <i></i> '+day(date,true)+'</div><h1>'+(today?'Today’s':'Latest')+' <em>results</em></h1></div>'+relief()+
   '<button class="daySwitch" data-page="Performance">Model track record '+I('arrow-up-right',15)+'</button></div>'+
   parts.join('')+'<button class="dayPast" data-page="History">Forecasts by date '+I('arrow-right',15)+'</button></div>'
}
