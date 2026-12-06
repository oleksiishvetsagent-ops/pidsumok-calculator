import {writeFile,readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

export const sourceUrl='https://t.me/s/AVA_WEB3';

export function extractRate(html,now=new Date()){
 const posts=html.split(/<div\b[^>]*\bdata-post="AVA_WEB3\/(\d+)"[^>]*>/i);
 let latest;
 for(let i=1;i<posts.length;i+=2){
  const id=Number(posts[i]);
  const post=posts[i+1];
  const message=post.match(/<div\b[^>]*class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1];
  const publishedAt=Date.parse(post.match(/<time\b[^>]*\bdatetime="([^"]+)"/i)?.[1]);
  if(!message||!Number.isFinite(publishedAt)||publishedAt>now.getTime())continue;

  const text=message.replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&nbsp;|&#160;/gi,' ');
  const quote=text.match(/^\s*USD\s*(?:💵\s*)?(\d{1,4}[.,]\d{1,2})\s*\/\s*(\d{1,4}[.,]\d{1,2})\s*(?:UAH|₴|грн)\s*$/imu);
  if(!quote)continue;
  const buy=Number(quote[1].replace(',','.'));
  const sale=Number(quote[2].replace(',','.'));
  if(!(buy>0&&sale>=buy&&sale<10000))continue;
  if(!latest||publishedAt>latest.publishedAt||(publishedAt===latest.publishedAt&&id>latest.id)){
   latest={id,buy,publishedAt};
  }
 }
 if(!latest)throw Error('No valid AVA Exchange USD/UAH quote');
 return {
  source:'ava-telegram',
  sourceUrl:'https://t.me/AVA_WEB3/'+latest.id,
  rate:latest.buy,
  publishedAt:new Date(latest.publishedAt).toISOString()
 };
}

export function validateStored(data){
 if(data?.source!=='ava-telegram'||!Number.isFinite(data.rate)||!(data.rate>0&&data.rate<10000)||
    !Number.isFinite(Date.parse(data.publishedAt))||!/^https:\/\/t\.me\/AVA_WEB3\/\d+$/.test(data.sourceUrl)){
  throw Error('Invalid stored AVA rate');
 }
 return data;
}

async function main(){
 let lastError;
 for(let i=0;i<3;i++){
  try{
   const response=await fetch(sourceUrl,{signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw Error('HTTP '+response.status);
   const rate=extractRate(await response.text());
   await writeFile('rate.json',JSON.stringify(rate,null,2)+'\n');
   console.log('AVA Exchange USD buy rate: '+rate.rate+' from '+rate.sourceUrl);
   return;
  }catch(e){
   lastError=e;
   if(i<2)await new Promise(resolve=>setTimeout(resolve,2000));
  }
 }
 try{
  const response=await fetch('https://oleksiishvetsagent-ops.github.io/pidsumok-calculator/rate.json',{signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('No previous deployment');
  const old=validateStored(await response.json());
  await writeFile('rate.json',JSON.stringify(old,null,2)+'\n');
  console.warn('::warning::AVA unavailable; preserving the last AVA quote and publication time.');
 }catch{
  const old=validateStored(JSON.parse(await readFile('rate.json','utf8')));
  console.warn('::warning::Using bundled AVA quote from '+old.publishedAt+'. '+lastError.message);
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
