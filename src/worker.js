import schema from '../migrations/0001.sql';
const uid=()=>crypto.randomUUID();
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}});
function need(condition,message='Action not available',code=400){
 if(!condition)throw json({error:message},code);
}
function units(v){
 need(/^\d{1,6}(\.\d{1,6})?$/.test(String(v)),'Enter an amount below one million with up to six decimal places.');
 return Math.round(Number(v)*1e6);
}
async function password(pw,salt){
 const enc=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
 const hash=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:100000},key,256);
 return btoa(String.fromCharCode(...new Uint8Array(hash)));
}
async function route(req,env){
 const url=new URL(req.url),path=url.pathname.slice(5);
 const stmt=(s,...args)=>env.DB.prepare(s).bind(...args);
 const first=(...a)=>stmt(...a).first();
 const list=async(...a)=>(await stmt(...a).all()).results;
 const cookie=req.headers.get('Cookie')?.match(/(?:^|;\s*)house=([a-f0-9-]+)/)?.[1]||'';
 const setCookie=(id,ttl=28800)=>({'Set-Cookie':'house='+id+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+ttl});
 const configured=env.OWNER_KEY?.length>=20 && env.PILOT_CODE?.length>=8 && env.PILOT_CODE!==env.OWNER_KEY;
 if(!configured)return json({error:'The owner must configure OWNER_KEY and PILOT_CODE in Cloudflare first.'},503);
 const post=req.method==='POST';
 need(post || req.method==='GET');
 if(post){
  need(req.headers.get('origin')===url.origin && req.headers.get('X-House')==='pilot','Invalid request',403);
  need(Number(req.headers.get('content-length')||Infinity)<4500000,'Use an image under 4 MB.');
 }
 const data=post?await req.formData():null;
 const val=k=>String(data?.get(k)??'').trim();
 if(path==='setup'&&post){
  need(val('key')===env.OWNER_KEY,'Check the owner key.',403);
  await env.DB.exec(schema);
 }
 const ready=await first("SELECT name FROM sqlite_master WHERE type='table' AND name='users'");
 const owner=ready&&await first('SELECT id FROM users WHERE admin=1');
 if(!owner && path==='state')return json({setup:true});
 need(owner || (path==='setup'&&post),'Owner setup required');
 if(post&&['setup','signup','login'].includes(path)){
  const email=val('email').toLowerCase(), pw=String(data.get('password')??'');
  need(email.length<=150 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && pw.length>=12 && pw.length<=128,'Use an email and a password of 12–128 characters.');
  let id=uid();
  if(path==='login'){
   const u=await first('SELECT * FROM users WHERE email=?',email);
   const hash=await password(pw,u?.id||id);
   need(u&&u.password===hash,'Check your login.',403);id=u.id;
  }else{
   need(path==='setup'?!owner:val('code')===env.PILOT_CODE,'Check your pilot invitation.',403);
   need(val('name')&&val('name').length<=42,'Enter a short name.');
   const result=await stmt('INSERT OR IGNORE INTO users(id,name,email,password,admin) VALUES(?,?,?,?,?)',id,val('name'),email,await password(pw,id),Number(path==='setup')).run();
   need(result.meta.changes,'Account already exists.');
  }
  const token=uid();
  await env.DB.batch([stmt('DELETE FROM sessions WHERE expires<? OR id=?',Date.now(),cookie),stmt('INSERT INTO sessions VALUES(?,?,?)',token,id,Date.now()+28800000)]);
  return json({ok:true},200,setCookie(token));
 }
 const user=cookie&&await first('SELECT u.id,u.name,u.admin,u.balance FROM users u JOIN sessions s ON s.owner=u.id WHERE s.id=? AND s.expires>?',cookie,Date.now());
 if(path.startsWith('image/')){
  const id=path.slice(6);
  const row=await first('SELECT * FROM items WHERE id=?',id);
  need(row&&row.kind!=='Withdrawal'&&(user?.admin||row.owner===user?.id||(row.kind==='Art'&&['Sold','Listed'].includes(row.state))),'Unavailable',404);
  const obj=await env.MEDIA.get(row.kind+'/'+id);
  need(obj,'Unavailable',404);
  return new Response(obj.body,{headers:{'Content-Type':obj.httpMetadata.contentType,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Cache-Control':'private,no-store'}});
 }
 const cfg=await first('SELECT * FROM settings');
 if(path==='state'&&!post){
  const works=await list("SELECT i.id,i.amount,i.state,i.title,i.stamp,u.name FROM items i JOIN users u ON u.id=i.owner WHERE kind='Art' AND state IN ('Listed','Sold') ORDER BY stamp DESC LIMIT 100");
  const items=user?await list('SELECT i.*,u.name FROM items i JOIN users u ON u.id=i.owner WHERE i.owner=? OR ?=1 ORDER BY (state=\'Pending\') DESC,stamp DESC LIMIT 150',user.id,user.admin):[];
  const artists=user?.admin?await list('SELECT id,name,email,balance FROM users WHERE admin=0 ORDER BY name LIMIT 200'):[];
  const log=user?await list('SELECT l.*,u.name FROM ledger l JOIN users u ON u.id=l.owner WHERE l.owner=? OR ?=1 ORDER BY l.id DESC LIMIT 60',user.id,user.admin):[];
  return json({works,items,artists,log,cfg,user:user||null});
 }
 need(post&&user,'Sign in again',401);
 if(path==='logout'){
  await stmt('DELETE FROM sessions WHERE id=?',cookie).run();return json({ok:true},200,setCookie('',0));
 }
 if(user.admin){
  if(path==='settings'){
   const mode=val('mode'),fee=units(val('fee'));
   need(/^[A-Z0-9]{2,16}$/.test(val('label'))&&['Percent','Flat'].includes(mode),'Use an uppercase test label.');
   need(mode==='Flat'||(fee<1e8&&fee%10000===0),'Use a percentage below 100 with up to two decimal places.');
   await stmt('UPDATE settings SET label=?,gas=?,mode=?,fee=?',val('label'),units(val('gas')),mode,mode==='Flat'?fee:fee/10000).run();
  }else if(path==='adjust'){
   const amount=units(val('amount'));
   need(amount>0&&val('note')&&val('note').length<=100&&await first('SELECT 1 FROM users WHERE id=? AND admin=0',val('id')));
   await stmt('INSERT INTO ledger(owner,amount,note) VALUES(?,?,?)',val('id'),val('direction')==='Add'?amount:-amount,'Adjustment · '+val('note')).run();
  }else if(path==='review'){
   const item=await first('SELECT * FROM items WHERE id=?',val('id'));
   const next=val('state');
   need(item&&(item.kind==='Art'?['Listed','Sold','Rejected']:['Approved','Rejected']).includes(next));
   const result=await stmt("UPDATE items SET state=?,stamp=CURRENT_TIMESTAMP WHERE id=? AND (state='Pending' OR (state='Listed' AND ?!='Listed'))",next,item.id,next).run();
   need(result.meta.changes,'Already reviewed. Refresh the dashboard.');
  }else need(false);
 }else{
  const kind=path,amount=units(val('amount')),id=uid();
  need(['Art','Deposit','Withdrawal'].includes(kind)&&amount>0);
  let title=val('title'),fee=0;
  if(kind==='Withdrawal'){
   need(['Test bank · Nigeria','Test bank · Ghana','Test ETH wallet'].includes(title));
   fee=cfg.mode==='Flat'?cfg.fee:Math.round(amount*cfg.fee/10000);
   need(fee<amount&&amount<=user.balance&&String(fee)===val('quote'),'Check the amount, fee and available balance.');
  }else{
   if(kind==='Art'){
    need(title&&title.length<=65&&val('rights')==='on'&&val('quote')===String(cfg.gas)&&user.balance>=cfg.gas,'Check the title, rights and test balance.');fee=cfg.gas;
   }else title='TEST-ETH-'+cfg.label+'-VOID';
   const file=data.get('photo');
   need(file instanceof File && file.size<=4000000,'Choose a JPG or PNG under 4 MB.');
   const buf=await file.arrayBuffer(),b=new Uint8Array(buf);
   const type=b[0]===255&&b[1]===216&&b[2]===255?'image/jpeg':b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71?'image/png':null;
   need(type,'Choose a JPG or PNG.');
   await env.MEDIA.put(kind+'/'+id,buf,{httpMetadata:{contentType:type}});
  }
  try{
   const result=await stmt('INSERT INTO items(id,owner,kind,title,amount,fee) SELECT ?,?,?,?,?,? FROM settings WHERE label=? AND gas=? AND mode=? AND fee=?',id,user.id,kind,title,amount,fee,cfg.label,cfg.gas,cfg.mode,cfg.fee).run();
   need(result.meta.changes,'Settings changed. Please reload.');
  }catch(e){if(kind!=='Withdrawal')await env.MEDIA.delete(kind+'/'+id);throw e}
 }
 return json({ok:true});
}
export default {async fetch(req,env){
 try{return await route(req,env)}catch(e){
  if(e instanceof Response)return e;
  console.error(e.message);
  if(String(e).includes('CHECK constraint'))return json({error:'Balance would be outside the test range.'},400);
  return json({error:'Service unavailable. Check D1 and R2 bindings.'},500);
 }
}};
