const fs = require('node:fs');
const path = require('node:path');
const { sendJson } = require('./supabase');
module.exports = async (req,res) => {
 if(!['GET','HEAD'].includes(req.method)) return sendJson(res,405,{error:'Method not allowed'});
 try {return sendJson(res,200,JSON.parse(fs.readFileSync(path.join(__dirname,'..','catalogue.json'),'utf8')));} catch {return sendJson(res,500,{error:'Unable to load catalogue'});}
};
