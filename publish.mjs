import {mkdirSync,copyFileSync,readFileSync,existsSync,readdirSync} from 'node:fs';
const files=[
  "Newsreader-license.txt",
  "Plex-Mono-license.txt",
  "app.js",
  "chart.js",
  "desk.css",
  "growth.js",
  "targets.js",
  "history.js",
  "daily.css",
  "daily.js",
  "business.js",
  "business.css",
  "rail.css",
  "session-results.js",
  "study.js",
  "day-bars.json",
  "history.css",
  "history.json",
  "forecast.css",
  "forecast.js",
  "edition.css",
  "edition.js",
  "edition.json",
  "icons.js",
  "index.html",
  "inter-license.txt",
  "inter.woff2",
  "italic.woff2",
  "lucide-license.txt",
  "manifest.webmanifest",
  "mark.svg",
  "mono.woff2",
  "news.woff2",
  "robots.txt",
  "cloud.js",
  "quotes.js",
  "account.js",
  "after-the-bell.mp4",
  "after-the-bell.jpg",
  "sitemap.xml",
  "style.css",
  "sw.js",
  "views.css",
  "views.js"
];
const data=JSON.parse(readFileSync('site/edition.json','utf8'));
if(data.stocks.some(s=>['factors','without','path','volume','weights','experiments','candidates'].some(k=>k in s)))throw Error('Invalid public snapshot');
const screen=data.business;
if(!screen||screen.rows.length!==Math.min(5,screen.trending)||screen.rows.some(r=>!(r.cap>=500&&r.cap<=5000)||r.years.length!==3||r.price!==r.bars.at(-1)[4]||screen.date!==r.bars.at(-1)[0]||!(r.price>r.technical.ma50&&r.technical.month>0)))throw Error('Invalid growth watchlist');
const daily=data.daily.history[0],bars=JSON.parse(readFileSync('site/day-bars.json','utf8'));
if(bars.asof!==data.asof||daily.rows.length!==5||new Set(daily.rows.map(q=>q.key)).size!==5||daily.rows.some((q,i)=>!Number.isFinite(q.net)||Math.abs(q.estimate-q.net-data.daily.cost)>.00011||i>0&&daily.rows[i-1].estimate<q.estimate||bars.chart[q.key]?.at(-1)[4]!==data.stocks.find(s=>s.key===q.key)?.close))throw Error('Invalid daily five');
const growth=data.growth.current;
if(!growth||growth.rows.length!==5||growth.date!==data.asof||growth.rows.some(q=>q.reference!==q.bars.at(-1)[4]||q.reference!==data.stocks.find(s=>s.key===q.key)?.close))throw Error('Missing growth projection');
const batch=data.forecast.current;
if(!batch||batch.signal!==data.asof||batch.rows.length!==5||batch.rows.some((q,i)=>q.key!==data.shortlist[i]||q.reference!==data.featured[q.key].at(-1)[4]||q.estimate.some(x=>!(x>0))))throw Error('Invalid forecast');
const selected=data.shortlist??data.stocks.slice(0,5).map(s=>s.key);
if(data.unique!==data.stocks.length||!data.asof||data.stocks.some(s=>!Number.isFinite(s.close)||s.close<=0||'bars' in s||'fin' in s)||Object.keys(data.featured).length!==5||selected.length!==5||new Set(selected).size!==5||(data.repeated??[]).length>2||selected.some(k=>data.featured[k].at(-1)[4]!==data.stocks.find(s=>s.key===k).close))throw Error('Invalid public edition');
if(existsSync('dist')&&readdirSync('dist').some(x=>!files.includes(x)&&!['cctv-counter','calculator','404.html','launch'].includes(x)))throw Error('Use a clean build folder');
mkdirSync('dist',{recursive:true});
for(const name of files)copyFileSync('site/'+name,'dist/'+name);
for(const path of ['calculator','cctv-counter']){
 mkdirSync('dist/'+path,{recursive:true});
 copyFileSync('site/index.html','dist/'+path+'/index.html');
}
copyFileSync('site/index.html','dist/404.html');
mkdirSync('dist/launch',{recursive:true});
copyFileSync('site/film.html','dist/launch/index.html');
console.log('Published Strata',data.asof,data.stocks.length);
