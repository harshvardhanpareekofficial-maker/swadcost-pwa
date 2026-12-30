const toolsList=['why','range','profile','journal','search','settings','stress','method','account','layers','coverage','breadth'];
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
 if(dest==='Growth'){
   history.replaceState(history.state,'','#/History//growth');
   dest='History';key='';tool=''
 }
 page=['Dashboard','Forecasts','Growth','Stock','Watchlist','Results','Performance','History','Session','Explorer'].includes(dest)?dest:'Dashboard';
 if(page==='Dashboard'&&!tool){
   const r=M.business?.rows.find(x=>'N:'+x.sym===key)||M.business?.rows[0];
   S=businessStock(r)||M.picks[0];key=S?.key
 }
 if(page==='Forecasts'&&dailyList()&&!tool&&!dailyList().rows.some(x=>x.key===key))key=dailyList().rows[0].key;
 if(page==='Growth'&&!tool&&!M.picks.some(r=>r.key===key))key=M.picks[0]?.key;
 if(page==='Forecasts'&&!key)key=M.picks[0]?.key;
 if(key&&(S?.key!==key||S.researchView&&page!=='Dashboard')&&stocks.some(r=>r.key===key)){
   const rec=await loadDetails(key);if(token!==detailToken)return;S=rec
 }

 document.body.classList.remove('locked');modal.innerHTML='';modal.hidden=true;app.hidden=false;
 document.title='Strata · '+(page==='Stock'?S.name:page==='Dashboard'?'Growth watch':page==='Forecasts'?'Today’s analysis':page==='Results'?'Session results':page);
 if(toolsList.includes(tool)&&(tool!=='account'||memberInfo)){
    nav();$('#homeModes').hidden=true;app.hidden=true;app.innerHTML='';
    await route({target:{closest:()=>({dataset:{action:tool}})}},true);
    document.title='Strata · '+(modal.querySelector('h2')?.textContent||tool)
 } else render();
 if(scroll)window.scrollTo(0,history.state?.y||0)
}
