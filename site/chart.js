const green='#49dfac', red='#ff7179';
function pathOf(p){
 if(p.length<2)return 'M0,0';
 let s='M'+p[0].join(',');
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],half=(b[0]-a[0])*.32;
  s+=' C'+(a[0]+half)+' '+a[1]+','+(b[0]-half)+' '+b[1]+','+b[0]+' '+b[1]
 }
 return s
}
let gradID=0;
function spark(arr,col=green,w=108,h=42){
 let lo=Math.min(...arr),hi=Math.max(...arr),id='s'+(++gradID);
 let path=pathOf(arr.map((v,i)=>[i*w/(arr.length-1),h-5-((v-lo)/(hi-lo||1))*(h-10)]));
 return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+col+'" stop-opacity=".28"/><stop offset="1" stop-color="'+col+'" stop-opacity="0"/></linearGradient></defs><path d="'+path+' L'+w+' '+h+'H0Z" fill="url(#'+id+')"/><path stroke="'+col+'" d="'+path+'" fill="none" stroke-width="1.65" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>'
}
function ring(score,rank,total){
 const n=Math.round(score||0), end=270*n/100, arc=2*Math.PI*68*.75;
 const ticks=Array.from({length:61},(_,i)=>`<path d="M90 5v${i%5===0?9:4}" transform="rotate(${i*4.5-135} 90 90)" stroke="${i<=.6*n?'#ffab75':'#655d53'}" opacity="${i%5===0?1:.63}" stroke-width="${i%5===0?1.65:1.1}"/>`).join('');
 return `<div class="ring"><svg viewBox="0 0 180 180" aria-hidden="true"><defs><linearGradient id="ringg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffb27b"/><stop offset=".5" stop-color="#ff763b"/><stop offset="1" stop-color="#ff995c"/></linearGradient></defs>
 ${ticks}<g transform="rotate(135 90 90)" fill="none"><circle cx="90" cy="90" r="68" stroke="#3b3631" stroke-width="6" stroke-dasharray="${arc} 500"/><circle cx="90" cy="90" r="57" stroke="#4d3829" stroke-width=".8" stroke-dasharray="268.6 500"/><circle cx="90" cy="90" r="68" stroke="url(#ringg)" class="arc" stroke-width="6" stroke-dasharray="${arc*n/100} 500"/></g><g transform="rotate(${end-135} 90 90)"><circle cx="90" cy="22" r="10" fill="#ff9e65" class="pulse"/><circle cx="90" cy="22" r="4" fill="#fff3df"/></g><g class="orb"><circle cx="90" cy="2.5" r="1.7" fill="#ffa46b"/></g></svg>
 <div><b>${score==null?'—':n}</b><small>OUT OF 100</small></div><span>${rank?'RANK '+rank+' / '+total:'UNRANKED'}</span></div>`
}
const spans={'1W':5,'1M':21,'2M':43,'3M':64,'6M':130};
let observer,chartState={period:'2M',type:'line',trend:true,window:20,box:false,avg:false,levels:false,bench:false};
function attachGraph(r){
 if(observer)observer.disconnect();
 const el=document.querySelector('#plot');if(!el)return;
 if(!r.bars?.length){el.innerHTML='<p class="chartempty">Price history is unavailable for this session.</p>';return}
 observer=new ResizeObserver(()=>graph(el,r));observer.observe(el);
}
function graph(el,r){
 const W=Math.floor(el.clientWidth),H=Math.floor(el.clientHeight);if(W<170||H<110)return;
 let st=chartState,history=priceBars(r),bars=history.slice(-spans[st.period]),n=bars.length,cs=bars.map(b=>b[4]),last=cs[n-1],start=cs[0],positive=last>=start,col=positive?green:red,line=st.type==='line';
 const f=extraCloses(r).length||page==='Forecasts'&&dailyList()?null:datedForecast(r), live=!!latestQuote(r), pred=f&&(!live||latestQuote(r).day===currentBatch()?.dates[0])?f:null;
 const horizon=pred?Math.min(122,Math.floor((W-70)*.275)):0;
 const tagWidth=Math.max(60,13+money(last).length*6.9),width=W-tagWidth-4,left=8,edge=width-10-horizon,top=13,bottom=Math.floor(H*.745),vbottom=H-24;
 const x=i=>n<2?(edge+left)/2:left+i*(edge-left)/(n-1)
 let extras=st.levels&&r.plan?[r.plan.target,r.plan.stop]:[];
 if(st.box)extras.push(...r.box);
 const benchmark=new Map(st.bench?M.indices.find(k=>k.name==='Nifty 50')?.bars||[]:[]);
 const first=bars.findIndex(b=>benchmark.has(b[0]));
 const base=first<0?null:benchmark.get(bars[first][0]);
 const adjusted=bars.map(b=>base&&benchmark.has(b[0])?cs[first]*benchmark.get(b[0])/base:null);
 const values=adjusted.filter(v=>v!=null);
 if(st.bench){
   const key=document.querySelector('.benchkey');
   if(key&&values.length<2)key.textContent='Nifty 50 unavailable';
   if(values.length>=2)extras.push(...values)
 }
 const ch=trendBand(r,st.window);
 let lines=[];
 if(st.trend&&ch){
   const j=n-1-(live?1:0),i=Math.max(0,j-st.window+1);
   lines=[ch.end,ch.upper,ch.lower].map(v=>[i,v-(j-i)*ch.slope,j,v]);
   for(const l of lines)extras.push(l[1],l[3])
 }
 if(pred)extras.push(...pred.low.slice(1),...pred.high.slice(1));
 const prices=line?cs:bars.flatMap(b=>[b[2],b[3]]);
 let avg=cs.map((c,i)=>{const j=history.length-n+i;return j<19?null:history.slice(j-19,j+1).reduce((a,b)=>a+b[4],0)/20})
 if(st.avg)extras.push(...avg.filter(t=>t!=null));
 let hi=Math.max(...prices,...extras),lo=Math.min(...prices,...extras);
 let delta=hi-lo||Math.max(.05,hi*.015);hi+=delta*.095;lo-=delta*.105;
 const y=v=>top+(bottom-top)*(hi-v)/(hi-lo);
 let points=cs.map((v,i)=>[x(i),y(v)]),path=pathOf(points),ys=y(start),end=y(last);
 let svg='<svg class="mainplot" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(r.sym)+' price in rupees and volume in shares'+'"><defs>';
 for(let [key,color] of [['up',green],['dn',red]]){
  svg+='<linearGradient id="'+key+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+color+'" stop-opacity=".32"/><stop offset=".58" stop-color="'+color+'" stop-opacity=".10"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></linearGradient>'
 }
 svg+='<linearGradient id="wave"><stop stop-color="#04d699" stop-opacity="0"/><stop offset=".32" stop-color="#05deab" stop-opacity=".22"/><stop offset=".51" stop-color="#26ffc7" stop-opacity=".5"/><stop offset=".72" stop-color="#1ddbd6" stop-opacity=".08"/><stop offset="1" stop-color="#02da8f" stop-opacity="0"/></linearGradient>';
 svg+='<linearGradient id="waveR"><stop stop-color="'+red+'" stop-opacity="0"/><stop offset=".47" stop-color="'+red+'" stop-opacity=".45"/><stop offset="1" stop-color="'+red+'" stop-opacity="0"/></linearGradient>';
 svg+='<clipPath id="under"><path d="'+path+' L'+edge+' '+(bottom+12)+'H'+left+'Z"/></clipPath><clipPath id="clip"><rect width="'+width+'" height="'+(bottom+14)+'"/></clipPath><filter id="blur"><feGaussianBlur stdDeviation="4"/></filter></defs>';
 const textAt=(xx,yy,txt,anchor='start',fill='#a8a7a2')=>'<text x="'+xx+'" y="'+yy+'" fill="'+fill+'" text-anchor="'+anchor+'" font-size="10.5" font-weight="480">'+txt+'</text>'
 const ln=(a,b,c,d,color,dash='',stroke=1)=>'<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" stroke="'+color+'" stroke-width="'+stroke+'" stroke-dasharray="'+dash+'"/>'
 const tickN=H>320?6:5;
 for(let i=0;i<tickN;i++){
  let v=lo+(hi-lo)*i/(tickN-1),yy=y(v);svg+=ln(1,yy,width,yy,'#353536','3 5');
  if(Math.abs(yy-end)>16)svg+=textAt(W-4,yy+3,fmt(v,hi<100?2:hi<1000?1:0),'end')
 }
 const nx=Math.min(n,Math.max(2,Math.min(7,Math.floor(edge/67))));
 for(let i=0;i<nx;i++){
  let j=Math.round(i*(n-1)/Math.max(1,nx-1)),xx=x(j);
  if(i&&i<nx-1)svg+=ln(xx,top,xx,vbottom,'#2b2c2d','3 6')
  svg+=textAt(xx,H-4,day(bars[j][0]),i===0?'start':i===nx-1?'end':'middle')
 }
 if(st.box){
  let a=x(Math.max(0,n-21)),hh=y(r.box[1]),ll=y(r.box[0])
  svg+='<rect x="'+a+'" y="'+hh+'" width="'+(edge-a)+'" height="'+(ll-hh)+'" fill="#ba92ff10" stroke="#bb97ff" stroke-dasharray="4 4"/>'
 }
 if(st.levels&&r.plan){
  for(let [v,t,color] of [[r.plan.stop,'Stop',red],[r.plan.target,'Target',green]]){
   svg+=ln(left,y(v),edge,y(v),color,'4 5')+textAt(left,y(v)-5,t+' '+money(v),'start',color)
  }
 }
 if(line&&n>1){
  // The glow moves independently. The plotted values are fixed closes.
  let segments=[],a=left;
  for(let i=1;i<n;i++){
   let prior=cs[i-1]>=start,cur=cs[i]>=start;
   if(prior!==cur){
    let xx=x(i-1)+(x(i)-x(i-1))*(start-cs[i-1])/(cs[i]-cs[i-1]);
    if(xx>a)segments.push([a,xx,prior]);a=xx
   }
  }
  segments.push([a,edge,positive]);
  let rct=segments.map(([a,b,up])=>'<rect x="'+a+'" width="'+(b-a+.5)+'" y="0" height="'+(bottom+10)+'" fill="url(#'+(up?'up':'dn')+')"/>').join('')
  svg+='<g clip-path="url(#under)">'+rct;
  for(let up of [true,false]){
   let rec=segments.filter(s=>s[2]===up).map(([a,b])=>'<rect x="'+a+'" width="'+(b-a+1)+'" height="'+(bottom+12)+'"/>').join('')
   if(!rec)continue;
   svg+='<clipPath id="part'+up+'">'+rec+'</clipPath><g clip-path="url(#part'+up+')">'
   for(let i=0;i<3;i++){
    let pts=Array.from({length:27},(_,j)=>[width*(j/13-0.5),bottom*(.56+.18*Math.sin(j*.6+i*1.1)+.12*Math.sin(j*.95+i*2))+i*12])
    svg+='<path class="aurora a'+i+'" d="'+pathOf(pts)+'V'+(bottom+10)+' H-'+width+'Z" fill="url(#'+(up?'wave':'waveR')+')" filter="url(#blur)" opacity=".25"/>'
   }
   svg+='</g>'
  }
  svg+='</g>';
  let frac=Math.max(0,Math.min(1,(ys-y(Math.max(...cs)))/Math.max(1,y(Math.min(...cs))-y(Math.max(...cs)))));
  svg+='<linearGradient id="close" x1="0" y1="0" x2="0" y2="1"><stop offset="'+frac+'" stop-color="'+green+'"/><stop offset="'+frac+'" stop-color="'+red+'"/></linearGradient><path d="'+path+'" stroke="url(#close)" stroke-width="6" fill="none" opacity=".24" filter="url(#blur)"/><path d="'+path+'" fill="none" stroke="url(#close)" stroke-width="2.35" stroke-linejoin="round" stroke-linecap="round"/>'
 }else if(!line){
  bars.forEach((b,i)=>{
   let color=b[4]>=b[1]?green:red,ww=Math.min(18,(edge-left)/n*.66)
   svg+=ln(x(i),y(b[3]),x(i),y(b[2]),color)+'<rect x="'+(x(i)-ww/2)+'" width="'+ww+'" y="'+Math.min(y(b[1]),y(b[4]))+'" height="'+Math.max(1,Math.abs(y(b[1])-y(b[4])))+'" fill="'+color+'" rx=".6"/>'
  })
 }
 if(lines.length){
   lines.forEach(([i,from,j,to],k)=>{svg+=ln(x(i),y(from),x(j),y(to),k?'#ffc59088':'#ffab68',k?'2 4':'6 4',k?1.05:1.6)})
 }
 let fx=[];
 if(pred){
   const fc='#87bdff',a=x(n-1-(live?1:0)),b=live?edge:edge+horizon*.49,c=edge+horizon;
   fx=[b,c];
   const yy=y(pred.reference);
   svg+='<g class="forecast-cone"><path d="M'+a+' '+yy+' L'+b+' '+y(pred.high[1])+' L'+c+' '+y(pred.high[2])+' L'+c+' '+y(pred.low[2])+' L'+b+' '+y(pred.low[1])+' Z" fill="#70aaff" fill-opacity=".15" stroke="#91bdff" stroke-opacity=".38" stroke-width="1"/>';
   svg+=ln(a,yy,b,y(pred.estimate[1]),fc,'4 3',2)+ln(b,y(pred.estimate[1]),c,y(pred.estimate[2]),fc,'4 3',2);
   fx.forEach((pos,j)=>{
     svg+=ln(pos,y(pred.low[j+1]),pos,y(pred.high[j+1]),'#87bdff80','2 3')+'<circle cx="'+pos+'" cy="'+y(pred.estimate[j+1])+'" r="3.5" fill="#0e1824" stroke="'+fc+'" stroke-width="2"/>';
     if((!live||j)&&(!j?b-a>=44:true))svg+=textAt(pos,H-4,day(currentBatch().dates[j]),'middle',fc)
   });
   svg+=textAt((b+c)/2,vbottom-7,'EST.','middle',fc)+'</g>'
 }
 if(st.avg&&avg.some(a=>a!=null))svg+='<path fill="none" d="'+pathOf(avg.map((a,i)=>a!=null?[x(i),y(a)]:null).filter(Boolean))+'" stroke="#eab865" stroke-width="1.65"/>'
 if(values.length>=2){
  const d=adjusted.map((v,i)=>v==null?'':((adjusted[i-1]==null?'M':'L')+x(i)+' '+y(v))).join(' ');
  svg+='<path id="benchmark" d="'+d+'" fill="none" stroke="#91baff" stroke-width="1.65" stroke-linejoin="round"/>'
 }
 let maxVol=Math.max(1,...bars.map(b=>b[5]||0)),size=Math.min(20,(edge-left)/n*.62)
 bars.forEach((b,i)=>{
  if(!b[5])return;
  let v=Math.max(1,b[5]/maxVol*Math.max(20,vbottom-bottom-3))
  svg+='<rect rx="1.1" x="'+(x(i)-size/2)+'" y="'+(vbottom-v)+'" width="'+size+'" height="'+v+'" fill="'+(b[4]>=b[1]?green:red)+'" opacity=".52"/>'
 })
 svg+=ln(0,end,width,end,col+'80','3 4')+'<rect x="'+(W-tagWidth)+'" width="'+tagWidth+'" y="'+(end-10)+'" height="20" rx="4" fill="'+col+'"/>'+textAt(W-tagWidth/2,end+3.6,money(last),'middle','#061811')
 if(line)svg+='<circle class="pulse" cx="'+x(n-1)+'" cy="'+end+'" fill="'+col+'" r="10"/><circle cx="'+x(n-1)+'" cy="'+end+'" fill="'+col+'" stroke="#0b161b" stroke-width="1" r="4.6"/>'
 svg+='<g id="cross" visibility="hidden">'+ln(0,top,0,vbottom,'#a8bccf','3 4')+'<circle r="4" stroke-width="2" stroke="#fbffff" fill="#28c796" /></g></svg><div class="tooltip"></div>'
 el.innerHTML=svg;
 el.onpointermove=e=>{
  el.lastPointer={clientX:e.clientX};
  const xx=e.clientX-el.getBoundingClientRect().left,j=Math.min(n-1,Math.max(0,Math.round((xx-left)/(edge-left)*(n-1))))
  const b=bars[j],cross=el.querySelector('#cross'),tip=el.querySelector('.tooltip');
  if(pred&&xx>edge+(live?5:Math.max(4,horizon*.18))){
    const k=xx<(fx[0]+fx[1])/2?1:2;
    cross.style.visibility='hidden';
    tip.innerHTML='<strong>'+day(currentBatch().dates[k-1],true)+' · Forecast</strong><div>Est. close <b>'+money(pred.estimate[k])+'</b></div><div>Low <b>'+money(pred.low[k])+'</b></div><div>High <b>'+money(pred.high[k])+'</b></div>';
    tip.style.display='block';tip.style.left=Math.max(0,fx[k-1]-190)+'px';return
  }
  cross.style.visibility='visible';cross.setAttribute('transform','translate('+x(j)+' 0)');cross.lastChild.setAttribute('cy',y(b[4]))
  tip.innerHTML='<strong>'+day(b[0],true)+'</strong><div>'+(b[0]===latestQuote(r)?.day?'Last':'Close')+' <b>'+money(b[4])+'</b></div><div>Volume <b>'+(b[5]==null?'—':count(b[5]))+'</b></div>';
  if(values.length>=2&&adjusted[j]!=null)tip.innerHTML+='<div>Nifty 50 (reb.) <b>'+money(adjusted[j])+'</b></div>'
  tip.style.display='block';tip.style.left=Math.max(0,Math.min(W-184,xx>W/2?x(j)-195:x(j)+15))+'px'
 };
 el.onpointerleave=()=>{el.lastPointer=null;el.querySelector('#cross').style.visibility='hidden';el.querySelector('.tooltip').style.display='none'}
}

