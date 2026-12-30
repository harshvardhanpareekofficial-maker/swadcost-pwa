// Dates in History are part of the URL. An open past edition stays selected on refresh.
const historyModels={daily:'Daily five',growth:'4 sessions',adaptive:'Hybrid trial',prices:'2-session prices'};
let archiveData,archiveToken=0;
const historyLink=(date,model)=>'#/History/'+encodeURIComponent(date)+'/'+model;
function validArchive(doc){
 if(!doc||!Array.isArray(doc.growth)||!Array.isArray(doc.adaptive)||!Number.isFinite(Date.parse(doc.updated)))return false;
 return [...doc.growth,...doc.adaptive].every(b=>/^\d{4}-\d{2}-\d{2}$/.test(b.entry)&&b.date<b.entry&&b.entry<b.exit&&
    Date.parse(b.created)<Date.parse(b.entry+'T09:15:00+05:30')&&b.rows.length===5&&new Set(b.rows.map(r=>r.key)).size===5&&
    b.rows.every(q=>Number.isFinite(q.estimate)&&0<q.stop&&q.stop<q.reference&&q.reference<q.target))
}
function dataTable(headers,rows){
 return `<div class="histScroll" tabindex="0" aria-label="Forecast table"><table><thead><tr>${headers.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>${rows}</tbody></table></div>`
}
function historySymbol(q,i){
 const sym=q.sym||stocks.find(s=>s.key===q.key)?.sym||q.key;
 const label=`<span class="histOrdinal">0${i+1}</span>${esc(sym)}`;
 return `<th scope="row">${stocks.some(s=>s.key===q.key)?'<button title="Open current stock page" data-stock="'+esc(q.key)+'">'+label+'</button>':label}${q.supported===false?'<small>Watch only</small>':''}</th>`
}
function priceArchive(b){
 const dates=[b.entry,b.exit];
 const rows=b.rows.map((q,i)=>`<tr>${historySymbol(q,i)}<td>${money(q.reference)}</td>${q.estimate.map((x,j)=>`<td class="estCell">${money(x)}</td><td>${q.actual?.[j]==null?(M.asof>=dates[j===2?1:0]?'Missing':'Pending'):money(q.actual[j])}</td>`).join('')}</tr>`).join('');
 return `<p class="histNote">The original score shortlist has its own forecasts for the next open and two closes. Each estimate stays fixed after publication.</p>`+
 dataTable(['Stock','Reference','Est. open','Actual open',day(b.entry)+' est.','Actual close',day(b.exit)+' est.','Actual close'],rows)
}
function historyOutcome(q){
 let text=q.reach==='hit'?'Target hit':q.reach==='near'?'Near target':q.state==='Pending'?'Awaiting open':q.state;
 const sub=q.reach==='near'?q.state+' · '+day(q.reached):q.on?day(q.on):'';
 const style=q.reach==='hit'?'pos':q.reach==='near'?'copper':q.state.startsWith('Stop')?'neg':'muted';
 if(q.preview)return `<span class="copper">${q.preview.reach==='hit'?'Target seen':'Near target'}</span><small>Provisional · ${esc(q.preview.end.slice(11,16))}</small>`;
 return `<span class="${style}">${esc(text)}</span>${sub?'<small>'+esc(sub)+'</small>':''}`
}
function rangeLine(q){
 const start=q.opened??q.reference,range=x=>Math.max(0,Math.min(100,(x-q.stop)*100/(q.target-q.stop)));
 const high=q.preview?.high??q.high;
 return `<div class="histRange"><span>${money(q.stop)}</span><i><b style="left:${range(start)}%"></b>${high==null?'':'<em style="left:'+range(high)+'%"></em>'}</i><span>${money(q.target)}</span></div>`
}
function historyPlan(b){
 const rows=b.rows,closed=rows.filter(q=>q.net!=null),hits=rows.filter(q=>q.reach==='hit').length,near=rows.filter(q=>q.reach==='near').length;
 const wins=closed.filter(q=>q.net>0).length,mean=closed.length?closed.reduce((s,q)=>s+q.net,0)/closed.length:null;
 const pending=rows.every(q=>q.state==='Pending');
 const boxes=[['Target hits',pending?'Pending':hits+' / 5'],['Near only',pending?'Pending':near+' / 5'],['Profitable exits',closed.length?wins+' / '+closed.length:'—'],['Avg. net return',pc(mean)]];
 return `<div class="histMetrics">${boxes.map(([name,value],i)=>'<div><span>'+name+'</span><b class="'+(i===3?tone(mean):'')+'">'+value+'</b></div>').join('')}</div>
 ${dataTable(['Stock','Reference','Est. net','Actual open','Stop loss → Target','Highest¹','Exit price','Net / mark','Outcome'],rows.map((q,i)=>`<tr>${historySymbol(q,i)}
 <td>${money(q.reference)}</td><td class="estCell">${pc(q.estimate)}</td><td>${money(q.opened)}</td>
 <td>${rangeLine(q)}</td><td>${money(q.preview?.high??q.high)}</td><td>${money(q.closed)}</td>
 <td class="${tone(q.net??q.mark)}">${pc(q.net??q.mark)}${q.net==null&&q.mark!=null?'<small>Open</small>':''}</td><td>${historyOutcome(q)}</td></tr>`).join(''))}
 <div class="histFoot"><p>¹ Highest observed price through the exit session. The white tick marks entry or reference and the green dot marks the high. On a stop day, only the opening price can count toward the high. Intraday readings are provisional.</p>
 <p>Near means at least 95% of the rise from entry, within 0.5% of the target. A near miss can still end in a loss. Net returns include an assumed 0.20% cost. Skipped entries and missing quotes never count as hits.</p></div>`
}
function historyPage(doc,saved){
 const [,chosen,mode]=location.hash.slice(2).split('/');
 const model=Object.hasOwn(historyModels,mode)?mode:(dailyList()?'daily':'growth');
 const prices=doc.prices||[currentBatch(),...(M.forecast?.history||[])].filter(Boolean).map(b=>({...b,date:b.signal,entry:b.dates[0],exit:b.dates[1]}));
 const daily=(M.daily?.history||[]).map(d=>({...d,date:d.source,exit:d.entry,id:d.entry+(d.lag===2?'~early':'')}));
 const growth=doc.growth.map(b=>{
   if(b.entry!==M.lastSession?.date||doc.asof>=b.entry)return b;
   return {...b,rows:b.rows.map(r=>{
     const q=M.lastSession.rows.find(x=>x.key===r.key&&x.sym===r.sym&&x.opening!=null&&x.on===b.entry);
     return q&&r.state==='Pending'?{...r,...q,preview:null}:r
   })}
 });
 const data={...doc,prices,daily,growth}, batches=data[model],index=chosen?batches.findIndex(b=>(b.id||b.entry)===chosen):0;
 const b=batches[index],trial=doc.trial;
 const controls=`<div class="histTabs">${Object.entries(historyModels).map(([id,label])=>{
   const to=data[id].find(x=>x.entry===b?.entry)||data[id][0];
   return to?`<a href="${historyLink(to.id||to.entry,id)}" ${model===id?'aria-current="page"':''}>${label}</a>`:''
 }).join('')}</div>`;
 const step=(i,icon,label)=>batches[i]?`<a aria-label="${label}" href="${historyLink(batches[i].id||batches[i].entry,model)}">${I(icon)}</a>`:`<span aria-hidden="true">${I(icon)}</span>`;
 const selector=`<div class="histPicker">${step(index+1,'chevron-left','Earlier forecast')}${I('calendar-days',16)}
 <select id="archiveDate" aria-label="Choose forecast by entry date">${!b?'<option selected disabled>Choose another date</option>':''}${batches.map(d=>`<option value="${d.id||d.entry}" ${b===d?'selected':''}>${day(d.entry,true)}${d.lag===2?' · early':''} · locked ${day(d.created.slice(0,10))}</option>`).join('')}</select>
 ${step(index-1,'chevron-right','Later forecast')}</div>`;
 const explanation=model==='adaptive'?hybridExplanation(b,doc):'';
 const summary=['prices','daily'].includes(model)?'':historySummary(batches.filter(d=>d.version===b?.version),doc.asof);
 app.innerHTML=`<section class="histWrap ${model==='prices'?'historyPrices':'historyPlans'}">
  <div class="histTop"><div>${backlink()}<h1>Prediction <em>history.</em></h1></div>
  <div class="histDate"><label for="archiveDate">Entry date · ${batches.length} ${batches.length===1?'list':'lists'}</label>${selector}</div></div>
  <div class="histSwitch">${controls}<button class="textbtn" data-page="Performance">Model results ${I('arrow-up-right',15)}</button></div>
  ${saved?'<p class="copper">Saved archive · '+stampTime(doc.updated)+'. Later results may be unavailable.</p>':''}
  ${b?`<div class="histLine"><span>${I('calendar-days',15)} Forecast based on <b>${day(b.date,true)}</b></span><span>${I('clock',15)} Locked <b>${stampTime(b.created)}</b></span><span>Entry <b>${day(b.entry,true)}</b> ${I('arrow-right',14)} Exit by <b>${day(b.exit,true)}</b></span></div>${model==='daily'?dailyArchive(b):model==='prices'?priceArchive(b):historyPlan(b)}`:'<p>No saved predictions for this date and model. Choose a recorded entry date.</p>'}
  ${summary}${explanation}
  <p class="histUpdated">Paper research · Last archive update ${stampTime(model==='daily'?report?.updated||doc.updated:doc.updated)} · Select a symbol for its current chart.</p>
 </section>`;
 $('#archiveDate').onchange=e=>visit('History',e.target.value,model);
 const labels=$$('.histScroll thead th').map(th=>th.textContent);
 for(const td of $$('.histScroll tbody td'))td.dataset.label=labels[td.cellIndex];
 icons()
}
function historySummary(batches,date){
 const complete=batches.filter(b=>b.exit<=date||b.rows.every(q=>q.net!=null||q.state==='Skipped gap'));
 const rows=complete.flatMap(b=>b.rows);
 const hits=rows.filter(q=>q.reach==='hit').length,near=rows.filter(q=>q.reach==='near').length;
 const rate=x=>rows.length?fmt(100*x/rows.length,1)+'%':'—';
 return `<div class="histSummary"><div><h2>Completed lists for this model</h2><p>${rows.length?count(rows.length)+' picks across '+complete.length+' lists.':'Waiting for the first completed list.'} The 93% goal requires 186 of 200 forward picks.</p></div>
 <div><span>Exact targets</span><b>${rate(hits)}</b></div><div><span>Target or near</span><b>${rate(hits+near)}</b></div></div>`
}
async function openArchive(){
 const token=++archiveToken;
 const active=()=>page==='History'&&token===archiveToken&&modal.hidden;
 if(!archiveData)app.innerHTML='<div class="loading">Opening prediction history…</div>';
 try{
   if(!archiveData||archiveData.updated!==report?.updated){
      const d=await readData(endpoint+'history.json?at='+encodeURIComponent(report?.updated||Date.now()));
      if(!validArchive(d)||archiveData&&d.updated<archiveData.updated)throw Error('Invalid archive');
      if(!active())return;
      archiveData=d
   }
   if(active())historyPage(archiveData,!!issue||archiveData.asof<M.asof)
 }catch{
   if(!active())return;
   try{
     const fallback=archiveData||await readData('/history.json');
     if(!validArchive(fallback))throw Error();
     if(active())historyPage(fallback,true)
   }catch{
     if(active())app.innerHTML=backlink()+'<p>Prediction history is unavailable.</p>'+act('retry','Try again','btn')
   }
 }
}
