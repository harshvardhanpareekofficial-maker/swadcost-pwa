let lastSession, sessionFocus='', sessionRequest=0;
const quoteTime=stamp=>stamp?day(stamp.slice(0,10))+' · '+stamp.slice(11,16):'Waiting';
function sessionPage(){
 app.innerHTML=`<div class="reading tape">${backlink()}<div id="tickerStudy"><p>Reading the latest observations…</p></div></div>`;
 updateSession()
}
async function updateSession(){
 if(!$('#tickerStudy')&&!$('#pulseStatus'))return;
 const id=++sessionRequest;
 try{
  const s=await api('session');if(id!==sessionRequest)return;
  lastSession=s;
  const p=$('#pulseStatus');
  if(p)p.innerHTML=`<i class="lamp ${s.open&&s.recent?'lit':''}"></i> ${s.open?'Market open':esc(s.phase)} · ${s.open?s.recent+' recent':esc(s.reason||'Hourly review')} &nbsp; ↗`;
  if($('#tickerStudy'))drawSession(s)
 }catch{
  if($('#pulseStatus'))$('#pulseStatus').textContent='Session offline';
  if($('#tickerStudy'))$('#tickerStudy').innerHTML='<p>Session feed unavailable. Retrying automatically.</p>'
 }
}
function drawSession(s){
 const box=$('#tickerStudy');
 if(!box)return;
 const rows=s.rows, chosen=rows.find(q=>q.key===sessionFocus)||rows.find(q=>q.priority&&q.bars)||rows[0];
 const stamp=chosen.end, pts=chosen.bars||[], high=chosen.high,low=chosen.low;
 const x=i=>12+(pts.length>1?896*i/(pts.length-1):0),y=p=>24+168*(high-p)/(high-low||1);
 const curve=pts.map((pt,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(pt[1]).toFixed(1)).join(' ');
 const color=chosen.move<0?'#ff7c77':'#58dbab',peak=Math.max(1,...pts.map(p=>p[2]));
 const plot=pts.length?`<svg class="pulsechart" viewBox="0 0 920 260" role="img" aria-label="Five-minute closing prices and reported volume for ${esc(chosen.sym)}">
 <defs><linearGradient id="tintday" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${color}" stop-opacity=".26"/><stop offset="1" stop-color="${color}" stop-opacity=".01"/></linearGradient></defs>
 ${[24,80,136,192].map(h=>`<path d="M12 ${h}H908" stroke="#474240" stroke-dasharray="4 6"/>`).join('')}
 <path fill="url(#tintday)" d="${curve}L${x(pts.length-1)} 202H12Z"/>
 ${chosen.vwap?`<path stroke="#ff985c" stroke-width="1.6" stroke-dasharray="8 6" d="M12 ${y(chosen.vwap)}H908"/>`:''}
 <path d="${curve}" stroke="${color}" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
 ${pts.map(([t,c,v],i)=>`<rect x="${x(i)-3}" y="${254-44*v/peak}" width="6" height="${44*v/peak}" fill="${i===0||c>=pts[i-1][1]?'#28765f':'#884940'}"><title>${esc(t)} · ${money(c)} · ${count(v)} shares</title></rect>`).join('')}
 <circle cx="${x(pts.length-1)}" cy="${y(pts.at(-1)[1])}" r="5" fill="${color}"/></svg>
 <div class="pulseLegend"><span>${pts[0][0]} IST</span><span>${chosen.vwap?'Orange line · estimated VWAP':''}</span><span>${stamp.slice(11,16)} IST</span></div>`:'<p>Waiting for valid five-minute quotes. No current price has been assumed.</p>';
 box.innerHTML=`<div class="bighead"><div><span class="mono copper">India &nbsp; / &nbsp; ${quoteTime(s.clock)} IST</span>
 <h1>Market <em>session.</em></h1></div><span class="statusLabel"><i class="lamp ${s.open&&s.recent?'lit':''}"></i>${esc(s.phase)} ${s.reason?' · '+esc(s.reason):''}</span></div>
 <p class="studyIntro">${s.open?'Strata checks five-minute bars for the Nifty 50, the shortlist, active paper tests and three rotating candidates. Quotes may be delayed.':'Strata reviews the market every hour while trading is closed. The chart shows the latest available session. Regular hours are 09:15–15:30 IST.'}</p>
 <div class="pulseStat"><div><span>Last quote check</span><b>${s.busy?'Checking…':quoteTime(s.checked)}</b></div><div><span>Last batch returned</span><b>${s.received} / ${s.requested}</b></div>
 <div><span>Last daily review</span><b>${quoteTime(s.review)}</b></div><div><span>Daily screen · ${day(s.close)}</span><b>${s.ranked} of ${count(s.unique)} stocks</b></div></div>
 <div class="pulseMain"><div><div class="pulseName"><b>${esc(chosen.sym)}</b><strong>${chosen.key==='NIFTY'?fmt(chosen.price):money(chosen.price)}</strong><i class="${tone(chosen.move)}">${pc(chosen.move)} from open</i></div>
 <span class="mono">${quoteTime(stamp)} IST · ${esc(chosen.status)} ${chosen.gap?' · '+chosen.gap+' missing bars':''} ${chosen.failed?' · Last check failed':''}</span>
 ${plot}</div>
 <div>${row('Session open',fmt(chosen.opening))}${row('High',fmt(high))}${row('Low',fmt(low))}${row('Estimated VWAP',fmt(chosen.vwap))}${row('Volume',chosen.volume?compact(chosen.volume):'—')}${row('Vs Nifty 50',chosen.spread==null?'—':(chosen.spread>0?'+':'')+fmt(chosen.spread)+' pts')}
 ${chosen.key!=='NIFTY'?`<button data-stock="${esc(chosen.key)}" class="textbtn">Open daily research ↗</button>`:''}</div></div>
 <h2>Session readings</h2><p>Choose a name to inspect its chart. The comparison uses moves from the open at the same time. The two-day test only uses final exchange files.</p>
 <div class="scroll"><table><thead><tr><th>Instrument</th><th>Last bar</th><th>Price</th><th>From open</th><th>Vs Nifty</th><th>Reading</th></tr></thead>
 <tbody>${rows.map(r=>`<tr class="${r.key===chosen.key?'highlight':''}"><td><button class="focusQuote" data-focus-quote="${esc(r.key)}">${esc(r.sym)}</button></td><td>${quoteTime(r.end)}</td><td>${fmt(r.price)}</td><td class="${tone(r.move)}">${pc(r.move)}</td><td>${r.spread==null?'—':fmt(r.spread)+' pts'}</td><td>${esc(r.status)}${r.failed?' · Check failed':''}</td></tr>`).join('')}</tbody></table></div>
 <p>Five-minute observations from Yahoo Finance via yfinance for personal research. The volume-weighted average price (VWAP) uses each bar’s high, low and close. The last bar can differ from the exchange’s official close. Partial sessions or missing bars affect these readings.</p>`
}
document.addEventListener('click',event=>{
 const selected=event.target.closest('[data-focus-quote]');
 if(!selected||!lastSession)return;
 sessionFocus=selected.dataset.focusQuote;drawSession(lastSession);
 $('.pulseMain')?.scrollIntoView({block:'center',behavior:'smooth'})
})
setInterval(()=>{if(!document.hidden)updateSession()},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateSession()})
