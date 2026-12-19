const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=__dirname,folder=path.join(root,'private-data');
function config(){const key=process.env.RAZORPAY_KEY_ID||'',secret=process.env.RAZORPAY_KEY_SECRET||'';const test=key.startsWith('rzp_test_');const enabled=!!key&&!!secret&&(test||process.env.CATALOGUE_APPROVED==='true');return {key,secret,test,enabled}}
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
async function read(req){let data='';for await(const part of req){data+=part;if(data.length>20000)throw Error('Request too large')}return JSON.parse(data||'{}')}
async function razor(route,method='GET',body){const c=config();const response=await fetch('https://api.razorpay.com/v1/'+route,{method,headers:{Authorization:'Basic '+Buffer.from(c.key+':'+c.secret).toString('base64'),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)});const data=await response.json();if(!response.ok)throw Error('Payment provider could not complete this request. Please try again.');return data}
function file(id){if(!/^order_[A-Za-z0-9]+$/.test(id))throw Error('Invalid order');return path.join(folder,id+'.json')}
function store(order){fs.mkdirSync(folder,{recursive:true});const filename=file(order.id),temp=filename+'.tmp';fs.writeFileSync(temp,JSON.stringify(order,null,2),{mode:0o600});fs.renameSync(temp,filename)}
module.exports=async(req,res)=>{try{const route=req.url.split('?')[0],c=config();if(route==='/api/payments/config'&&req.method==='GET')return send(res,200,{enabled:c.enabled,testMode:c.test,message:!c.key||!c.secret?'Online payments are being set up. Please check back soon.':!c.enabled?'Online payments will open after the store confirms the catalogue.':c.test?'Razorpay test mode — no real payment will be taken.':'Pay securely with Razorpay.'});
if(req.method!=='POST')return send(res,404,{error:'Not found'});
const origin=req.headers.origin;if(origin&&origin!==`http://${req.headers.host}`&&origin!==`https://${req.headers.host}`)return send(res,403,{error:'Request origin is not allowed'});
if(!c.enabled)return send(res,503,{error:'Razorpay is not configured for payments yet.'});
const body=await read(req);
if(route==='/api/payments/order'){
const catalogue=JSON.parse(fs.readFileSync(path.join(root,'catalogue.json')));if(!Array.isArray(body.items)||!body.items.length||body.items.length>20)throw Error('Your bag is empty or invalid');const seen=new Set();let amount=0;
const items=body.items.map(item=>{const p=catalogue.find(p=>p.id===item.id);if(!p||seen.has(item.id)||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>10)throw Error('Invalid product quantity');seen.add(item.id);amount+=Math.round(p.price*100)*item.quantity;return {id:p.id,name:p.name,quantity:item.quantity,unitAmount:Math.round(p.price*100)}});
const customer=body.customer||{};for(const k of ['name','email','phone','pin','address','city','state']){if(typeof customer[k]!=='string'||!customer[k].trim()||customer[k].length>500)throw Error('Complete your delivery details');customer[k]=customer[k].trim()}
if(!/^[6-9]\d{9}$/.test(customer.phone)||! /^[1-9]\d{5}$/.test(customer.pin)||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email))throw Error('Check your email, mobile number and PIN code');
if(!Number.isSafeInteger(amount)||amount<100)throw Error('Invalid order total');
const order=await razor('orders','POST',{amount,currency:'INR',receipt:'MF-'+crypto.randomUUID().slice(0,28)});store({id:order.id,amount,currency:'INR',items,customer,status:'created',createdAt:new Date().toISOString()});return send(res,200,{id:order.id,amount,currency:'INR',keyId:c.key});
}
if(route==='/api/payments/verify'){
const {razorpay_order_id:id,razorpay_payment_id:paymentId,razorpay_signature:signature}=body;if(!/^pay_[A-Za-z0-9]+$/.test(paymentId||'')||! /^[a-fA-F0-9]{64}$/.test(signature||''))throw Error('Invalid payment response');
const order=JSON.parse(fs.readFileSync(file(id),'utf8'));const expected=crypto.createHmac('sha256',c.secret).update(order.id+'|'+paymentId).digest();if(!crypto.timingSafeEqual(expected,Buffer.from(signature,'hex')))return send(res,400,{error:'Payment verification failed'});
const payment=await razor('payments/'+paymentId);if(payment.order_id!==order.id||payment.amount!==order.amount||payment.currency!=='INR')return send(res,400,{error:'Payment does not match the order'});
order.status=payment.status;order.paymentId=paymentId;order.updatedAt=new Date().toISOString();store(order);return send(res,200,{paid:payment.status==='captured',orderId:order.id,status:payment.status});
}return send(res,404,{error:'Not found'});
}catch(error){const safe=['Your bag','Invalid','Complete','Check your','Payment provider'].some(s=>error.message.startsWith(s));return send(res,400,{error:safe?error.message:'Unable to process this request. Please try again.'})}};
