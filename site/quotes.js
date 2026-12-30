// A quote is never a ranking input. Daily prices remain immutable in the published edition.
const quotes=new Map(), chartSheets=new Map();
const india=ms=>new Date(ms+19800000).toISOString();
const priceSymbol=r=>r.sym+(r.ex==='NSE'?'.NS':'.BO');
function extraCloses(s){
 return s.researchView?[]:M?.priceUpdates?.[s.key]||[]
}
function priceDate(s){
 return s.researchView?s.bars.at(-1)[0]:extraCloses(s).at(-1)?.[0]??M.asof
}
function settledPrice(s){return extraCloses(s).at(-1)?.[4]??s.close}
function latestQuote(s){
 const t=quotes.get(s.key);
 return t&&t.day>priceDate(s)&&t.symbol===priceSymbol(s)&&t.day===india(Date.now()).slice(0,10)?t:null
}
function currentPrice(s){return latestQuote(s)?.price??settledPrice(s)}
function priceChange(s){
 const t=latestQuote(s);
 if(t)return t.pct;
 const extra=extraCloses(s);
 if(extra.length)return 100*(settledPrice(s)/(extra.at(-2)?.[4]??s.close)-1);
 return s.previousClose>0&&s.close>0?(s.close/s.previousClose-1)*100:null
}
function priceTime(s){
 const t=latestQuote(s);
 if(!t)return s.ex+' close · '+day(priceDate(s),true);
 const age=Date.now()-t.time;
 return 'Yahoo · '+india(t.time).slice(11,19)+' IST'+(age>=60000?' · delayed':'')
}
function priceBars(s){
 const history=[...s.bars||[],...extraCloses(s)],t=latestQuote(s);
 if(!t)return history;
 return [...history,[t.day,t.open??settledPrice(s),t.high,t.low,t.price,t.volume]]
}
function smallChart(s){
 const data=priceBars(s).slice(-22).map(b=>b[4]);
 return data.length>1?spark(data,data.at(-1)>=data[0]?green:red,55,28):''
}
function quoteRow(s){
 const pct=priceChange(s);
 return '<b>'+money(currentPrice(s))+'</b><span class="'+tone(pct)+'">'+pc(pct)+'</span>'
}
function mapHistory(d,s,data){
 if(!Array.isArray(data)||!data.length||data.length>64||data.at(-1)[0]!==d.dates.length-1||data.at(-1)[4]!==s.close)return [];
 let prior=-1;
 for(const row of data){
   const [i,o,h,l,c,v]=row;
   if(!Number.isInteger(i)||i<=prior||!d.dates[i]||row.length!==6||![o,h,l,c,v].every(Number.isFinite)||
      !(l>0&&l<=Math.min(o,c)&&h>=Math.max(o,c)&&v>=0))return [];
   prior=i;
 }
 return data.map(([i,...v])=>[d.dates[i],...v])
}
async function loadHistory(d,s){
 if(s.bars?.length)return s.bars;
 const key=d.chartPages?.[Math.floor(d.stocks.indexOf(s)/d.chartWidth)];
 if(!/^[a-f0-9]{20}$/.test(key))return [];
 try{
   if(!chartSheets.has(key)){
     if(chartSheets.size>=6)chartSheets.delete(chartSheets.keys().next().value);
     chartSheets.set(key,readData(endpoint+'chart-'+key+'.json',9500));
   }
   const sheet=await chartSheets.get(key);
   if(sheet.asof!==d.asof)return [];
   return mapHistory(d,s,sheet.chart[s.key])
 }catch{
    chartSheets.delete(key);
    if(d.daily?.history?.[0]?.rows.some(q=>q.key===s.key)){
       try{
         const saved=await readData('/day-bars.json',4000);
         if(saved.asof===d.asof)return mapHistory(d,s,saved.chart[s.key])
       }catch{}
    }
    return []
 }
}

