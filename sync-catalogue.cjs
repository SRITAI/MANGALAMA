// catalogue.json is the editable source of truth for product entries.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname,'catalogue-data.js');
const categories = fs.readFileSync(file,'utf8').split('\n')[0];
const products = JSON.parse(fs.readFileSync(path.join(__dirname,'catalogue.json'),'utf8'));
if(new Set(products.map(p=>p.id)).size !== products.length) throw Error('Duplicate product ID');
fs.writeFileSync(file,categories+'\nwindow.MANGALAM_PRODUCTS = '+JSON.stringify(products)+';\n');
console.log(`Synced ${products.length} entries.`);
