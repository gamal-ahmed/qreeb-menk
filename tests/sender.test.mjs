import assert from 'node:assert/strict';
import worker from '../sender/index.mjs';
const origin='https://example.test';
let raw;
const env={OWNER_EMAIL:'owner@example.test',BUCKET:{
 async get(){return raw ? {json:async()=>JSON.parse(raw),etag:'version'}:null},
 async put(k,v){raw=v;return {etag:'version'}}
}};
const req=(path,body,admin=false,source=origin)=>worker.fetch(new Request(origin+path,{
 method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,
 headers:{origin:source,'content-type':'application/json',...(admin?{'oai-authenticated-user-id':'example','oai-authenticated-user-email':env.OWNER_EMAIL}:{})}
}),env);
const now=Date.now(), msg={kind:'tip',text:'اختبار',at:now};
assert.equal((await req('/messages',msg)).status,403);
assert.equal((await req('/messages',msg,true,'https://other.test')).status,403);
assert.equal((await req('/messages',{...msg,text:' '.repeat(10)},true)).status,400);
assert.equal((await req('/messages',{...msg,at:now+120000},true)).status,200);
assert.deepEqual(await (await req('/feed')).json(),[]);
assert.equal((await req('/messages',msg,true)).status,200);
const items=await (await req('/feed')).json();
assert.equal(items.length,1);
assert.equal(items[0].text,msg.text);
assert.equal((await req('/messages',msg,true)).status,409);
await req('/messages',{cancel:items[0].id},true);
assert.deepEqual(await (await req('/feed')).json(),[]);
Date.now=()=>now+121000;
assert.equal((await (await req('/feed')).json()).length,1);
Date.now=()=>now+86400000+121000;
assert.deepEqual(await (await req('/feed')).json(),[]);
console.log('Authorization, scheduling, validation, deduplication, cancellation and expiry passed.');
