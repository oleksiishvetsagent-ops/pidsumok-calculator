import assert from 'node:assert/strict';
import {extractRate,validateStored} from './update-rate.mjs';

const now=new Date('2026-12-06T12:00:00Z');
const post=(id,day,text)=>`<div class="tgme_widget_message" data-post="AVA_WEB3/${id}"><div class="tgme_widget_message_text">${text}</div><time datetime="2026-12-${day}T07:45:22+00:00"></time></div>`;
const old=post(2817,'03','<b>Курси</b><br>USD 💵 45,00 /45,35 UAH');
const latest=post(2818,'04','<b>Курси</b><br>USD 💵 45,05 /45,30 UAH<br>EUR 49,20 /49,50 UAH');
const unrelated=post(2819,'05','USDT 46,00 /46,50 UAH');
const crossed=post(2820,'05','USD 46,50 /46,00 UAH');
const future=post(2821,'09','USD 46,00 /46,50 UAH');
const rate=extractRate(latest+old+unrelated+crossed+future,now);
assert.deepEqual(validateStored(rate),{
 source:'ava-telegram',sourceUrl:'https://t.me/AVA_WEB3/2818',
 rate:45.05,publishedAt:'2026-12-04T07:45:22.000Z'
});
assert.throws(()=>extractRate(unrelated+crossed+future,now));
assert.throws(()=>validateStored({...rate,source:'garant-calculator'}));
console.log('Passed AVA buy rate, latest eligible post and publication time.');
