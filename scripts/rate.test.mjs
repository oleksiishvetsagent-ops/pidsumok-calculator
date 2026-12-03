import assert from 'node:assert/strict';
import {extractRate,validateStored} from './update-rate.mjs';

const now=new Date('2026-12-03T22:30:00Z');
const html=`<input id="calculatorValueIn"/>
<span class="calculator-input__currency-code test">USD</span>
<input id="calculatorValueOut"/>
<span class="calculator-input__currency-code test">UAH</span>
<div class="calculator__note__exchange_rate test"><!--[1-->1$ = 44.77₴<!--]--></div>
<div>Графік: 1 USD = 45.10 UAH</div>`;
const quote=extractRate(html,now);
assert.equal(quote.rate,44.77);
assert.equal(quote.rateDate,'2026-12-04');
assert.equal(validateStored(quote).source,'garant-calculator');
assert.equal(extractRate(html.replace('44.77','44,77'),now).rate,44.77);
for(const bad of ['',html.replace('>USD<','>EUR<'),html.replace('>UAH<','>USD<'),html.replace('44.77','0')]){
 assert.throws(()=>extractRate(bad,now));
}
assert.throws(()=>validateStored({...quote,source:'garant-graph'}));
console.log('Passed Garant calculator quote extraction and source validation.');
