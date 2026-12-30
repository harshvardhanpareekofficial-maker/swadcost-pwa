// A dated company screen, independent of short-term trade forecasts.
const bizUI={years:3,box:true,candles:true,archive:0};
function checkBusiness(d){
 if(!Array.isArray(d.rows)||d.rows.length!==Math.min(d.trending,5)||new Set(d.rows.map(r=>r.sym)).size!==d.rows.length||
    d.rows.some(r=>r.cap<500||r.cap>5000||r.price!==r.bars.at(-1)[4]||d.date!==r.bars.at(-1)[0]||
      r.years.length!==3||r.technical.month<=0||r.technical.ma50>=r.price||Math.abs(r.price/r.ttm-r.pe)>.006||
      ['profit','sales','diluted'].some((k,i)=>Math.abs(100*(r.years[2][k]/r.years[1][k]-1)-[r.profitGrowth,r.salesGrowth,r.epsGrowth][i])>.006)))
   throw Error('Company growth checks failed.')
}
function businessStock(r){
 if(!r)return null;
 const key='N:'+r.sym;
 return {...stocks.find(x=>x.key===key),sym:r.sym,key,name:r.name,ex:'NSE',close:r.price,previousClose:r.bars.at(-2)[4],bars:r.bars,researchView:true}
}
function businessStocks(){return M.business?.rows.map(businessStock)||[]}
function companyData(){return M.business.rows.find(r=>r.sym===S.sym)||M.business.rows[0]}
const bizPercent=(x,places=1)=>x==null?'—':(x>0?'+':'')+fmt(x,places)+'%';
const ratio=x=>x==null?'—':fmt(x,2)+'×';
const rate=x=>x==null?'—':fmt(x,1)+'%';
const detailPair=(k,v)=>`<div><span>${k}</span><b>${v}</b></div>`;
const annualLabel=d=>'FY'+d.slice(2,4);
const bizName=r=>r.sym==='EMUDHRA'?'eMudhra':r.name;
const autoProgramme=['India’s auto PLI scheme covers qualifying advanced products and requires domestic value addition. No payment to this company has been verified.','https://www.pib.gov.in/PressReleasePage.aspx?PRID=2287124&lang=1&reg=48'];
const gridProgramme=['The national transmission plan could support tenders through 2032. Project awards and margins remain uncertain.','https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2089243&lang=2&reg=48'];
const annualFilings={
 CARRARO:'https://nsearchives.nseindia.com/corporate/CARRARO_26052026191729_IntimationofPressReleaseS.pdf#page=2',
 MENONBE:'https://nsearchives.nseindia.com/annual_reports/AR_29716_MENONBE_2025_2026_A_2031282_10072026171953.pdf',
 EMUDHRA:'https://emudhra.com/investors/fy2027/q2-fy2027-results-outcome.pdf#page=6',
 NDRAUTO:'https://ndrauto.com/wp-content/uploads/2026/08/1.-Presentation.pdf#page=23',
 SWARAJENG:'https://nsearchives.nseindia.com/corporate/SWARAJENG_13042026172657_SELResultsQ4F26.pdf#page=12'
};
const companyNotes={
 CARRARO:['First-half total income grew 16% while EBITDA grew 8%. Watch whether new axle and transmission orders translate into stronger margins.','https://nsearchives.nseindia.com/corporate/CARRARO_06112026165811_CILQ2FY26IntimationofPressReleaseS.pdf',autoProgramme],
 MENONBE:['Management reported a sharp profit increase in the September quarter. Its European business pipeline still needs to convert into sales.','https://nsearchives.nseindia.com/corporate/MENONBE_03112026153958_TRANCESCRIPT.pdf',autoProgramme],
 EMUDHRA:['Management reported a 24.5% EBITDA margin for the September quarter. Check how much digital trust and cybersecurity growth converts to free cash flow.','https://emudhra.com/investors/fy2027/q2-results-press-release.pdf',['India’s Controller of Certifying Authorities lists eMudhra as an eSign provider. Empanelment permits participation and does not secure a contract.','https://cca.gov.in/service-providers.html']],
 NDRAUTO:['Management reported a ₹1,190 crore consolidated order book at September end. Monitor launch timing and how much converts into cash.','https://nsearchives.nseindia.com/corporate/NDRAUTO_12112026155708_transcript_coversd.pdf',autoProgramme],
 SWARAJENG:['September-quarter profit before tax rose to ₹81.38 crore from ₹66.75 crore. Engine demand depends on the agricultural equipment cycle.','https://nsearchives.nseindia.com/corporate/SWARAJENG_13102026151238_SELNewspaperAdFinancialResults13102026.pdf',['The farm mechanisation scheme supports equipment adoption. Any effect on engine orders would be indirect.','https://www.pib.gov.in/PressReleasePage.aspx?PRID=2297647&lang=1&reg=48']],
 TPLPLASTEH:['Volumes grew 15% in the September quarter, while sales grew 39.9%. Check whether price and product mix are sustainable.','https://www.tplplastech.in/pdf/quarterly-result/2026-27/press-release-q2-2026.pdf',['Plastic packaging is subject to producer responsibility rules. Recycling requirements can also increase costs.','https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2354870&lang=2&reg=48']],
 TRANSRAILL:['Management reported ₹14,218 crore of outstanding orders at September end. Execution and collections determine the cash benefit.','https://nsearchives.nseindia.com/corporate/TRANSRAIL_11112026120533_EarningcallTranscriptUFRSept2026.pdf',gridProgramme],
 DYCL:['First-half sales rose 31% and operating profit grew 29%. Track input costs and margins as production scales.','https://www.dynamiccables.co.in/transcriptconcallQ2FY27.pdf',gridProgramme],
 KPL:['Management reported September sales of about ₹181 crore and profit of ₹29 crore. Watch receivables and cash conversion.','https://www.kwalitypharma.com/assets/Schedule%20of%20Analysts%20or%20Institutional%20Investors%20meet%20and%20Presentations%20made%20to%20them/Transcript%20of%20Earning%20Conference%20Call%20held%20on%2013-11-2026.pdf',['The pharmaceutical PLI scheme is product specific. No direct payment to this company has been verified.','https://www.pib.gov.in/PressReleasePage.aspx?PRID=2246068&lang=1&reg=3']]
};
function businessRoster(d){
 return `<section class="bizCard bizRoster"><div class="bizTitle"><h2>Growth shortlist</h2><span>${d.rows.length} of ${d.trending} eligible</span></div>
 <div class="bizCols"><span>Stock · NSE</span><span>Revenue YoY</span><span>Profit YoY</span></div>
 ${d.rows.map((r,i)=>`<button class="bizPick" data-action="company" data-val="${esc(r.sym)}" aria-pressed="${r.sym===S.sym}"><span><i>0${i+1}</i><b>${esc(r.sym)}<small>${money(r.price)}</small><small class="bizReturn">20D ${bizPercent(r.technical.month)}</small></b></span><span class="pos">${bizPercent(r.salesGrowth)}</span><span class="pos">${bizPercent(r.profitGrowth)}</span></button>`).join('')}
 <div class="bizFoot">20D shows share-price change. YoY compares the last two financial years.</div></section>`
}
function updateBusinessQuote(){
 const el=$('#bizLive');if(!el||!M?.business)return;
 const q=latestQuote(S);
 el.textContent=q&&q.day>M.business.date?'Latest trade '+money(q.price)+' · '+india(q.time).slice(11,16)+' IST':''
}
function businessGraph(r){
 const t=r.technical,box=t.box;
 return `<section class="bizCard bizChart"><div class="bizTitle"><h2>${esc(bizName(r))} ${icon('star','star','Toggle watchlist',watch.has(S.key)?'saved':'')}</h2><span>${esc(r.sym)} · NSE</span></div>
 <div class="bizQuote"><b>${money(r.price)}</b><span class="${tone(t.move)}">${bizPercent(t.move,2)} on the day</span><small>${day(M.business.date,true)} close</small></div>
 <div id="bizLive"></div><div class="bizTools"><span>${r.bars.length} sessions</span><button data-action="candles" aria-pressed="${bizUI.candles}">Candles</button><button data-action="boxPlot" ${box?'':'disabled'} aria-pressed="${!!box&&bizUI.box}">Darvas box</button></div>
 <div id="bizPlot"></div><div class="bizKey"><span>20D trend</span><span>${box?esc(box.state):'No confirmed box'}</span><span>Volume</span></div>
 <div class="bizTechnicals">${detailPair('20D change',bizPercent(t.month))+detailPair('RSI · 14',fmt(t.rsi,1))+detailPair('Volume¹',ratio(t.volume))+detailPair('50D average',money(t.ma50))}</div></section>`
}
let bizObserver;
function drawBizPlot(r){
 const node=$('#bizPlot');if(!node)return;
 const bars=r.bars,t=r.technical,n=bars.length,W=node.clientWidth,H=node.clientHeight;
 if(W<100||H<100)return;
 const right=W-57,bottom=H-23,area=bottom*.76;
 const highest=Math.max(...bars.map(b=>b[2]),...t.trend),lowest=Math.min(...bars.map(b=>b[3]),...t.trend);
 const x=i=>6+i*(right-12)/(n-1),y=p=>10+(highest-p)*(area-15)/(highest-lowest||1);
 const w=Math.max(1,Math.min(8,.66*(right-10)/n)),volume=Math.max(...bars.map(b=>b[5]));
 const dashed=(a,b,c,d,color,dash='3 5')=>`<path d="M ${a} ${b} L ${c} ${d}" stroke="${color}" stroke-dasharray="${dash}" fill="none"/>`;
 const label=(a,b,v,col='#acaeae',edge='start')=>`<text x="${a}" y="${b}" font-size="10" font-family="Plex,monospace" fill="${col}" text-anchor="${edge}">${v}</text>`;
 const grid=Array.from({length:5},(_,i)=>{const p=highest-i*(highest-lowest)/4;return dashed(0,y(p),right,y(p),'#363738')+(Math.abs(y(p)-y(r.price))>16?label(W-2,y(p)+3,fmt(p,p<100?1:0),'#a4a7a8','end'):'')}).join('');
 const path=bars.map((b,i)=>(i?'L':'M')+x(i)+' '+y(b[4])).join(' '),color=r.price>=bars[0][4]?green:red;
 const candles=bars.map((b,i)=>{let c=b[4]>=b[1]?green:red;
 return `<rect x="${x(i)-w/2}" y="${bottom-b[5]/volume*area*.24}" width="${w}" height="${b[5]/volume*area*.24}" fill="${c}" opacity=".48"/>`+(bizUI.candles?`<path d="M${x(i)} ${y(b[2])}V${y(b[3])}" stroke="${c}" stroke-width=".9"/><rect x="${x(i)-w/2}" y="${Math.min(y(b[1]),y(b[4]))}" width="${w}" height="${Math.max(1,Math.abs(y(b[1])-y(b[4])))}" fill="${c}"/>`:'')}).join('');
 const box=t.box,bx=box&&x(bars.findIndex(b=>b[0]===box.start));
 const overlay=bizUI.box&&box?`<rect x="${bx}" y="${y(box.high)}" width="${right-bx}" height="${y(box.low)-y(box.high)}" stroke="#9d9bf6" fill="#8888e8" fill-opacity=".12" stroke-dasharray="5 2"/>`:'';
 const lastY=y(r.price),points=[0,Math.floor(n*.33),Math.floor(n*.66),n-1];
 node.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(r.sym)} closing prices, volume and fitted trend"><defs><linearGradient id="growWash" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".19"/><stop offset="1" stop-color="${color}" stop-opacity=".005"/></linearGradient></defs>
 ${grid}<path d="${path} L${x(n-1)} ${area} L6 ${area} Z" fill="url(#growWash)"/>${overlay}${candles}
 ${bizUI.candles?'':`<path d="${path}" stroke="${color}" fill="none" stroke-width="2"/>`}
 ${dashed(x(n-20),y(t.trend[0]),x(n-1),y(t.trend[1]),'#ffae68','5 3')}
 ${dashed(0,lastY,right,lastY,color,'1 4')}<rect x="${right}" y="${lastY-9}" width="57" height="18" rx="4" fill="${color}"/>${label(W-28,lastY+3,fmt(r.price,r.price>=10000?0:2),'#090e0c','middle')}
 ${points.map((p,i)=>label(x(p),H-4,day(bars[p][0]),'#a4a7a8',i===0?'start':i===3?'end':'middle')).join('')}
 ${bars.map((b,i)=>`<rect x="${x(i)-right/n/2}" y="0" width="${right/n}" height="${bottom}" fill="transparent"><title>${day(b[0],true)} · Open ${money(b[1])} · High ${money(b[2])} · Low ${money(b[3])} · Close ${money(b[4])} · Vol ${count(b[5])}</title></rect>`).join('')}</svg>`
}
function businessQuality(r){
 const y=r.years.at(-1),peak=Math.max(...r.years.map(x=>x.profit))
 return `<section class="bizCard bizQuality"><div class="bizTitle"><h2>Reported profit</h2><span>${annualLabel(y.date)} YoY</span></div>
 <strong class="pos">${bizPercent(r.profitGrowth)}</strong><div class="profitBars">${r.years.map(v=>`<div><span>${annualLabel(v.date)}</span><i><u style="width:${100*v.profit/peak}%"></u></i><b>${fmt(v.profit,1)}</b></div>`).join('')}</div><small>Net profit · ₹ crore</small>
 <div class="bizFacts">${detailPair('Market cap','₹'+count(r.cap)+' cr')+detailPair('Stock P/E',ratio(r.pe))+detailPair('Industry median P/E',ratio(r.industryPE))+detailPair('Return on equity',rate(r.roe))+detailPair('Debt / equity',ratio(r.de))}</div>
 <p>${r.industryPE?count(r.peers)+' profitable NSE peers · '+esc(r.industry):'Too few verified peers for a comparison.'}</p></section>`
}
function businessHurdles(r){
 const n=bizUI.years;
 const need=(m,x)=>rate(100*(Math.pow(m/x,1/n)-1));
 return `<div class="bizTitle"><h2>What would it take?</h2><div class="bizTools">${[2,3,5].map(y=>`<button data-action="horizon" data-val="${y}" aria-pressed="${n===y}">${y}Y</button>`).join('')}</div></div>
 <p>Required annual growth in earnings per share over ${n} years. Each scenario assumes a different future P/E.</p>
 <div class="hurdle"><span>Share price</span><span>Same P/E</span><span>P/E falls 25%</span></div>
 ${[2,3].map(m=>`<div class="hurdle"><b>${m}× <small>${money(m*r.price)}</small></b><strong>${need(m,1)}</strong><strong>${need(m,.75)}</strong></div>`).join('')}
 <p>Actual diluted EPS grew <b>${rate(r.eps2)} a year</b> over the last two financial years. Future earnings and valuation can fall. Dividends, taxes and trading costs are excluded.</p>`
}
function businessRead(r){
 const t=r.technical,box=t.box,c=r.years.at(-1),n=companyNotes[r.sym],policy=n?.[2]||(r.industry==='Auto Parts'?autoProgramme:null);
 const risk=[r.industryPE&&r.pe>r.industryPE*1.1?'P/E is '+rate(100*(r.pe/r.industryPE-1))+' above the peer median.':'',
 c.fcf!=null&&c.fcf<0?'Free cash flow was negative in '+annualLabel(c.date)+'.':'',
 t.box?.state==='Below box'?'The close broke below the box floor.':'',
 r.marginChange<-.3?'Net margin fell '+fmt(-r.marginChange,1)+' percentage points.':'',
 r.owners.fiiChange<-.5?'Foreign institutional ownership fell '+fmt(-r.owners.fiiChange,2)+' percentage points.':'',
 t.rsi>=70?'RSI is above 70, so a pullback is possible.':'',
 r.conversion<.85?'Operating cash flow trailed profit across the last two years.':''].filter(Boolean);
 return `<div class="bizBelow">
 <section class="bizCard caseNote"><div class="bizTitle"><h2>Growth drivers & risks</h2><span>${day(r.quarter,true)}</span></div>
 <p>Revenue grew <b>${bizPercent(r.qSales)}</b> and ${r.quarterSource==='provider'?'reported earnings':'net profit'} grew <b>${bizPercent(r.qProfit)}</b> against the same quarter a year earlier.</p>
 ${n?`<p>${esc(n[0])} ${href(n[1],'Sep 2026 disclosure')}</p>`:''}
 <p class="bizRisk"><b>Risk</b> · ${esc(risk.slice(0,3).join(' ')||'Slower earnings, higher debt or a break below the 50-day average.')}</p>
 <p><b>Government policy</b> · ${policy?esc(policy[0])+' '+href(policy[1],'Official source'):'No company-specific government incentive has been verified.'}</p></section>
 <section class="bizCard bizHurdles">${businessHurdles(r)}</section></div>
 <div class="bizBelow fundamentals"><section class="bizCard"><div class="bizTitle"><h2>Annual results</h2><span>₹ crore, except EPS</span></div>
 <div class="bizYear"><small>Year ending</small>${r.years.map(y=>'<small>'+day(y.date,true)+'</small>').join('')}</div>
 ${[['Revenue','sales'],['Net profit','profit'],['Diluted EPS','diluted'],['Operating cash','cfo'],['Free cash flow','fcf']].map(([label,key])=>`<div class="bizYear"><span>${label}</span>${r.years.map(y=>`<b class="${y[key]<0?'neg':''}">${fmt(y[key],key==='diluted'?2:1)}</b>`).join('')}</div>`).join('')}
 <div class="bizMini">${detailPair('Book value',money(r.book))+detailPair('Price / book',ratio(r.pb))+detailPair('ROCE',rate(r.roce))+detailPair('Net margin',rate(r.margin))+detailPair('Debtor days',fmt(r.debtor,0))+detailPair('Cash cycle · days',fmt(r.cycle,0))}</div>
 <p>${r.sym==='EMUDHRA'&&r.years[2].date==='2026-03-31'?'FY26 net profit attributable to owners was ₹107.79 crore. Group profit including minority interests was ₹110.04 crore. ':''}${r.years[2].date==='2026-03-31'&&annualFilings[r.sym]?href(annualFilings[r.sym],'FY26 company filing')+' · ':''}${href('https://finance.yahoo.com/quote/'+encodeURIComponent(r.sym)+'.NS/financials/','Financial statements')} · Checked ${day(r.checked,true)} · ${href('https://www.screener.in/company/'+encodeURIComponent(r.sym)+'/consolidated/','Screener')}</p>
 </section><section class="bizCard"><div class="bizTitle"><h2>Trading signals</h2><span>NSE closes</span></div>
 <div class="bizMini">${detailPair('20D support',money(t.support))+detailPair('20D resistance',money(t.resistance))+detailPair('Trend per day',bizPercent(t.slope,2))}</div>
 <p>${box?'Darvas box <b>'+money(box.low)+' – '+money(box.high)+'</b> confirmed '+day(box.confirmed)+'. '+esc(box.state)+'.':'No confirmed Darvas box in the recent window.'} ${t.candles.length?esc(t.candles.join(' · '))+'.':'No qualifying candlestick or cup-and-handle pattern.'}</p>
 <p>¹ Volume compares the last session with the median of the previous 20. Support and resistance use those 20 sessions. The dashed trend fits the last 20 closes.</p>
 <div class="bizTitle"><h2>Ownership</h2><span>${r.owners.period?day(r.owners.period+'-01',true).replace(/^1 /,''):'Unavailable'}</span></div>
 <div class="bizMini">${detailPair('Promoters',rate(r.owners.promoter))+detailPair('FII',rate(r.owners.fii))+detailPair('DII',rate(r.owners.dii))}</div>
 <p>${r.owners.period?'Quarterly change in percentage points · Promoters '+fmt(r.owners.promoterChange,2)+' · FII '+fmt(r.owners.fiiChange,2):'No current shareholding disclosure available.'}</p></section></div>`
}
function trackRows(index){
 const d=M.business,rec=d.history[index]||d.history[0];
 if(!rec)return '';
 return `<div class="bizTitle"><h2>Since the shortlist</h2><select id="bizArchive" aria-label="Growth shortlist date">${d.history.map((x,i)=>`<option value="${i}" ${rec===x?'selected':''}>${day(x.date,true)}</option>`).join('')}</select></div>
 <p>Observed price change through ${day(d.date,true)}. Each list keeps its original closing prices. Returns exclude dividends and costs. Corporate actions can affect comparisons.</p>
 <div class="bizYear"><span>Stock</span><span>First close</span><span>Last close</span><span>Change</span></div>
 ${rec.rows.map(q=>`<div class="bizYear"><b>${esc(q.sym)}</b><b>${money(q.base)}</b><b>${money(q.latest)}</b><b class="${tone(q.change)}">${rec.date===d.date?'Pending':bizPercent(q.change,2)}</b></div>`).join('')}`
}
function businessPage(){
 const d=M.business;
 if(observer)observer.disconnect();
 if(bizObserver)bizObserver.disconnect();
 if(!d?.rows.length){
   app.innerHTML=`<div class="dayHero"><h1>Growth watch</h1></div><p>${d?'No company cleared both the growth and trend tests on '+day(d.date,true)+'.':'No verified growth list available.'}</p><button class="primary" data-page="Forecasts">Open short-term forecasts</button>`;return
 }
 const r=companyData(),groups={};
 for(const c of d.rows)groups[c.industry]=(groups[c.industry]||0)+1;
 const cluster=Object.entries(groups).find(([k,n])=>n>=3);
 app.innerHTML=`<div class="dayHome bizHome">
 <div class="bizTop"><span><i class="dot green"></i> NSE · ${day(d.date,true)} close</span>${pulseLink()} ${icon('check','refresh-cw','Check for updates')}</div>
 <div class="dayHero"><div><div class="fcKicker">₹500–5,000 crore <i></i> Market cap</div><h1>Growth <em>watch</em></h1></div>${relief()}<button class="bizLink" data-page="Forecasts">Short-term forecasts ${I('arrow-up-right',16)}</button></div>
 <div class="bizBand"><span><b>${count(d.band)}</b> in range</span><span><b>${count(d.profiles)}</b> profiled</span><span><b>${d.qualified}</b> passed financials</span><span><b>${d.trending}</b> also rising</span><a href="#growth-method" id="readFilters">How we screen ${I('arrow-down',14)}</a></div>
 <div class="bizGrid">${businessRoster(d)}${businessGraph(r)}${businessQuality(r)}</div>
 <div class="bizCaption">${cluster?'<span>Concentration · '+cluster[1]+' of '+d.rows.length+' in '+esc(cluster[0])+'.</span>':''}<span>Research watchlist · No guarantee of future returns</span></div>
 ${businessRead(r)}
 <section class="bizCard bizRecord">${trackRows(bizUI.archive)}</section>
 <section class="bizCard bizMethod" id="growth-method"><div class="bizTitle"><h2>How we screen</h2>${href('https://www.nseindia.com/all-reports','NSE files')}</div>
 <p>Of ${count(d.band)} listings in the ₹500–5,000 crore range, ${d.profiles} had current company profiles and ${d.statements} had at least three annual statements and quarterly data. Coverage expands as new statements arrive. Financial firms and incomplete records are excluded. Each NSE close creates a dated screen.</p>
 <p>Revenue and profit use the financial provider’s standardised statements. Revenue may differ from sales alone, and net profit is attributable to shareholders. The industry multiple uses each peer’s latest available trailing EPS and the dated NSE close.</p>
 <p>We require profitable years, sales and profit growth of at least 10% last year, diluted EPS growth of 8%, and two-year annualised growth of 10% in sales and profit and 12% in EPS. Latest quarterly sales and earnings must grow at least 8% year on year. We also check ROE of 12% or higher, P/E up to 48, debt/equity up to 1, current ratio of at least 1, positive operating cash flow and two-year cash conversion of at least 60%.</p>
 <p>Companies need regular NSE trading, ₹75 lakh median daily turnover, a positive 20-session return and a close above the 50-day average. We rank the survivors by business growth, cash flow, leverage, valuation, ownership and price signals. Industry P/E is the median for at least four other profitable NSE peers with positive trailing earnings. Sector programmes and selected company disclosures provide context. We assume no unverified subsidy income.</p></section>
 </div>`;
 icons();bizObserver=new ResizeObserver(()=>drawBizPlot(r));bizObserver.observe($('#bizPlot'));drawBizPlot(r);updateBusinessQuote();
 $('#readFilters').onclick=e=>{e.preventDefault();$('#growth-method').scrollIntoView({block:'center'})};
 $('.bizRecord').onchange=e=>{bizUI.archive=Number(e.target.value);$('.bizRecord').innerHTML=trackRows(bizUI.archive)}
}
function selectCompany(sym){
 const r=M.business?.rows.find(q=>q.sym===sym);
 if(!r||page!=='Dashboard')return;
 ++detailToken;S=businessStock(r);history.replaceState({...history.state},'','#/Dashboard/'+encodeURIComponent(S.key));
 businessPage();watchPrices();
 if(matchMedia('(max-width:760px)').matches)$('.bizChart').scrollIntoView({block:'start',behavior:motion==='off'?'instant':'smooth'})
}
function businessControl(a,v){
 if(page!=='Dashboard')return;
 const r=companyData();
 if(a==='horizon'&&[2,3,5].includes(+v)){bizUI.years=+v;$('.bizHurdles').innerHTML=businessHurdles(r);return}
 if(a==='candles')bizUI.candles=!bizUI.candles;
 if(a==='boxPlot')bizUI.box=!bizUI.box;
 $('.bizTools [data-action=candles]').setAttribute('aria-pressed',bizUI.candles);
 $('.bizTools [data-action=boxPlot]').setAttribute('aria-pressed',!!r.technical.box&&bizUI.box);
 drawBizPlot(r)
}
