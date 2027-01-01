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
const ethAddress=v=>/^0x[0-9a-fA-F]{40}$/.test(v);
const houseId=v=>/^HOUSE-[A-Z0-9-]{3,24}$/.test(v);
const imageType=b=>b[0]===255&&b[1]===216&&b[2]===255?'image/jpeg':b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71?'image/png':null;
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
 const post=req.method==='POST';
 need(post || req.method==='GET');
 if(post){
  need(req.headers.get('origin')===url.origin && req.headers.get('X-House')==='pilot','Invalid request',403);
  need(Number(req.headers.get('content-length')||Infinity)<4500000,'Use an image under 4 MB.');
 }
 const data=post?await req.formData():null;
 const val=k=>String(data?.get(k)??'').trim();
 if(path==='setup'&&post){
  need(env.OWNER_KEY?.length>=20&&val('key')===env.OWNER_KEY,'Check the owner key.',403);
  await env.DB.exec(schema);
 }
 const ready=await first("SELECT name FROM sqlite_master WHERE type='table' AND name='users'");
 const owner=ready&&await first('SELECT id FROM users WHERE admin=1');
 if(!owner && path==='state')return json({setup:true,keyReady:env.OWNER_KEY?.length>=20});
 need(owner || (path==='setup'&&post),'Owner setup required');
 if(!await first("SELECT name FROM sqlite_master WHERE type='table' AND name='house_controls'")){
  await env.DB.batch([
   stmt('CREATE TABLE IF NOT EXISTS wallets(owner TEXT PRIMARY KEY REFERENCES users(id),address TEXT UNIQUE)'),
   stmt('CREATE TABLE IF NOT EXISTS suspended(owner TEXT PRIMARY KEY REFERENCES users(id))'),
   stmt('CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,action TEXT,stamp TEXT DEFAULT CURRENT_TIMESTAMP)'),
   stmt('CREATE TABLE IF NOT EXISTS house_controls(id INTEGER PRIMARY KEY,paused INTEGER DEFAULT 0)'),
   stmt('INSERT OR IGNORE INTO house_controls(id) VALUES(1)')
  ]);
 }
 if(!await first("SELECT 1 FROM sqlite_master WHERE type='table' AND name='pricing'")){
  await env.DB.batch([
   stmt("CREATE TABLE IF NOT EXISTS pricing(id INTEGER PRIMARY KEY,cents INTEGER NOT NULL,network TEXT NOT NULL,address TEXT NOT NULL)"),
   stmt("INSERT OR IGNORE INTO pricing VALUES(1,100,'Ethereum','HOUSE-0427')")
  ]);
 }
 if(!await first("SELECT 1 FROM pragma_table_info('pricing') WHERE name='qr'")){
  await stmt('ALTER TABLE pricing ADD COLUMN qr INTEGER DEFAULT 0').run();
 }
 const pricing=await first('SELECT cents,network,address,qr FROM pricing WHERE id=1');
 if(['House Ethereum mock','House Sepolia mock'].includes(pricing.network)){
  await stmt('UPDATE pricing SET network=? WHERE network=?',pricing.network.split(' ')[1],pricing.network).run();
  pricing.network=pricing.network.split(' ')[1];
 }
 if(pricing.network==='House internal'){
  await stmt("UPDATE pricing SET network='Ethereum' WHERE id=1").run();
  pricing.network='Ethereum';
 }
 const {paused}=await first('SELECT paused FROM house_controls WHERE id=1');
 const audit=text=>stmt('INSERT INTO audit(action) VALUES(?)',text);
 // Existing records use email as the login ID. New records store a unique username there.
 if(post&&['setup','signup','login','admin-login'].includes(path)){
  const login=val('username').toLowerCase(), pw=String(data.get('password')??'');
  need(login.length<=150 && pw.length>=12 && pw.length<=128,'Use a password of 12–128 characters.');
  let id=uid();
  if(path.endsWith('login')){
   const u=await first('SELECT * FROM users WHERE email=? AND NOT EXISTS (SELECT 1 FROM suspended WHERE owner=users.id)',login);
   const hash=await password(pw,u?.id||id);
   need(u&&u.password===hash&&u.admin===Number(path==='admin-login'),'Check your login and account access.',403);id=u.id;
  }else{
   need(path==='setup'?!owner:!paused,'Registration is closed.',403);
   need(/^[a-z0-9_]{3,30}$/.test(login),'Choose 3–30 letters, numbers or underscores.');
   need(pw===data.get('confirm'),'Passwords do not match.');
   need(val('name')&&val('name').length<=70,'Enter your full name.');
   const result=await stmt('INSERT OR IGNORE INTO users(id,name,email,password,admin) SELECT ?,?,?,?,? FROM house_controls WHERE id=1 AND (paused=0 OR ?=1)',id,val('name'),login,await password(pw,id),Number(path==='setup'),Number(path==='setup')).run();
   need(result.meta.changes,'Username unavailable or registration closed.');
  }
  const token=uid();
  await env.DB.batch([stmt('DELETE FROM sessions WHERE expires<? OR id=?',Date.now(),cookie),stmt('INSERT INTO sessions VALUES(?,?,?)',token,id,Date.now()+28800000)]);
  return json({ok:true},200,setCookie(token));
 }
 const user=cookie&&await first('SELECT u.id,u.name,u.admin,u.balance FROM users u JOIN sessions s ON s.owner=u.id WHERE s.id=? AND s.expires>? AND NOT EXISTS (SELECT 1 FROM suspended WHERE owner=u.id)',cookie,Date.now());
 if(user&&!user.admin)user.address=pricing.address;
 if(path.startsWith('image/')){
  const id=path.slice(6);
  const row=await first('SELECT * FROM items WHERE id=?',id);
  need(row&&row.kind!=='Withdrawal'&&(user?.admin||row.owner===user?.id||(row.kind==='Art'&&['Sold','Listed'].includes(row.state))),'Unavailable',404);
  const obj=await env.MEDIA.get(row.kind+'/'+id);
  need(obj,'Unavailable',404);
  return new Response(obj.body,{headers:{'Content-Type':obj.httpMetadata.contentType,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Cache-Control':'private,no-store'}});
 }
 if(path==='deposit-qr'){
  need(pricing.qr,'Unavailable',404);
  const obj=await env.MEDIA.get('QR/deposit');
  need(obj,'Unavailable',404);
  return new Response(obj.body,{headers:{'Content-Type':obj.httpMetadata.contentType,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Cache-Control':'private,no-store'}});
 }
 const cfg={...await first('SELECT * FROM settings'),...pricing};
 if(path==='state'&&!post){
  if(user&&!user.admin)user.stats=await first("SELECT COALESCE(SUM(CASE WHEN kind='Deposit' AND state='Pending' THEN amount END),0) AS deposits,COALESCE(SUM(CASE WHEN kind='Withdrawal' AND state='Pending' THEN amount END),0) AS held,COALESCE(SUM(CASE WHEN kind='Art' AND state='Sold' THEN amount END),0) AS earnings FROM items WHERE owner=?",user.id);
  const works=await list("SELECT i.id,i.amount,i.state,i.title,i.stamp,CASE WHEN instr(u.email,'@') THEN u.name ELSE u.email END AS name FROM items i JOIN users u ON u.id=i.owner WHERE kind='Art' AND state IN ('Listed','Sold') ORDER BY stamp DESC LIMIT 100");
  const items=user?await list('SELECT i.*,u.name FROM items i JOIN users u ON u.id=i.owner WHERE i.owner=? OR ?=1 ORDER BY (state=\'Pending\') DESC,stamp DESC LIMIT 500',user.id,user.admin):[];
  const artists=user?.admin?await list('SELECT id,name,email AS username,(SELECT address FROM pricing WHERE id=1) AS address,balance,EXISTS(SELECT 1 FROM suspended WHERE owner=users.id) AS blocked FROM users WHERE admin=0 ORDER BY name'):[];
  const log=user?await list('SELECT l.*,u.name FROM ledger l JOIN users u ON u.id=l.owner WHERE l.owner=? OR ?=1 ORDER BY l.id DESC LIMIT 500',user.id,user.admin):[];
  const actions=user?.admin?await list('SELECT * FROM audit ORDER BY id DESC LIMIT 200'):[];
  const totals=user?.admin?await first("SELECT COUNT(*) AS requests, SUM(state='Pending') AS pending, SUM(CASE WHEN state='Sold' THEN amount ELSE 0 END) AS sales FROM items"):null;
  return json({actions,totals,paused,works,items,artists,log,cfg,user:user||null});
 }
 need(post&&user,'Sign in again',401);
 if(path==='logout'){
  await stmt('DELETE FROM sessions WHERE id=?',cookie).run();return json({ok:true},200,setCookie('',0));
 }
 if(user.admin){
  if(path==='access'){
   const artist=await first('SELECT id,email FROM users WHERE id=? AND admin=0',val('id'));
   need(artist&&['Suspend','Restore'].includes(val('action')));
   const block=val('action')==='Suspend';
   await env.DB.batch([stmt(block?'INSERT OR IGNORE INTO suspended VALUES(?)':'DELETE FROM suspended WHERE owner=?',artist.id),stmt('DELETE FROM sessions WHERE owner=?',artist.id),audit(val('action')+' · '+artist.email)]);
  }else if(path==='settings'){
   const rate=val('rate')||String(pricing.cents/100);
   const network=val('network')||pricing.network,address=val('address')||pricing.address;
   need(/^[0-9]{1,5}(\.[0-9]{1,2})?$/.test(rate)&&Number(rate)>0,'Enter a USD value between 0.01 and 99999.99.');
   need(ethAddress(address)||houseId(address),'Enter an Ethereum address starting with 0x followed by 40 hex characters.');
   need(/^[A-Za-z0-9][A-Za-z0-9 -]{0,29}$/.test(network),'Use up to 30 letters, digits, spaces or hyphens for the network.');
   const mode=val('mode'),fee=units(val('fee'));
   need(/^[A-Z0-9]{2,16}$/.test(val('label'))&&['Percent','Flat'].includes(mode),'Use an uppercase reference.');
   need(mode==='Flat'||(fee<1e8&&fee%10000===0),'Use a percentage below 100 with up to two decimal places.');
   const qrFile=data.get('qr');
   let qr=pricing.qr?1:0;
   if(qrFile instanceof File && qrFile.size){
    need(qrFile.size<=4000000,'Choose a JPG or PNG under 4 MB.');
    const buf=await qrFile.arrayBuffer(),b=new Uint8Array(buf);
    const type=imageType(b);
    need(type,'Choose a JPG or PNG.');
    await env.MEDIA.put('QR/deposit',buf,{httpMetadata:{contentType:type}});
    qr=1;
   }
   await env.DB.batch([stmt('UPDATE settings SET label=?,gas=?,mode=?,fee=?',val('label'),units(val('gas')),mode,mode==='Flat'?fee:fee/10000),
    stmt('UPDATE house_controls SET paused=? WHERE id=1',Number(val('paused')==='on')),
    stmt('UPDATE pricing SET cents=?,network=?,address=?,qr=? WHERE id=1',Math.round(Number(rate)*100),network,address,qr),
    audit('Settings · USD '+rate+' per credit · '+network+' · '+address+' · listing '+val('gas')+' · '+mode+' '+val('fee')+' · signup '+(val('paused')==='on'?'closed':'open'))]);
  }else if(path==='adjust'){
   const amount=units(val('amount'));
   need(['Add','Remove'].includes(val('direction'))&&amount>0&&val('note')&&val('note').length<=100&&await first('SELECT 1 FROM users WHERE id=? AND admin=0',val('id')));
   await env.DB.batch([stmt('INSERT INTO ledger(owner,amount,note) VALUES(?,?,?)',val('id'),val('direction')==='Add'?amount:-amount,'Adjustment · '+val('note')),audit(val('direction')+' '+val('amount')+' · '+val('id')+' · '+val('note'))]);
  }else if(path==='review'){
   const item=await first('SELECT * FROM items WHERE id=?',val('id'));
   const next=val('state');
   need(item&&(item.kind==='Art'?['Listed','Sold','Rejected']:['Approved','Rejected']).includes(next));
   const [result]=await env.DB.batch([stmt("UPDATE items SET state=?,stamp=CURRENT_TIMESTAMP WHERE id=? AND (state='Pending' OR (state='Listed' AND ?!='Listed'))",next,item.id,next),stmt('INSERT INTO audit(action) SELECT ? WHERE changes()>0',next+' · '+item.kind+' · '+item.title+' · '+item.id)]);
   need(result.meta.changes,'Already reviewed. Refresh the dashboard.');
  }else need(false);
 }else{
  if(path==='wallet'){
   // Older clients still call this route. All artists now use the shared deposit address.
   return json({ok:true});
  }
  if(data.has('cents'))need(val('cents')===String(pricing.cents),'Credit rate changed. Refresh before continuing.');
  const kind=path,amount=units(val('amount')),id=uid();
  need(['Art','Deposit','Withdrawal'].includes(kind)&&amount>0);
  let title=val('title'),fee=0;
  if(kind==='Withdrawal'){
   need(['Virtual bank · Nigeria','Virtual bank · Ghana','Virtual ETH wallet'].includes(title));
   fee=cfg.mode==='Flat'?cfg.fee:Math.round(amount*cfg.fee/10000);
   need(fee<amount&&amount<=user.balance&&String(fee)===val('quote'),'Check the amount, fee and available balance.');
  }else if(kind==='Deposit'&&!data.get('photo')){
   need(user.address&&user.address===val('address'),'Refresh to get the current wallet address.');
   title=user.address;
  }else{
   if(kind==='Art'){
    need(title&&title.length<=65&&val('rights')==='on'&&val('quote')===String(cfg.gas)&&user.balance>=cfg.gas,'Check the title, rights and available credits.');fee=cfg.gas;
   }else title='Credit reference '+cfg.label;
   const file=data.get('photo');
   need(file instanceof File && file.size<=4000000,'Choose a JPG or PNG under 4 MB.');
   const buf=await file.arrayBuffer(),b=new Uint8Array(buf);
   const type=imageType(b);
   need(type,'Choose a JPG or PNG.');
   await env.MEDIA.put(kind+'/'+id,buf,{httpMetadata:{contentType:type}});
  }
  try{
   const result=await stmt('INSERT INTO items(id,owner,kind,title,amount,fee) SELECT ?,?,?,?,?,? FROM settings WHERE label=? AND gas=? AND mode=? AND fee=? AND EXISTS(SELECT 1 FROM pricing WHERE cents=? AND address=? AND network=?)',id,user.id,kind,title,amount,fee,cfg.label,cfg.gas,cfg.mode,cfg.fee,cfg.cents,cfg.address,cfg.network).run();
   need(result.meta.changes,'Settings changed. Please reload.');
  }catch(e){if(data.get('photo')&&kind!=='Withdrawal')await env.MEDIA.delete(kind+'/'+id);throw e}
 }
 return json({ok:true});
}
export default {async fetch(req,env){
 try{return await route(req,env)}catch(e){
  if(e instanceof Response)return e;
  console.error(e.message);
  if(String(e).includes('CHECK constraint'))return json({error:'Balance would be outside the allowed range.'},400);
  return json({error:'Service unavailable. Check D1 and R2 bindings.'},500);
 }
}};
