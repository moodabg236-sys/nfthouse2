import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
const key=randomUUID(),code=randomUUID();
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:readFileSync('src/worker.js','utf8').replace(/^import .*;/,'const schema='+JSON.stringify(readFileSync('migrations/0001.sql','utf8'))+';'),d1Databases:['DB'],r2Buckets:['MEDIA'],bindings:{OWNER_KEY:key,PILOT_CODE:code},compatibilityDate:'2026-08-01'}));
const base='https://test.example';
function client(){
 let cookie='';
 return async (path,data,status=200)=>{
 const headers={cookie,origin:base,'X-House':'pilot'};
 let body;
 if(data){body=new FormData();for(const [k,v] of Object.entries(data))body.append(k,v)}
 if(body){const r=new Response(body);headers['content-type']=r.headers.get('content-type');body=new Uint8Array(await r.arrayBuffer())}
 const res=await mf.dispatchFetch(base+'/api/'+path,{headers,method:data?'POST':'GET',body});
 if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];
 if(res.status!==status)throw Error(path+' '+res.status+' '+(await res.text()).slice(0,200));
 return res.headers.get('Content-Type').includes('json')?res.json():res.arrayBuffer();
 }
}
try{
 const a=client(),b=client(),g=client();
 const password=randomUUID(),photo=new File([readFileSync('public/sample.jpg')],'sample.jpg',{type:'image/jpeg'});
 await a('setup',{name:'owner',email:'admin@example.com',password,key});
 await b('signup',{name:'artist',email:'artist@example.com',password,code});
 await b('Deposit',{photo,amount:1});
 const id=(await a('state')).items[0].id;
 await g('image/'+id,null,404);
 await a('image/'+id);
 await b('review',{id,state:'Approved'},400);
 await a('review',{id,state:'Approved'});
 await a('review',{id,state:'Approved'},400);
 assert.equal((await b('state')).user.balance,1000000);
 await b('Art',{photo,amount:3.5,title:'Pilot',rights:'on',quote:2000});
 const art=(await a('state')).items.find(i=>i.kind==='Art').id;
 await g('image/'+art,null,404);
 await a('review',{id:art,state:'Sold'});
 await a('review',{id:art,state:'Sold'},400);
 await g('image/'+art);
 assert.equal((await b('state')).user.balance,4498000);
 await b('Withdrawal',{amount:1,title:'Test ETH wallet',quote:20000});
 const w=(await a('state')).items.find(i=>i.kind==='Withdrawal').id;
 assert.equal((await b('state')).user.balance,3498000);
 await a('review',{id:w,state:'Rejected'});
 assert.equal((await b('state')).user.balance,4498000);
 console.log('Passed account, access, deposit, sale, duplicate review, withdrawal and refund checks.');
}finally{await mf.dispose()}
