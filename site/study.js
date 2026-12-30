// Study metrics are read-only. Neither the live rank nor a saved forecast is changed.
const studyName=k=>({technical:'Price trends',entropy:'Pattern stability',fundamental:'Financial statements',quality:'Quality & momentum'})[k];
function studyRanks(stock){
 const study=M.studyReport;
 const q=study?.date===M.business?.date&&study?.rows.find(r=>r.sym===stock.sym);
 if(!q)return '';
 const rows=['technical','entropy','fundamental'].filter(k=>q[k+'21']!=null||q[k+'63']!=null);
 const rank=v=>v==null?'—':fmt(v,0);
 return '<section class="bizCard researchRanks"><div class="bizTitle"><h2>Experimental rankings</h2>'+
   '<button class="textbtn" data-page="Performance">View tests '+I('arrow-up-right',14)+'</button></div>'+
   '<p>'+esc(stock.sym)+' · '+day(study.date,true)+' · Higher ranks indicate a stronger model signal among '+count(study.count)+' companies. Each percentile shows relative standing. It does not estimate the chance of a gain.</p>'+
   '<div class="rankList"><div><span>Model</span><span>21 sessions</span><span>63 sessions</span></div>'+
   rows.map(k=>'<div><b>'+studyName(k)+'</b><span>'+rank(q[k+'21'])+'</span><span>'+rank(q[k+'63'])+'</span></div>').join('')+
   (q.quality==null?'':'<p>Quality and momentum percentile <strong>'+rank(q.quality)+'</strong> · '+count(study.quality)+' companies with sufficient financial data.</p>')+
   '</div></section>'
}
function studySummary(){
 const study=M.studyReport;
 if(!study)return '';
 const lines=study.trials.map(t=>{
   const cols=[studyName(t.kind),t.horizon,t.n+' / '+(t.n+t.missing),pc(t.total),pc(t.baseline),t.wins+' / '+t.n];
   return '<div class="studyLine">'+cols.map((v,i)=>'<span class="'+([3,4].includes(i)?tone(i===3?t.total:t.baseline):'')+'">'+v+'</span>').join('')+'</div>'
 }).join('');
 const meta=study.trials[0];
 const details=study.trials.map(t=>'<li>'+studyName(t.kind)+' · '+t.horizon+' sessions · '+fmt(100*t.weight,0)+'% ensemble '+(t.tuned?'':'(default)')+
   ' · Mean '+pc(t.mean)+' · Volatility '+fmt(t.volatility)+'% · Sharpe '+fmt(t.sharpe)+' · In the weakest comparison period the model returned '+pc(t.worst)+' vs '+pc(t.stress)+'.</li>').join('');
 const settled=study.forward.filter(x=>x.graded);
 const live=settled.length?settled.map(t=>'<li>'+studyName(t.kind)+' · '+t.horizon+' sessions · '+t.positive+' of '+t.graded+' positive after costs · Mean '+pc(t.mean)+' · '+t.missing+' missing</li>').join(''):'<li>No post-publication holding period has finished yet.</li>';
 return '<section class="modelStudy"><div class="fcKicker">Independent tests <i></i> NSE</div><h2>What held up in India?</h2>'+
   '<p>Historical simulation · '+day(meta.start,true)+' to '+day(meta.end,true)+'. The model picked ten equally weighted stocks from 100 liquid NSE shares at each rebalance. The comparison holds the eligible shares with available returns.</p>'+
   '<div class="studyTable"><div class="studyLine"><span>Model</span><span>Sessions</span><span>Graded</span><span>Net total</span><span>Comparison</span><span>Periods ahead</span></div>'+lines+'</div>'+
   '<p>Both sides start at the next open and deduct 0.20% per holding period. Totals compound the same graded periods in each row. A missing price for a pick excludes that period from both totals. Rows with different coverage cannot be compared directly.</p>'+
   '<details><summary>Method and risk</summary><ul>'+details+'</ul><p>Each model used only settled outcomes available at the time. We tested 21 blends on earlier dates and held the weights fixed for this evaluation. When every blend had incomplete data, we used equal weights. Sharpe uses a zero risk-free rate and is per period.</p>'+
   '<p>These trials follow '+href('https://www.mdpi.com/1099-4300/27/6/550','Cohen, Aiche &amp; Eichel (2025)')+'. Price models learn from momentum, turnover and volatility. Stability models compare 30-session patterns using fuzzy entropy. These tests use Indian exchange prices and exclude unresolved discontinuities. They do not include dividends.</p></details>'+
   '<details><summary>Forward test · '+day(study.date,true)+'</summary><p>New rankings cover '+count(study.count)+' NSE companies worth ₹500–5,000 crore. The independent quality comparison covers '+count(study.quality)+' companies. Each day creates a separate paper basket, so holding periods can overlap. Financial statement models need dated statements and completed returns before training.</p><ul>'+live+'</ul></details>'+
   '<p>Experimental results do not affect the Daily Five or the growth shortlist.</p></section>'
}
