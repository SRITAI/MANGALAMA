// Dependency-free local review server. API integrations require npm start.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.ttf':'font/ttf','.pdf':'application/pdf'};
const allowed = new Set(['.html','.css','.js','.json','.png','.jpg','.ttf','.pdf']);
const handler = (req,res) => {
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
  let pathname;
  try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400);return res.end();}
  const file=path.resolve(__dirname,'.'+(pathname==='/'?'/index.html':pathname));
  const relative=path.relative(__dirname,file);
  if(!file.startsWith(__dirname+path.sep) || relative.split(path.sep).some(p=>p.startsWith('.')) || /^(api|lib|supabase|private-data|node_modules)(\/|\\)/.test(relative) || !allowed.has(path.extname(file)) || ['package.json','package-lock.json','vercel.json'].includes(relative)){res.writeHead(404);return res.end('Not found');}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'Content-Type':types[path.extname(file)],'Cache-Control':'no-cache'});res.end(req.method==='HEAD'?undefined:data);});
};
const port = Number(process.env.PORT || 3002);
for(const host of ['127.0.0.1','::1']) {
 const server = http.createServer(handler);
 server.on('error',error=>{console.error(error.message);process.exitCode=1;});
 server.listen(port,host,()=>console.log(`Catalogue preview: http://localhost:${port} (${host})`));
}
