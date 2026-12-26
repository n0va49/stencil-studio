const http=require('http'),crypto=require('crypto'),fs=require('fs'),U=require('./updater');
let fails=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)fails++};
(async()=>{
 ok(U.isNewer('v1.0.1','1.0.0')&&U.isNewer('1.2.0','1.1.9')&&U.isNewer('v2.0.0','1.9.9'),'neuer erkannt');
 ok(!U.isNewer('v1.0.0','1.0.0')&&!U.isNewer('0.9.9','1.0.0')&&!U.isNewer('abc','1.0.0')&&!U.isNewer('v1.0.1',''),'nicht neuer / ungültig');
 const data=crypto.randomBytes(300000),sha=crypto.createHash('sha256').update(data).digest('hex');
 const srv=http.createServer((q,r)=>{r.writeHead(200,{'content-length':data.length});r.end(data)}).listen(0);
 const port=srv.address().port,repo='n0va49/stencil-studio',url='https://github.com/'+repo+'/releases/download/v1.0.1/Stencil-Studio-Setup.exe';
 // Fake fetch: API + Download
 const apiJson={tag_name:'v1.0.1',body:'Neu: Test',assets:[{name:'Stencil-Studio-Setup.exe',browser_download_url:url,size:data.length,digest:'sha256:'+sha},{name:'x.txt',browser_download_url:'x'}]};
 const mk=(over={})=>async(u,o)=>{if(u.includes('api.github.com'))return new Response(JSON.stringify(apiJson),{status:200});if(u===url)return fetch('http://localhost:'+port+'/',o);return new Response('',{status:404})};
 const rel=await U.fetchLatest(repo,mk());ok(rel.tag==='v1.0.1'&&rel.asset.size===data.length&&rel.asset.digest.startsWith('sha256:'),'Release gelesen');
 ok((await U.fetchLatest(repo,async()=>new Response('',{status:404})))===null,'404 = noch kein Release');
 let prog=0;const d='/tmp/upd-test.exe';await U.download(repo,rel.asset,d,{fetch:mk(),onProgress:p=>{prog=p}});
 ok(fs.readFileSync(d).equals(data)&&prog===1,'Download korrekt, Fortschritt 100 %');
 let err='';try{await U.download(repo,{...rel.asset,digest:'sha256:'+'0'.repeat(64)},d,{fetch:mk()})}catch(e){err=e.message}
 ok(/Prüfsumme/.test(err)&&!fs.existsSync(d),'falsche Prüfsumme: abgelehnt, Datei gelöscht');
 err='';try{await U.download(repo,{...rel.asset,size:data.length+5},d,{fetch:mk()})}catch(e){err=e.message}
 ok(/unvollständig/.test(err)&&!fs.existsSync(d),'falsche Größe: abgelehnt');
 err='';try{await U.download(repo,{...rel.asset,url:'https://evil.example/x.exe'},d,{fetch:mk()})}catch(e){err=e.message}
 ok(/Unerwartete/.test(err),'fremde Adresse: abgelehnt');
 err='';try{await U.download(repo,{...rel.asset,url:'https://github.com/other/repo/releases/download/v1/x.exe'},d,{fetch:mk()})}catch(e){err=e.message}
 ok(/Unerwartete/.test(err),'anderes Repo: abgelehnt');
 srv.close();console.log(fails?'FEHLER':'ALLE TESTS BESTANDEN');process.exit(fails?1:0);
})();
