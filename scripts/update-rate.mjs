import {writeFile,readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export const sourceUrl='https://garant.money/uk-UA/currency_rates/USD-UAH-kyiv';
const kyivDate=date=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);

export function extractRate(html,now=new Date()){
 const inputIndex=html.indexOf('id="calculatorValueIn"');
 const outputIndex=html.indexOf('id="calculatorValueOut"',inputIndex);
 const rateIndex=html.indexOf('class="calculator__note__exchange_rate',outputIndex);
 if(inputIndex<0||outputIndex<0||rateIndex<0)throw Error('Garant calculator markup not found');

 const hasCurrency=(markup,code)=>new RegExp('class="calculator-input__currency-code[^"]*">\\s*'+code+'\\s*</span>').test(markup);
 if(!hasCurrency(html.slice(inputIndex,outputIndex),'USD')||!hasCurrency(html.slice(outputIndex,rateIndex),'UAH'))throw Error('Garant calculator is not set to USD → UAH');

 const markup=html.slice(rateIndex,html.indexOf('</div>',rateIndex)).replace(/<!--[^]*?-->/g,'');
 const quote=markup.match(/>\s*1\s*\$\s*=\s*(\d+(?:[.,]\d{1,2})?)\s*₴\s*$/);
 const rate=Number(quote?.[1].replace(',','.'));
 if(!(rate>0&&rate<10000))throw Error('Invalid Garant calculator quote');
 return {source:'garant-calculator',sourceUrl,rate,rateDate:kyivDate(now),fetchedAt:now.toISOString()};
}
export function validateStored(data){
 if(data?.source!=='garant-calculator'||!Number.isFinite(data.rate)||!(data.rate>0&&data.rate<10000)||!Number.isFinite(Date.parse(data.fetchedAt))||!/^\d{4}-\d{2}-\d{2}$/.test(data.rateDate||''))throw Error('Invalid stored Garant rate');
 return data;
}
async function main(){
 let lastError;
 for(let i=0;i<3;i++){
  try{
   const response=await fetch(sourceUrl,{signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw Error('HTTP '+response.status);
   const rate=extractRate(await response.text());await writeFile('rate.json',JSON.stringify(rate,null,2)+'\n');console.log('Updated Garant USD→UAH calculator rate: '+rate.rate);return;
  }catch(e){lastError=e;if(i<2)await new Promise(r=>setTimeout(r,2000));}
 }
 try{
  const response=await fetch('https://oleksiishvetsagent-ops.github.io/pidsumok-calculator/rate.json',{signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('No previous deployment');
  const old=validateStored(await response.json());await writeFile('rate.json',JSON.stringify(old,null,2)+'\n');console.warn('::warning::Garant unavailable; preserving the last Garant rate and its timestamp.');
 }catch{
  const old=validateStored(JSON.parse(await readFile('rate.json','utf8')));console.warn('::warning::Using bundled Garant rate from '+old.fetchedAt+'. '+lastError.message);
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
