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

const parents=new Map();
const privateEnv={...env,BUCKET:{
 async put(k,v){parents.set(k,v)},
 async get(k){return parents.has(k)?{json:async()=>JSON.parse(parents.get(k))}:null},
 async delete(k){parents.delete(k)},
 async list({prefix}){return {objects:[...parents.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))}}
}};
const device='f'.repeat(64);
const send=(fields,extra={})=>{
 const body=JSON.stringify({device,...fields});
 return worker.fetch(new Request(origin+'/parent',{method:'POST',body,headers:{
   'content-type':'application/json','content-length':String(Buffer.byteLength(body)),...extra}}),privateEnv);
};
const list=(email='')=>worker.fetch(new Request(origin+'/parents',{headers:email?{
 'oai-authenticated-user-id':'test','oai-authenticated-user-email':email}:{}}),privateEnv);
assert.equal((await list()).status,403);
assert.equal((await list('else@example.test')).status,403);
for(const name of ['   ','<script>','a'.repeat(61),'01234567890',null])
 assert.equal((await send({name})).status,400);
assert.equal((await send({name:'سارة'},{origin:'https://other.test'})).status,403);
assert.equal((await send({name:'سارة',device:'bad'})).status,400);
for(const name of ['سارة','سارة',' مُحمّد  جمال '])
 assert.deepEqual(await (await send({name})).json(),{saved:true});
assert.equal(parents.size,1);
assert.ok(![...parents.keys()][0].includes(device));
assert.deepEqual((await (await list(env.OWNER_EMAIL)).json()).names,['مُحمّد جمال']);
assert.deepEqual(await (await worker.fetch(new Request(origin+'/feed'),privateEnv)).json(),[]);
await send({remove:true,device:'a'.repeat(64)});
assert.equal(parents.size,1);
assert.deepEqual(await (await send({remove:true})).json(),{removed:true});
assert.equal(parents.size,0);
console.log('Name validation, private listing, feed separation, retry, edit and removal passed.');
