const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=__dirname,privateRoot=path.join(root,'private-data'),catalogueFile=path.join(root,'catalogue.json');
const sessions=new Map(),attempts=new Map();
const send=(res,status,data,headers={})=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});res.end(JSON.stringify(data))};
const read=async req=>{let chunks=[],size=0;for await(const chunk of req){size+=chunk.length;if(size>100000)throw Error('Request too large');chunks.push(chunk)}return JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}')};
const write=(file,data)=>{fs.mkdirSync(path.dirname(file),{recursive:true});const temp=file+'.'+crypto.randomUUID()+'.tmp';fs.writeFileSync(temp,JSON.stringify(data,null,2),{mode:0o600});fs.renameSync(temp,file)};
const session=req=>{const token=/(?:^|;\s*)mf_admin=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];const record=sessions.get(token);if(!record)return null;if(record.expires<Date.now()){sessions.delete(token);return null}record.expires=Date.now()+8*3600000;return {token,...record}};
const secretEqual=(a,b)=>{const left=crypto.createHash('sha256').update(String(a)).digest(),right=crypto.createHash('sha256').update(String(b)).digest();return crypto.timingSafeEqual(left,right)};
const clean=(value,max=2000)=>typeof value==='string'?value.trim().slice(0,max):'';
const listFiles=folder=>fs.existsSync(folder)?fs.readdirSync(folder,{withFileTypes:true}).filter(x=>x.isFile()&&x.name.endsWith('.json')).map(x=>path.join(folder,x.name)):[];
const listBriefs=()=>{const folder=path.join(privateRoot,'custom-briefs');if(!fs.existsSync(folder))return [];return fs.readdirSync(folder,{withFileTypes:true}).filter(x=>x.isDirectory()&&/^[a-f0-9-]{36}$/i.test(x.name)).flatMap(x=>{try{const file=path.join(folder,x.name,'brief.json');return [{...JSON.parse(fs.readFileSync(file,'utf8')),id:x.name,source:'custom',images:undefined}]}catch{return []}})};
const listManual=()=>listFiles(path.join(privateRoot,'crm-leads')).flatMap(f=>{try{return [JSON.parse(fs.readFileSync(f,'utf8'))]}catch{return []}});
const listOrders=()=>listFiles(privateRoot).filter(f=>/^order_[A-Za-z0-9]+\.json$/.test(path.basename(f))).flatMap(f=>{try{return [JSON.parse(fs.readFileSync(f,'utf8'))]}catch{return []}});
const statusValues=['new','contacted','qualified','quoted','won','lost','awaiting-review'];
module.exports=async(req,res)=>{try{
 const route=new URL(req.url,'http://localhost').pathname,ip=req.socket.remoteAddress||'local';
 if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`)return send(res,403,{error:'Origin not allowed'});
 if(route==='/api/admin/login'&&req.method==='POST'){
  if(!process.env.ADMIN_PASSWORD)return send(res,503,{error:'Admin password is not configured'});
  const history=attempts.get(ip)||{count:0,until:0};if(history.until>Date.now())return send(res,429,{error:'Too many attempts. Try again later.'});
  const body=await read(req);if(!secretEqual(body.password||'',process.env.ADMIN_PASSWORD)){history.count++;if(history.count>=5){history.count=0;history.until=Date.now()+15*60000}attempts.set(ip,history);return send(res,401,{error:'Incorrect password'})}
  attempts.delete(ip);const token=crypto.randomBytes(32).toString('hex'),csrf=crypto.randomBytes(24).toString('hex');sessions.set(token,{csrf,expires:Date.now()+8*3600000});return send(res,200,{ok:true,csrf},{'Set-Cookie':`mf_admin=${token}; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=28800`});
 }
 const auth=session(req);if(!auth)return send(res,401,{error:'Sign in to continue'});
 if(route==='/api/admin/session'&&req.method==='GET')return send(res,200,{ok:true,csrf:auth.csrf});
 if(req.method!=='GET'&&req.headers['x-admin-csrf']!==auth.csrf)return send(res,403,{error:'Security check failed'});
 if(route==='/api/admin/logout'&&req.method==='POST'){sessions.delete(auth.token);return send(res,200,{ok:true},{'Set-Cookie':'mf_admin=; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=0'})}
 if(route==='/api/admin/dashboard'&&req.method==='GET'){const products=JSON.parse(fs.readFileSync(catalogueFile));const leads=[...listBriefs(),...listManual()],orders=listOrders();return send(res,200,{products:products.length,leads:leads.length,newLeads:leads.filter(l=>['new','awaiting-review'].includes(l.status)).length,orders:orders.length,paidOrders:orders.filter(o=>o.status==='captured').length})}
 if(route==='/api/admin/products'&&req.method==='GET')return send(res,200,JSON.parse(fs.readFileSync(catalogueFile)));
 if(route==='/api/admin/products'&&['POST','PUT','DELETE'].includes(req.method)){
  const products=JSON.parse(fs.readFileSync(catalogueFile)),body=await read(req),id=Number(body.id),index=products.findIndex(p=>p.id===id);
  if(req.method==='DELETE'){if(index<0)return send(res,404,{error:'Product not found'});const removed=products.splice(index,1)[0];write(catalogueFile,products);syncStorefront(products);return send(res,200,{ok:true,removed:removed.name})}
  const item=body.product||{};const name=clean(item.name,100),category=clean(item.category,30),type=clean(item.type,100),description=clean(item.description,1000),size=clean(item.size,300),tag=clean(item.tag,100),price=Number(item.price);const imageIds=(Array.isArray(item.images)?item.images:[]).map(x=>clean(x,100)).filter(x=>/^photo-[0-9]+-[a-zA-Z0-9]+$/.test(x)).slice(0,3);
  if(!name||!['Living','Bedroom','Dining','Workspace'].includes(category)||!type||!Number.isSafeInteger(price)||price<1||price>10000000||imageIds.length<1)return send(res,400,{error:'Complete name, category, type, price and a valid Unsplash photo ID'});
  const result={id:req.method==='PUT'?id:Math.max(0,...products.map(p=>p.id))+1,name,category,type,price,image:imageIds[0],tag,description,size,images:imageIds.map((image,i)=>({image,label:['Design reference','Style inspiration','Room inspiration'][i]}))};
  if(req.method==='PUT'){if(index<0)return send(res,404,{error:'Product not found'});products[index]=result}else products.push(result);
  write(catalogueFile,products);syncStorefront(products);return send(res,200,result)
 }
 if(route==='/api/admin/leads'&&req.method==='GET')return send(res,200,[...listBriefs(),...listManual()].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))));
 if(route==='/api/admin/leads'&&req.method==='POST'){const body=await read(req),name=clean(body.name,100),phone=clean(body.phone,20);if(!name||!phone)return send(res,400,{error:'Name and phone are required'});const id=crypto.randomUUID(),lead={id,source:'manual',reference:'MF-LEAD-'+id.slice(0,8).toUpperCase(),createdAt:new Date().toISOString(),status:'new',customer:{name,phone,email:clean(body.email,150)},requirements:{furniture:clean(body.interest,500)},notes:clean(body.notes,2000)};write(path.join(privateRoot,'crm-leads',id+'.json'),lead);return send(res,201,lead)}
 if(route==='/api/admin/lead'&&req.method==='PATCH'){const body=await read(req),id=clean(body.id,50),source=body.source;if(!/^[a-f0-9-]{36}$/i.test(id)||!['custom','manual'].includes(source)||!statusValues.includes(body.status))return send(res,400,{error:'Invalid lead update'});const file=source==='custom'?path.join(privateRoot,'custom-briefs',id,'brief.json'):path.join(privateRoot,'crm-leads',id+'.json');if(!fs.existsSync(file))return send(res,404,{error:'Lead not found'});const lead=JSON.parse(fs.readFileSync(file,'utf8'));lead.status=body.status;lead.notes=clean(body.notes,3000);lead.updatedAt=new Date().toISOString();write(file,lead);return send(res,200,{ok:true})}
 if(route==='/api/admin/orders'&&req.method==='GET')return send(res,200,listOrders().sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))));
 return send(res,404,{error:'Not found'});
 }catch(error){return send(res,400,{error:error.message==='Request too large'?error.message:'Could not complete request'})}};
function syncStorefront(products){const file=path.join(root,'app.js'),source=fs.readFileSync(file,'utf8');const next=source.replace(/const products=\[[\s\S]*?\];/,`const products=${JSON.stringify(products)};`);if(next===source)throw Error('Storefront catalogue could not sync');fs.writeFileSync(file,next)}
