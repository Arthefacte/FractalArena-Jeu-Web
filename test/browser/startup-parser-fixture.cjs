const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const root = path.join(__dirname, '../..');
const fixed = fs.readFileSync(path.join(root, 'startup-progress.js'));
const old = cp.execFileSync('git', ['show','1d4134a1798e6140d2e54d34b99044631c951e7c:startup-progress.js'], {cwd:root});
const serve = (res,type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(body)};
const fixture = http.createServer((req,res)=>{
 if(req.url==='/')return serve(res,'text/html','<!doctype html><meta name="viewport" content="width=device-width"><style>a{display:block;font:24px sans-serif;padding:24px}</style><a href="/old">Original v702</a><a href="/fixed">Correctif v703</a>');
 if(req.url==='/startup-old.js')return serve(res,'text/javascript',old);
 if(req.url==='/startup-fixed.js')return serve(res,'text/javascript',fixed);
 if(req.url==='/theme.css')return serve(res,'text/css','body{background:#102030;color:white;font:18px sans-serif}');
 if(req.url==='/game.js')return serve(res,'text/javascript',`const root=document.getElementById('root');root.innerHTML='<h2>Accueil prêt</h2><a href="/">Retour test</a>';window.FA_PAGE_LOAD.then(()=>document.getElementById('result').textContent='READY');setTimeout(()=>{if(document.getElementById('fa-startup'))document.getElementById('result').textContent='BLOCKED';},1500);`);
 if(req.url==='/old'||req.url==='/fixed'){
  const kind=req.url.slice(1);
  res.writeHead(200,{'Content-Type':'text/html;charset=UTF-8','Cache-Control':'no-store'});res.flushHeaders();
  res.write(`<!doctype html><meta name="viewport" content="width=device-width"><script>window.onerror=(msg)=>{window.fail=msg}</script><script src="/startup-${kind}.js"></script><link rel="stylesheet" media="print" data-fa-load href="/theme.css"><body><div id="result">WAIT</div><section id="fa-startup" data-total="2"><div>`+' '.repeat(4096));
  setTimeout(()=>res.end(`<h1>Loading</h1><output>0%</output><progress value="0" max="100"></progress><p data-fa-byte-detail hidden></p><p data-fa-boot-error hidden></p><button hidden>Retry</button></div></section><div id="root"></div><script src="/game.js"></script><script>setTimeout(()=>{const e=document.getElementById('result');if(window.fail)e.insertAdjacentText('beforeend',' | '+window.fail)},1800)</script></body>`),1000);
  return;
 }
 res.writeHead(404);res.end();
});
fixture.listen(18149,'127.0.0.1',()=>console.log('Android startup fixture ready at loopback only'));
