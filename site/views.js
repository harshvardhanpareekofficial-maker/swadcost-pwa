const toolsList=['profile','journal','search','settings','stress','method','rules','connect','layers','strong','coverage','breadth','indices','technical','policy'];
function initPages(){
 window.addEventListener('popstate',()=>showAddress().catch(err=>notice(err.message)));
 window.history.scrollRestoration='manual';
}
function backlink(){return act('back',I('arrow-left',16)+' Back','backink')}
function visit(name,key=S?.key,tool='',tab=''){
 const parts=[name,key||'',tool,tab].map(x=>encodeURIComponent(x)).join('/').replace(/\/+$/,'');
 history.replaceState({...history.state,y:window.scrollY},'');
 history.pushState({owned:true,y:0},'',name==='Dashboard'&&!tool?'#/Dashboard':'#/'+parts);
 return showAddress()
}
function goBack(){if(history.state?.owned)history.back();else{history.replaceState({},'','#/Dashboard');showAddress()}}
async function showAddress(scroll=true){
 if(!M)return;
 const token=++detailToken;
 let [dest,key,tool,tab]=location.hash.slice(2).split('/').map(x=>{try{return decodeURIComponent(x)}catch{return ''}});
 page=[...Object.keys(tabs),'Stock',...(peer?['Checkpoint','Research']:[])].includes(dest)?dest:'Dashboard';
 if(dest==='Dashboard'&&!key)key=M.picks[0]?.key;
 if(key&&S?.key!==key&&stocks.some(r=>r.key===key)){
   const rec=await loadDetails(key);if(token!==detailToken)return;S=rec
 }
 section=tabnames.includes(tab)?tab:'Overview';
 document.body.classList.remove('locked');modal.innerHTML='';modal.hidden=true;app.hidden=false;
 document.title='Strata · '+(page==='Stock'?S.name:page);
 if(toolsList.includes(tool)&&(peer||!['technical','policy','indices','rules'].includes(tool))){
    nav();app.hidden=true;app.innerHTML='';
    await route({target:{closest:()=>({dataset:{action:tool}})}},true);
    document.title='Strata · '+(modal.querySelector('h2')?.textContent||tool)
 } else render();
 if(scroll)window.scrollTo(0,history.state?.y||0)
}
function welcome(){
 return `<div class="launchlinks"><button class="quick phaseBtn" data-page="Session" id="pulseStatus">Market session</button>
 <button data-page="Results" class="quick hold">Paper only · On hold ${I('arrow-up-right',15)}</button>
 ${act('testday',I('calendar-check',16)+' Two-day test · '+esc(M.checkpoint.state),'quick')}</div>`
}
function stockPage(){
 app.innerHTML=backlink()+`<div class="bighead"><div><span class="mono copper">${esc(S.sym)} &nbsp; / &nbsp; ${S.ex} &nbsp; / &nbsp; ${day(M.asof,true)}</span><h1>${esc(S.name)}</h1></div></div>
 <div class="detailgrid"><section id="chart" class="chart">${chartPanel()}</section>${scoreCard()}${plan()}${technicals()}${facts()}</div><section id="research" class="research">${research()}</section>`;
 attachGraph(S)
}
function statusBand(){return `<button class="statusBand" data-action="testday"><span>${I('calendar-check',20)} Two-day accuracy test</span><b>${esc(M.checkpoint.state)} &nbsp; · &nbsp; ${M.checkpoint.done||0} of 10 checked ${I('arrow-right')}</b></button>`}
function checkPage(){
 let g=M.checkpoint;
 if(!g.rows.length){app.innerHTML=backlink()+'<h1>Record mismatch</h1><p>Results are on hold until the original entries can be verified.</p>';return}
 let result=c=>`<span class="${c.hit==null?'muted':c.hit?'pos':'neg'}">${c.status}${c.hit==null?'':' · '+fmt(c.net,Math.abs(c.net)<.01?5:2)+'%'}</span>`;
 app.innerHTML=`<div class="reading">${backlink()}<div class="bighead"><div><span class="mono copper">Paper research &nbsp; / &nbsp; Signals from the ${day(g.signal,true)} close</span><h1>Two-day <em>accuracy</em></h1></div><div class="statusLabel">${esc(g.state)}</div></div>
 <p class="lead">The prediction for all five stocks is the same. Each closing price must beat the ${day(g.dates[0])} open after 0.20% costs. A flat result counts as a miss.</p>
 <div class="numbersheet">${g.days.map((d,i)=>`<div><label>${day(g.dates[i])} · ${d.done}/5 checked</label><strong>${d.accuracy==null?'Pending':fmt(d.accuracy,0)+'%'}</strong></div>`).join('')}<div><label>Combined · ${g.done}/10 checked</label><strong>${g.accuracy==null?'Pending':fmt(g.accuracy,0)+'%'}</strong></div><div><label>Required to pass</label><strong>Over 95%</strong></div></div>
 <div class="scroll"><table><thead><tr><th>Stock</th><th>Score / 100</th><th>28 Dec open</th>${g.dates.map(d=>`<th>${day(d)} close</th><th>After costs</th>`).join('')}</tr></thead><tbody>${g.rows.map(r=>`<tr><td><button data-stock="${esc(r.key)}">${esc(r.sym)}</button></td><td>${fmt(r.score)}</td><td>${money(r.open)}</td>${r.checks.map(c=>`<td>${money(c.close)}</td><td>${result(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <p class="lead">${g.passed?'10 of 10 correct. Ready for review only.':g.accuracy!=null?'The test did not pass. Further use stays on hold.':'On hold until all ten prices can be checked.'} Even 9 out of 10 would fall short. A perfect two days would still be too little evidence to claim consistent accuracy.</p>
 <p>These are two overlapping checks for each stock. The score describes how well the stock fits the ranking rules. The four-day simulation tracks a separate question, including stops and targets. The original five and scores stay fixed if the dashboard changes.</p>
 <button data-page="Paper test" class="btn">Four-day simulation ${I('arrow-right')}</button></div>`
}
async function resultsPage(){
 app.innerHTML=`<div class="reading" id="evaluation">${backlink()}<p>Loading model results…</p></div>`
 let g
 try{g=await api('comparison')}catch{}
 let box=$('#evaluation');if(!box)return;
 const banner=backlink()+`<div class="bighead"><div><span class="mono copper">Paper signals only</span><h1>Model <em>results.</em></h1></div><span class="statusLabel">On hold</span></div>`;
 if(!g?.ready){box.innerHTML=banner+'<p>Insufficient comparable history. No picks cleared.</p>';return}
 const entry=(name,r)=>`<tr><td>${name}</td><td>${r.hits} / ${r.n}</td><td>${fmt(r.accuracy)}%</td><td class="${tone(r.mean)}">${pc(r.mean)}</td></tr>`;
 const table=(a,b)=>`<div class="scroll"><table><thead><tr><th>Model</th><th>Correct</th><th>Hit rate</th><th>Mean two-day move</th></tr></thead><tbody>${entry('Original',a)}${entry('Challenger',b)}</tbody></table></div>`
 box.innerHTML=banner+`<p class="lead">No model is approved for real trades. The challenger runs alongside the original. It cannot replace the shortlist automatically.</p>
 ${statusBand()}
 <div class="benchmark"><h2>Historical comparison</h2><p>${day(g.first,true)} – ${day(g.last,true)} · ${g.tested} signal dates · ${g.excluded} excluded</p>
 ${table(g.original,g.challenger)}
 <p>Both models chose five stocks on the same dates. Each close had to beat the first opening price after 0.20% costs. These checks overlap. The two-day move uses the second close.</p></div>
 <div class="benchmark"><h2>Forward comparison</h2>
 <p>${g.pinned?'Both selections for '+day(g.date,true)+' are locked.':'Waiting for a complete daily scan before the next open.'} ${g.forwardCount?g.forwardCount+' completed dates.':'No completed dates yet.'}</p>
 ${g.forwardCount?table(g.forwardOriginal,g.forwardSecond):''}
 <p>Only the original five count towards the scheduled two-day test. More than 95% requires ten correct checks out of ten.</p></div>`;
 icons()
}
