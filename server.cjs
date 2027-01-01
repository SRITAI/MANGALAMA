try{process.loadEnvFile(require('path').join(__dirname,'.env'))}catch(error){if(error.code!=='ENOENT')throw error}
const http=require('http'),fs=require('fs'),path=require('path');
const root=__dirname;
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.mp4':'video/mp4','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ttf':'font/ttf','.json':'application/json','.pdf':'application/pdf'};
const apiRouter=require('./api/index.js');
const {getSupabaseConfig}=require('./lib/supabase');
const {resolveProvider}=require('./lib/studio-api');
const handler=(req,res)=>{
 if(req.url.startsWith('/api/')){Promise.resolve(apiRouter(req,res)).catch(err=>{console.error(err);if(!res.headersSent){res.writeHead(500,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Server error'}))}});return;}
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end()}
 if(req.url==='/favicon.ico'){res.writeHead(204);return res.end()}
 let parsed;try{parsed=new URL(req.url,'http://localhost')}catch{res.writeHead(400);return res.end()}
 const pathname=parsed.pathname,qs=parsed.search||'';
 if(pathname==='/index.html'){res.writeHead(308,{Location:'/'+qs});return res.end()}
 const redirMatch=/^\/(factory|about|category|product|checkout|customise|admin)(?:\.html|\/)$/.exec(pathname);
 if(redirMatch){res.writeHead(308,{Location:'/'+redirMatch[1]+qs});return res.end()}
 const catSlash=/^\/(catalogue|living|bedroom|kitchen|wardrobes|dining|office|seating|interiors)\/$/.exec(pathname);
 if(catSlash){res.writeHead(308,{Location:'/'+catSlash[1]+qs});return res.end()}
 const prodSlash=/^\/(living|bedroom|kitchen|wardrobes|dining|office|seating|interiors|catalogue)\/([a-z0-9-]+)\/$/.exec(pathname);
 if(prodSlash){res.writeHead(308,{Location:'/'+prodSlash[1]+'/'+prodSlash[2]+qs});return res.end()}
 const cleanMatch=/^\/(factory|about|category|product|checkout|customise|admin)$/.exec(pathname);
 const catMatch=/^\/(catalogue|living|bedroom|kitchen|wardrobes|dining|office|seating|interiors)$/.exec(pathname);
 const prodMatch=/^\/(living|bedroom|kitchen|wardrobes|dining|office|seating|interiors|catalogue)\/([a-z0-9-]+)$/.exec(pathname);
 const isCleanHtml=Boolean(cleanMatch||catMatch||prodMatch);
 const mappedReqPath=prodMatch?'/product.html':(catMatch?'/category.html':(cleanMatch?'/'+cleanMatch[1]+'.html':(pathname==='/'?'/index.html':pathname)));
 if(!isCleanHtml&&!/^\/(?:$|\?|catalogue\.json$|[a-z-]+\.(?:css|js)$|(?:store|manglam-logo|newspaper-art|craft-sofa|craft-table|craft-room)\.png$|videos\/|assets\/catalogue\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+\.(?:jpg|jpeg|png|webp)$|assets\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp|ttf)$|SOURCE-CATALOGUE\.pdf$)/.test(req.url)){res.writeHead(404);return res.end('Not found')}

 let file;try{file=path.resolve(root,'.'+decodeURIComponent(mappedReqPath));}catch{res.writeHead(400);return res.end()}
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
};
function logStatus(){
 const sb=getSupabaseConfig(process.env);
 const provider=resolveProvider(process.env);
 const studioOn=!!(provider==='openrouter'?process.env.OPENROUTER_API_KEY:process.env.ANTHROPIC_API_KEY)?.trim();
 const razorOn=!!process.env.RAZORPAY_KEY_ID?.trim()&&!!process.env.RAZORPAY_KEY_SECRET?.trim();
 console.log('Mangalam Furniture http://localhost:3001');
 console.log(`Supabase: ${sb.hasPublic?(sb.hasAdmin?'connected (public + admin)':'connected (public only — add SUPABASE_SECRET_KEY for Admin/Orders)'):'not configured'}`);
 console.log(`Studio AI: ${studioOn?'enabled ('+provider+')':'guided mode (add OPENROUTER_API_KEY or ANTHROPIC_API_KEY in .env)'}`);
 console.log(`Razorpay: ${razorOn?(process.env.RAZORPAY_KEY_ID.startsWith('rzp_test_')?'test mode':'live keys set (CATALOGUE_APPROVED='+(process.env.CATALOGUE_APPROVED==='true')+')'):'disabled (add RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in .env)'}`);
 console.log(`Admin: ${process.env.ADMIN_PASSWORD?.trim()?'configured':'missing ADMIN_PASSWORD in .env'}`);
}
let logged=false;
const onListen=()=>{if(!logged){logged=true;logStatus()}};
const v6=http.createServer(handler);
v6.on('error',err=>{if(!['EADDRNOTAVAIL','EAFNOSUPPORT'].includes(err.code))throw err});
v6.listen(Number(process.env.PORT || 3001),'::1',onListen);
const v4=http.createServer(handler);
v4.listen(Number(process.env.PORT || 3001),'127.0.0.1',onListen);
