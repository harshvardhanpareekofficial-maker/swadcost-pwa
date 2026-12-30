// The objective is fixed at 186 of 200 forward picks, evaluated per model version.
const reachCount=s=>s.hit+s.near;
const reachText=s=>s?.total?reachCount(s)+' / '+s.total+' ('+fmt(100*reachCount(s)/s.total,1)+'%)':'Awaiting completed lists';
function reachHeadline(){
 const g=M.growth?.goal;
 if(!g)return 'Target results pending · Waiting for the current edition.';
 const v=g.growth;
 return `Target or near · ${v.total?reachText(v)+' on the growth list':'Waiting for the first completed growth list'}. Goal 186 of 200 (93%).`
}
function targetProgress(label,s){
 const reached=reachCount(s);
 const passed=s.total===200&&reached>=186;
 const note=s.total<200?`${200-s.total} more picks needed for a full window`:passed?'Reached in this window':'Below goal';
 return `<div class="targetProgress">
    <div><h3>${label}</h3><b class="${passed?'pos':''}">${reachText(s)}</b></div>
    <div class="reachTrack" aria-label="${reached} reaches out of ${s.total} completed picks"><i style="width:${s.hit/2}%"></i><i style="width:${s.near/2}%"></i><span></span></div>
    <div><small>${s.hit} exact · ${s.near} near only · ${s.total} of 200 graded</small><small>${note}</small></div>
 </div>`
}
function replayLine(label,q){
 const hits=q.targets+q.near;
 return `<tr><th scope="row">${label}</th><td>${q.selected}</td><td>${q.targets}</td><td>${q.near}</td><td class="copper">${hits} / ${q.selected} · ${fmt(100*hits/q.selected,1)}%</td><td class="${tone(q.mean)}">${pc(q.mean)}</td></tr>`
}
function targetBoard(){
 const g=M.growth?.goal;
 if(!g)return '<p>Target progress unavailable in this edition.</p>';
 const studies=g.studies;
 return `<div class="benchmark targetBoard"><h2>Target or near <em>· 93% goal</em></h2>
 <p>A pick counts once if it reaches the target or comes close before the stop or fourth close. Near means at least 95% of the rise from the actual open and within 0.5% of the original target. A smaller profit earns no credit.</p>
 ${targetProgress('Revised hybrid · Forward test',g.revised)}
 ${targetProgress('Growth five · Forward test',g.growth)}
 <p>Each model needs 186 successes in its most recent 200 picks. All five slots count, including skips and missing quotes. The bars fill as completed lists arrive. The marker shows 93%.</p>
 <h3>Development replays</h3><p>Historical results are excluded from the forward test. Both hybrids were checked on the same 40 dates. Several variants used these dates. The growth replay covers one extra date.</p>
 <div class="scroll"><table><thead><tr><th>Model</th><th>Picks</th><th>Exact</th><th>Near only</th><th>Target or near</th><th>Avg. net</th></tr></thead>
 <tbody>${replayLine('Revised hybrid',studies.revised)}${replayLine('Original hybrid',studies.adaptive)}${replayLine('Growth five',studies.growth)}</tbody></table></div>
 <p>The revised hybrid had ${studies.revised.closed} completed exits. Its average net return was worse than the original hybrid. The growth list remains the published paper shortlist. The revised hybrid starts with the next new list after 28 December 2026.</p></div>`
}
function hybridExplanation(b,doc){
 const q=doc.studies?.[b?.version==='reach-v2'?'revised':'adaptive'];
 const original=b?.version!=='reach-v2';
 return `<div class="histTrial"><h2>${original?'Original hybrid · Archived model':'Revised hybrid · Paper trial'}</h2>
 <p>${original?'This list was locked before the target-based update. It remains separate from the revised model.':'Each trading day, regression estimates target reach. The ranking strategy learns from completed lists. Full targets and near misses earn one point each.'}</p>
 ${q?`<p>Development replay · ${q.targets} exact + ${q.near} near only = ${q.targets+q.near} of ${q.selected} (${fmt(100*(q.targets+q.near)/q.selected,1)}%). Separately, ${q.wins} profitable exits out of ${q.closed} closed plans. Average ${pc(q.mean)} after costs.</p>`:''}
 <button class="textbtn" data-page="Performance">Check the 93% goal ${I('arrow-right',14)}</button></div>`
}
