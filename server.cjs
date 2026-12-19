try{process.loadEnvFile(require('path').join(__dirname,'.env'))}catch(error){if(error.code!=='ENOENT')throw error}
const http=require('http'),fs=require('fs'),path=require('path');
const root=__dirname;
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.mp4':'video/mp4'};
const payments=require('./payments.cjs');
const customBrief=require('./custom-brief.cjs');
const studioApi=require('./studio-api.cjs');
const adminApi=require('./admin-api.cjs');
const customerAuth=require('./customer-auth.cjs');
http.createServer((req,res)=>{
 if(req.url.startsWith('/api/customer/')){customerAuth(req,res);return;}
 if(req.url.startsWith('/api/admin/')){adminApi(req,res);return;}
 if(req.url.startsWith('/api/studio/')&&req.url!=='/api/studio/config'&&!customerAuth.customer(req)){res.writeHead(401,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Sign in to continue.'}));return;}
 if(req.url.startsWith('/api/studio/')){studioApi(req,res);return;}
 if(req.url==='/api/custom-brief'&&!customerAuth.customer(req)){res.writeHead(401,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Sign in to continue.'}));return;}
 if(req.url==='/api/custom-brief'){customBrief(req,res);return;}
 if(req.url.startsWith('/api/')){payments(req,res);return;}
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end()}
 if(!/^\/(?:$|index\.html$|product\.html(?:\?|$)|checkout\.html$|customise\.html$|admin\.html$|catalogue\.json$|[a-z-]+\.(?:css|js)$|(?:store|manglam-logo|newspaper-art|craft-sofa|craft-table|craft-room)\.png$|videos\/)/.test(req.url)){res.writeHead(404);return res.end('Not found')}

 let file;try{let url=decodeURIComponent(new URL(req.url,'http://localhost').pathname);file=path.resolve(root,'.'+(url==='/'?'/index.html':url));}catch{res.writeHead(400);return res.end()}
 if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 fs.stat(file,(err,stat)=>{if(err||!stat.isFile()){res.writeHead(404);return res.end('Not found')}
 const headers={'Content-Type':types[path.extname(file)]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':'no-cache'};
 let start=0,end=stat.size-1,status=200;
 if(req.headers.range){const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);if(!match||(!match[1]&&!match[2])){res.writeHead(416,{'Content-Range':`bytes */${stat.size}`});return res.end()}
 if(!match[1])start=Math.max(0,stat.size-Number(match[2]));else{start=Number(match[1]);if(match[2])end=Math.min(end,Number(match[2]))}
 if(start>end||start>=stat.size){res.writeHead(416,{'Content-Range':`bytes */${stat.size}`});return res.end()}
 status=206;headers['Content-Range']=`bytes ${start}-${end}/${stat.size}`;
 }
 headers['Content-Length']=end-start+1;res.writeHead(status,headers);if(req.method==='HEAD')return res.end();const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
 });
}).listen(3001,'::1',()=>console.log('Manglam Furniture http://localhost:3001'));