function trendBand(r,m){
 const a=priceBars(r).slice(-m);
 if(!a||a.length<m)return null;
 const t0=(m-1)/2;
 const mean=a.reduce((s,b)=>s+b[4],0)/m;
 const slope=a.reduce((s,b,i)=>s+(i-t0)*b[4],0)*12/(m*m*m-m);
 const fit=i=>mean+slope*(i-t0);
 const quant=(column,p)=>{
   const d=a.map((b,i)=>b[column]-fit(i)).sort((a,b)=>a-b),j=p*(m-1),k=Math.floor(j);
   return d[k]+(d[k+1]-d[k])*(j-k)
 };
 const end=fit(m-1);
 return {slope,end,upper:end+quant(2,.9),lower:end+quant(3,.1)}
}
function trendReadout(r){
 const band=trendBand(r,chartState.window);
 if(!band)return '';
 const pace=100*band.slope/currentPrice(r);
 return `<div class="trendRead"><div class="bandSwitch" aria-label="Trend length">${[10,20,45].map(n=>act("channel",n+"D",chartState.window===n&&chartState.trend?"selected":"",'data-val="'+n+'" aria-pressed="'+(chartState.window===n&&chartState.trend)+'"')).join('')}</div>
 <span>Slope <b class="${tone(pace)}">${pc(pace)}/day</b></span><span>Support <b>${money(band.lower)}</b></span><span>Resistance <b>${money(band.upper)}</b></span></div>`
}