// Decode the Yahoo PricingData message. Only the selected ticker's regular trades are used.
function decodeTrade(frame){
 if(typeof frame!=='string'||frame.length>16384)return null;
 const packet=JSON.parse(frame);
 if(packet.type!=='pricing'||!packet.message)return null;
 const bytes=Uint8Array.from(atob(packet.message),s=>s.charCodeAt(0));
 const dv=new DataView(bytes.buffer),text=new TextDecoder(),fields={};
 let i=0;
 function integer(){
   let v=0;
   for(let n=0;n<10&&i<bytes.length;n++){
     const b=bytes[i++];v+=(b&127)*2**(7*n);
     if(b<128)return v;
   }
   throw Error('Invalid pricing message')
 }
 while(i<bytes.length){
   const tag=integer(),kind=tag&7,k=tag>>>3;
   if(!k)return null;
   if(kind===0){
     const v=integer();fields[k]=[3,9].includes(k)?(v%2?-(v+1)/2:v/2):v
   }else if(kind===1)i+=8;
   else if(kind===2){
     const len=integer();if(i+len>bytes.length)return null;
     if([1,4,5].includes(k))fields[k]=text.decode(bytes.subarray(i,i+len));i+=len
   }else if(kind===5){fields[k]=dv.getFloat32(i,true);i+=4}
   else return null;
   if(i>bytes.length)return null;
 }
 const amount=n=>Number.isFinite(n)&&n>0?Math.round(n*100)/100:null;
 return {symbol:fields[1],price:amount(fields[2]),time:fields[3],currency:fields[4],exchange:fields[5],
         session:fields[7],volume:Number.isSafeInteger(fields[9])&&fields[9]>0?fields[9]:null,
         open:amount(fields[15]),high:amount(fields[10]),low:amount(fields[11]),previous:amount(fields[16]),
         pct:Number.isFinite(fields[8])?fields[8]:null}
}
function recordTrade(s,t,now=Date.now()){
 if(!s||!t||!Number.isFinite(t.price)||t.price<=0||!Number.isSafeInteger(t.time)||t.time>now+3000||t.time<now-8*3600000||
    priceSymbol(s)!==t.symbol||(t.currency&&t.currency!=='INR')||(t.session!=null&&t.session!==1))return false;
 if(t.exchange&&!(s.ex==='NSE'?['NSI','NSE']:['BSE','BOM']).includes(t.exchange))return false;
 const date=india(t.time);t.day=date.slice(0,10);
 const clock=date.slice(11,19);
 if(t.day<=priceDate(s)||t.day!==india(now).slice(0,10)||clock<'09:15:00'||clock>'15:30:59')return false;
 const prev=quotes.get(s.key);
 if(prev&&(prev.time>t.time||(prev.time===t.time&&prev.price===t.price&&prev.volume===t.volume)))return false;
 if(t.pct==null)t.pct=t.previous?100*(t.price/t.previous-1):t.price===settledPrice(s)?0:null;
 quotes.set(s.key,t);
 return true
}
const QUOTE_CHECK_MS=30;
let tape=null,backoff=1500,retryAt=0,wanted=new Map(),priceTimer=null;
const changedQuotes=new Set();
const displayedTrades=new Map();
// The socket receives every provider update. Sample the latest validated trade for
// each subscribed stock on a fixed clock, with no network or DOM work on idle ticks.
function checkQuoteBuffer(){
 for(const s of wanted.values()){
   const latest=quotes.get(s.key);
   if(displayedTrades.get(s.key)===latest)continue;
   if(latest)displayedTrades.set(s.key,latest);
   else displayedTrades.delete(s.key);
   changedQuotes.add(s.key)
 }
 if(changedQuotes.size)paintQuotes()
}
function paintQuotes(){
 if(!M||!S){changedQuotes.clear();return}
 for(const btn of $$('.pick[data-stock]')){
   const s=M.picks.find(p=>p.key===btn.dataset.stock);
   if(!s||!changedQuotes.has(s.key))continue;
   const box=btn.querySelector('.price'),price=box.querySelector('b'),pct=box.querySelector('small');
   price.textContent=money(currentPrice(s));pct.textContent=pc(priceChange(s));pct.className=tone(priceChange(s));
   box.title=priceTime(s);btn.querySelector('.mini-price').innerHTML=smallChart(s);
   box.querySelector('.asof-mark').textContent=latestQuote(s)?india(latestQuote(s).time).slice(11,19):'Close'
 }
 const label=$('#quote-time'),plot=$('#plot');
 if(label)label.textContent=priceTime(S);
 if(changedQuotes.has(S.key)&&plot&&S.bars.length){
   $('#chart .quote').innerHTML=quoteRow(S);graph(plot,S);
   if(plot.matches(':hover')&&plot.lastPointer)plot.onpointermove(plot.lastPointer)
 }else if(changedQuotes.has(S.key)&&$('#chart .quote'))$('#chart .quote').innerHTML=quoteRow(S);
 updateGrowthTape();updateDayQuotes();updateBusinessQuote();changedQuotes.clear()
}
function watchPrices(){
 if(!M||!S)return;
 const now=Date.now(),local=india(now),time=local.slice(11,16),date=local.slice(0,10);
 const holiday=report?.updated?.slice(0,10)===date&&report.phase==='Closed';
 const active=!holiday&&date>M.asof&&time>='09:15'&&time<'15:31'&&!document.hidden&&navigator.onLine&&
              ![0,6].includes(new Date(date+'T12:00Z').getUTCDay())&&['Dashboard','Forecasts','Stock','Growth'].includes(page);
 for(const [k,v] of quotes){
   if(v.day<=M.asof||v.day!==date){quotes.delete(k);changedQuotes.add(k)}
 }
 const label=$('#quote-time');if(label)label.textContent=priceTime(S);
 if(!active){
   if(priceTimer!==null){clearInterval(priceTimer);priceTimer=null}
   checkQuoteBuffer();
   if(tape){const old=tape;tape=null;old.close()}
   displayedTrades.clear();wanted.clear();
   return
 }
 const next=new Map([...(page==='Dashboard'?businessStocks():page==='Forecasts'&&dailyList()?dailyStocks():M.picks),S].map(s=>[priceSymbol(s),s]));
 const removed=[...wanted.keys()].filter(k=>!next.has(k));
 const added=[...next.keys()].filter(k=>!wanted.has(k));
 for(const symbol of removed)displayedTrades.delete(wanted.get(symbol).key);
 wanted=next;
 if(priceTimer===null)priceTimer=setInterval(checkQuoteBuffer,QUOTE_CHECK_MS);
 if(tape){
   if(tape.readyState===WebSocket.OPEN){
     if(removed.length)tape.send(JSON.stringify({unsubscribe:removed}));
     if(added.length)tape.send(JSON.stringify({subscribe:added}))
   }
   return
 }
 if(now<retryAt)return;
 const reconnect=()=>{retryAt=Date.now()+backoff;setTimeout(watchPrices,backoff+20);backoff=Math.min(60000,backoff*2)};
 let socket;
 try{socket=new WebSocket('wss://streamer.finance.yahoo.com/?version=2')}catch{reconnect();return}
 tape=socket;
 socket.onopen=()=>{if(socket===tape)socket.send(JSON.stringify({subscribe:[...wanted.keys()]}))};
 socket.onclose=()=>{if(socket===tape){tape=null;reconnect()}};
 socket.onmessage=e=>{
   if(socket!==tape)return;
   try{
      const t=decodeTrade(e.data),s=wanted.get(t?.symbol);
      if(!recordTrade(s,t))return;
      backoff=1500
   }catch{/* Ignore an incomplete or non-pricing frame. */}
 }
}
setInterval(()=>{
 watchPrices();
 if(tape?.readyState===WebSocket.OPEN)tape.send(JSON.stringify({subscribe:[...wanted.keys()]}))
},15000);
for(const event of ['online','offline','pageshow'])window.addEventListener(event,watchPrices);
document.addEventListener('visibilitychange',watchPrices);
