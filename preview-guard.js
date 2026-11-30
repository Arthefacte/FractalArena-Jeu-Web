// Le catalogue de contrôle ne possède aucun compte et ne contacte aucune API.
const faLoopback=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
window.FA_LOCAL_CONNECTED=faLoopback&&location.port==='8790';
window.FA_EQUIPMENT_PILOT=faLoopback&&location.port==='8790'&&new URLSearchParams(location.search).get('equipment-pilot')==='1';
window.FA_LOCAL_PREVIEW=faLoopback&&!window.FA_LOCAL_CONNECTED&&new URLSearchParams(location.search).get('preview')==='1';
if(window.FA_LOCAL_CONNECTED){document.documentElement.setAttribute("data-fa-local","");document.documentElement.setAttribute("data-fa-connected","");}
if(window.FA_LOCAL_PREVIEW){
 document.documentElement.setAttribute("data-fa-local","");
 const nativeFetch=window.fetch.bind(window);
 window.fetch=(input,init)=>{const url=new URL(typeof input==='string'?input:input.url,location.href);const method=(init?.method||input?.method||'GET').toUpperCase();
  if(method==='GET'&&url.href==='https://mempool.fractalbitcoin.io/api/v1/blocks')return nativeFetch(input,init);
  if(method==='GET'&&((url.origin===location.origin&&!/^\/(api|save|fight|pvp|fb|wallet)\b/.test(url.pathname))||url.protocol==='data:'||url.protocol==='blob:'))return nativeFetch(input,init);
  return Promise.resolve(new Response(JSON.stringify({ok:false,status:'error',reason:'local_preview',data:[],items:[]}),{status:403,headers:{'Content-Type':'application/json'}}));
 };
}
