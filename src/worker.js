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
const ART_PHOTO_MAX=99000000;
const ART_ORDER_MAX=99500000;
const ART_PHOTO_MSG='Upload a clear JPG or PNG photo of each artwork, up to 99 MB.';
const ART_ORDER_MSG='Keep this listing order under 99.5 MB in total.';
function multipartBoundary(type){
 const match=String(type||'').match(/boundary=(?:"([^"]+)"|([^;,\s]+))/i);
 return match&&(match[1]||match[2]||'').trim();
}
function concatBytes(a,b){
 const out=new Uint8Array(a.length+b.length);out.set(a);out.set(b,a.length);return out;
}
function indexOfBytes(hay,needle,from=0){
 outer:for(let i=from;i<=hay.length-needle.length;i++){
  for(let j=0;j<needle.length;j++)if(hay[i+j]!==needle[j])continue outer;
  return i;
 }
 return -1;
}
async function parseArtForm(req,env){
 const boundary=multipartBoundary(req.headers.get('content-type'));
 need(boundary&&req.body,'Submit the listing as a form upload.');
 const encoder=new TextEncoder(),decoder=new TextDecoder();
 const dashBoundary=encoder.encode('--'+boundary);
 const marker=concatBytes(encoder.encode('\r\n'),dashBoundary);
 const headerEnd=encoder.encode('\r\n\r\n');
 const reader=req.body.getReader();
 const fields=Object.create(null),files=Object.create(null),stored=[];
 let parts=[],partsLen=0,total=0,buf=new Uint8Array(0);
 const compact=()=>{
  if(!parts.length)return buf;
  const joined=new Uint8Array(partsLen);let offset=0;
  for(const part of parts){joined.set(part,offset);offset+=part.length}
  buf=buf.length?concatBytes(buf,joined):joined;
  parts=[];partsLen=0;
  return buf;
 };
 const pull=async()=>{
  const {done,value}=await reader.read();
  if(done)return false;
  total+=value.byteLength;
  need(total<=ART_ORDER_MAX,ART_ORDER_MSG);
  parts.push(value);partsLen+=value.byteLength;
  return true;
 };
 const ensure=async n=>{
  compact();
  while(buf.length<n){need(await pull(),'The listing upload was incomplete.');compact()}
 };
 const drop=n=>{buf=buf.subarray(n)};
 try{
  while(indexOfBytes(compact(),dashBoundary)<0){
   need(buf.length<8192,'Submit the listing as a form upload.');
   need(await pull(),'The listing upload was incomplete.');
  }
  compact();
  drop(indexOfBytes(buf,dashBoundary)+dashBoundary.length);
  while(true){
   await ensure(2);
   if(buf[0]===45&&buf[1]===45)break;
   need(buf[0]===13&&buf[1]===10,'Submit the listing as a form upload.');
   drop(2);
   while(indexOfBytes(compact(),headerEnd)<0){
    need(buf.length<16384,'Submit the listing as a form upload.');
    need(await pull(),'The listing upload was incomplete.');
   }
   compact();
   const split=indexOfBytes(buf,headerEnd);
   const header=decoder.decode(buf.subarray(0,split));
   drop(split+4);
   const name=(header.match(/name="([^"]+)"/i)||header.match(/name=([^;\s]+)/i)||[])[1];
   need(name,'Submit the listing as a form upload.');
   if(/filename=/i.test(header)){
    const id=uid(),key='Art/'+id,partSize=5242880;
    let size=0,prefix=new Uint8Array(0),type=null,upload=null,partNo=1,held=[],heldLen=0;
    const uploaded=[];
    const openUpload=async()=>{
     if(upload)return;
     type=imageType(prefix);
     need(type,'Upload a clear JPG or PNG photo of each artwork.');
     upload=await env.MEDIA.createMultipartUpload(key,{httpMetadata:{contentType:type}});
     stored.push(key);
    };
    const takeHeld=n=>{
     const out=new Uint8Array(n);let offset=0;
     while(offset<n){
      const piece=held[0],needBytes=n-offset;
      if(piece.length<=needBytes){out.set(piece,offset);offset+=piece.length;held.shift()}
      else{out.set(piece.subarray(0,needBytes),offset);held[0]=piece.subarray(needBytes);offset+=needBytes}
     }
     heldLen-=n;
     return out;
    };
    const flushParts=async final=>{
     if(prefix.length)await openUpload();
     while(heldLen>=partSize||(final&&heldLen>0)){
      const body=takeHeld(final&&heldLen<partSize?heldLen:partSize);
      uploaded.push(await upload.uploadPart(partNo++,body));
      if(final)break;
     }
    };
    const take=async chunk=>{
     if(!chunk.byteLength)return;
     size+=chunk.byteLength;
     need(size<=ART_PHOTO_MAX,ART_PHOTO_MSG);
     if(prefix.length<4)prefix=concatBytes(prefix,chunk.subarray(0,Math.min(chunk.byteLength,4-prefix.length)));
     held.push(chunk.slice());heldLen+=chunk.byteLength;
     if(heldLen>=partSize)await flushParts(false);
    };
    while(true){
     compact();
     const idx=indexOfBytes(buf,marker);
     if(idx>=0){
      await take(buf.subarray(0,idx));
      drop(idx+marker.length);
      break;
     }
     if(buf.length>marker.length){
      await take(buf.subarray(0,buf.length-marker.length));
      buf=buf.subarray(buf.length-marker.length);
     }
     need(await pull(),'The listing upload was incomplete.');
    }
    need(size>0&&size<=ART_PHOTO_MAX,ART_PHOTO_MSG);
    await flushParts(true);
    await upload.complete(uploaded);
    if(!(name in files))files[name]={size,type,key,id};
   }else{
    const chunks=[];let size=0;
    while(true){
     compact();
     const idx=indexOfBytes(buf,marker);
     if(idx>=0){
      chunks.push(buf.slice(0,idx));size+=idx;drop(idx+marker.length);break;
     }
     if(buf.length>marker.length){
      const keep=buf.length-marker.length;
      chunks.push(buf.slice(0,keep));size+=keep;buf=buf.subarray(keep);
     }
     need(size<=10000,'Submit the listing as a form upload.');
     need(await pull(),'The listing upload was incomplete.');
    }
    need(size<=10000,'Submit the listing as a form upload.');
    const value=new Uint8Array(size);let offset=0;
    for(const chunk of chunks){value.set(chunk,offset);offset+=chunk.length}
    if(!(name in fields))fields[name]=decoder.decode(value);
   }
  }
  return {form:{
   get(k){return k in files?files[k]:(k in fields?fields[k]:null)},
   has(k){return k in files||k in fields}
  },stored};
 }catch(e){
  for(const key of stored)await env.MEDIA.delete(key);
  throw e;
 }
}
const hex=n=>{const b=new Uint8Array(n);crypto.getRandomValues(b);return [...b].map(x=>x.toString(16).padStart(2,'0')).join('')};
const orderId=()=>'ORD-'+hex(8).toUpperCase();
const contractId=()=>'0x'+hex(20);
const FALLBACK_ETH_USD_CENTS=350000;
let ethUsdCache=null;
function dollarsToCents(v){
 need(/^\d{1,6}(\.\d{1,2})?$/.test(String(v))&&Number(v)>0,'Enter an asking price in dollars with up to two decimal places.');
 return Math.round(Number(v)*100);
}
function ethUnits(cents,ethUsdCents){
 const amount=Math.round(cents*1e6/ethUsdCents);
 need(amount>0&&amount<=9000000000000,'Enter a dollar price that converts to a valid Ethereum amount.');
 return amount;
}
const PAYOUT_COUNTRIES=["Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Antigua and Barbuda", "Argentina", "Armenia", "Australia", "Austria", "Azerbaijan", "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin", "Bhutan", "Bolivia", "Bosnia and Herzegovina", "Botswana", "Brazil", "Brunei", "Bulgaria", "Burkina Faso", "Burundi", "Cabo Verde", "Cambodia", "Cameroon", "Canada", "Central African Republic", "Chad", "Chile", "China", "Colombia", "Comoros", "Congo", "Costa Rica", "Croatia", "Cuba", "Cyprus", "Czechia", "Democratic Republic of the Congo", "Denmark", "Djibouti", "Dominica", "Dominican Republic", "Ecuador", "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea", "Estonia", "Eswatini", "Ethiopia", "Fiji", "Finland", "France", "Gabon", "Gambia", "Georgia", "Germany", "Ghana", "Greece", "Grenada", "Guatemala", "Guinea", "Guinea-Bissau", "Guyana", "Haiti", "Honduras", "Hungary", "Iceland", "India", "Indonesia", "Iran", "Iraq", "Ireland", "Israel", "Italy", "Ivory Coast", "Jamaica", "Japan", "Jordan", "Kazakhstan", "Kenya", "Kiribati", "Kosovo", "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon", "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania", "Luxembourg", "Madagascar", "Malawi", "Malaysia", "Maldives", "Mali", "Malta", "Marshall Islands", "Mauritania", "Mauritius", "Mexico", "Micronesia", "Moldova", "Monaco", "Mongolia", "Montenegro", "Morocco", "Mozambique", "Myanmar", "Namibia", "Nauru", "Nepal", "Netherlands", "New Zealand", "Nicaragua", "Niger", "Nigeria", "North Korea", "North Macedonia", "Norway", "Oman", "Pakistan", "Palau", "Palestine", "Panama", "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Poland", "Portugal", "Qatar", "Romania", "Russia", "Rwanda", "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines", "Samoa", "San Marino", "Sao Tome and Principe", "Saudi Arabia", "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore", "Slovakia", "Slovenia", "Solomon Islands", "Somalia", "South Africa", "South Korea", "South Sudan", "Spain", "Sri Lanka", "Sudan", "Suriname", "Sweden", "Switzerland", "Syria", "Taiwan", "Tajikistan", "Tanzania", "Thailand", "Timor-Leste", "Togo", "Tonga", "Trinidad and Tobago", "Tunisia", "Turkey", "Turkmenistan", "Tuvalu", "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom", "United States", "Uruguay", "Uzbekistan", "Vanuatu", "Vatican City", "Venezuela", "Vietnam", "Yemen", "Zambia", "Zimbabwe"];
const PAYOUT_NETWORKS=["Ethereum", "Bitcoin", "Solana", "Tron", "BNB Smart Chain", "Polygon", "Arbitrum", "Base", "Avalanche", "Litecoin", "USDT (ERC-20)", "USDT (TRC-20)", "USDC (ERC-20)"];
const LEGACY_PAYOUT=['Bank · Nigeria','Bank · Ghana','Ethereum wallet','Virtual bank · Nigeria','Virtual bank · Ghana','Virtual ETH wallet'];
function payoutLine(v,max){
 const s=String(v||'').replace(/[\r\n\t]+/g,' ').replace(/\s+/g,' ').trim();
 need(s.length<=max,'Check the payout details.');
 return s;
}
function usdCents(v){
 need(/^\d{1,6}(\.\d{1,2})?$/.test(String(v))&&Number(v)>0,'Enter the amount in dollars.');
 return Math.round(Number(v)*100);
}
function withdrawalPayout(data){
 const get=k=>String(data?.get(k)??'').trim();
 const method=get('method');
 if(!method)return {title:get('title'),description:null,dollars:null,legacy:true};
 need(method==='bank'||method==='crypto','Choose bank transfer or crypto.');
 const dollars=usdCents(get('usd'));
 if(method==='bank'){
  const country=get('country');
  need(PAYOUT_COUNTRIES.includes(country),'Choose a country.');
  const bank=payoutLine(get('bank'),80);
  const account=payoutLine(get('account'),42).replace(/[\s-]/g,'');
  const holder=payoutLine(get('holder'),80);
  const swift=payoutLine(get('swift'),11).toUpperCase();
  const info=payoutLine(get('note'),300);
  need(bank.length>=2,'Enter the bank name.');
  need(/^[A-Za-z0-9]{4,34}$/.test(account),'Enter the account number.');
  need(holder.length>=2,'Enter the account holder name.');
  need(!swift||/^[A-Z0-9]{8,11}$/.test(swift),'Enter a valid Swift code or leave it blank.');
  const description=['Country: '+country,'Bank: '+bank,'Account: '+account,'Holder: '+holder,swift?'Swift: '+swift:'',info?'Info: '+info:''].filter(Boolean).join(' · ');
  return {title:'Bank transfer',description,dollars,legacy:false};
 }
 const network=get('network');
 const address=payoutLine(get('address'),128);
 need(PAYOUT_NETWORKS.includes(network),'Choose a network.');
 need(/^[A-Za-z0-9]{20,128}$/.test(address),'Enter the crypto address.');
 return {title:'Crypto',description:'Address: '+address+' · Network: '+network,dollars,legacy:false};
}
function validCompleted(v){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
 const d=new Date(v+'T00:00:00Z');
 return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===v&&v<=new Date().toISOString().slice(0,10);
}
async function currentEthUsd(fallbackCents){
 if(ethUsdCache&&Date.now()-ethUsdCache.at<60000)return ethUsdCache;
 try{
  const res=await fetch('https://api.coinbase.com/v2/prices/ETH-USD/spot',{headers:{Accept:'application/json'},signal:AbortSignal.timeout(4000)});
  const usd=Number((await res.json())?.data?.amount);
  if(res.ok&&usd>=50&&usd<=1000000){
   ethUsdCache={usd,cents:Math.round(usd*100),source:'live',at:Date.now()};
   return ethUsdCache;
  }
 }catch{}
 const cents=fallbackCents||FALLBACK_ETH_USD_CENTS;
 return {usd:cents/100,cents,source:'configured',at:Date.now()};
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
 const post=req.method==='POST';
 need(post || req.method==='GET');
 if(post){
  need(req.headers.get('origin')===url.origin && req.headers.get('X-House')==='pilot','Invalid request',403);
  if(path==='Art'){
   const length=req.headers.get('content-length');
   need(length!=null&&Number(length)<=ART_ORDER_MAX,ART_ORDER_MSG);
  }else need(Number(req.headers.get('content-length')||Infinity)<4500000,'Use an image under 4 MB.');
 }
 let data=post&&path!=='Art'?await req.formData():null;
 let artStored=[];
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
 if(!await first("SELECT 1 FROM sqlite_master WHERE type='table' AND name='listing_orders'")){
  await env.DB.batch([
   stmt('CREATE TABLE IF NOT EXISTS listing_orders(id TEXT PRIMARY KEY,contract_id TEXT NOT NULL UNIQUE,owner TEXT REFERENCES users(id),fee INTEGER,eth_usd INTEGER,artwork_count INTEGER,stamp TEXT DEFAULT CURRENT_TIMESTAMP)')
  ]);
 }
 for(const col of ['completed','holder','dollars','eth_usd','order_id','contract_id','description']){
  if(!await first("SELECT 1 FROM pragma_table_info('items') WHERE name=?",col)){
   const type=['dollars','eth_usd'].includes(col)?'INTEGER':'TEXT';
   await stmt('ALTER TABLE items ADD COLUMN '+col+' '+type).run();
  }
 }
 const listingFee=await first('SELECT gas FROM settings WHERE id=1');
 if(listingFee&&listingFee.gas===2000)await stmt('UPDATE settings SET gas=? WHERE id=1',100000000).run();
 await env.DB.batch([
  stmt('DROP TRIGGER IF EXISTS reserve_credit'),
  stmt('DROP TRIGGER IF EXISTS credit_once'),
  stmt("CREATE TRIGGER reserve_credit AFTER INSERT ON items WHEN NEW.kind!='Deposit' BEGIN INSERT INTO ledger(owner,amount,note) VALUES(NEW.owner,CASE WHEN NEW.kind='Art' THEN -NEW.fee ELSE -NEW.amount END,CASE WHEN NEW.kind='Art' THEN 'Listing fee · '||NEW.title ELSE 'Withdrawal · listed artwork contract earnings' END); END"),
  stmt("CREATE TRIGGER credit_once AFTER UPDATE OF state ON items WHEN (NEW.kind='Deposit' AND NEW.state='Approved') OR (NEW.kind='Art' AND NEW.state='Sold') OR (NEW.kind='Withdrawal' AND NEW.state='Rejected') BEGIN INSERT INTO ledger(owner,amount,note) VALUES(NEW.owner,NEW.amount,CASE WHEN NEW.kind='Deposit' THEN 'Listing funds · cannot withdraw · '||NEW.title WHEN NEW.kind='Art' THEN 'Contract earnings · '||NEW.title ELSE 'Withdrawal returned · '||NEW.title END); END")
 ]);
 if(!await first("SELECT 1 FROM pragma_table_info('pricing') WHERE name='eth_usd_cents'")){
  await stmt('ALTER TABLE pricing ADD COLUMN eth_usd_cents INTEGER DEFAULT '+FALLBACK_ETH_USD_CENTS).run();
 }
 const pricing=await first('SELECT cents,network,address,qr,eth_usd_cents FROM pricing WHERE id=1');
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
 const user=cookie&&await first('SELECT u.id,u.name,u.email AS username,u.admin,u.balance FROM users u JOIN sessions s ON s.owner=u.id WHERE s.id=? AND s.expires>? AND NOT EXISTS (SELECT 1 FROM suspended WHERE owner=u.id)',cookie,Date.now());
 if(user&&!user.admin){
  user.address=pricing.address;
  const funds=await first("SELECT COALESCE(SUM(CASE WHEN kind='Art' AND state='Sold' THEN amount END),0) AS earnings,COALESCE(SUM(CASE WHEN kind='Withdrawal' AND state IN ('Pending','Approved') THEN amount END),0) AS withdrawn FROM items WHERE owner=?",user.id);
  user.withdrawable=Math.max(0,Math.min(user.balance,(funds.earnings||0)-(funds.withdrawn||0)));
  user.listingFunds=Math.max(0,user.balance-user.withdrawable);
 }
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
 const ethRate=await currentEthUsd(pricing.eth_usd_cents||FALLBACK_ETH_USD_CENTS);
 const cfg={...await first('SELECT * FROM settings'),...pricing,ethUsd:ethRate.usd,ethUsdCents:ethRate.cents,ethUsdSource:ethRate.source};
 if(path==='state'&&!post){
  if(user&&!user.admin)user.stats=await first("SELECT COALESCE(SUM(CASE WHEN kind='Deposit' AND state='Pending' THEN amount END),0) AS deposits,COALESCE(SUM(CASE WHEN kind='Withdrawal' AND state='Pending' THEN amount END),0) AS held,COALESCE(SUM(CASE WHEN kind='Art' AND state='Sold' THEN amount END),0) AS earnings FROM items WHERE owner=?",user.id);
  const works=await list("SELECT i.id,i.amount,i.dollars,i.state,i.title,i.stamp,CASE WHEN instr(u.email,'@') THEN u.name ELSE u.email END AS name FROM items i JOIN users u ON u.id=i.owner WHERE kind='Art' AND state IN ('Listed','Sold') ORDER BY stamp DESC LIMIT 100");
  const items=user?await list('SELECT i.*,u.name FROM items i JOIN users u ON u.id=i.owner WHERE i.owner=? OR ?=1 ORDER BY (state=\'Pending\') DESC,stamp DESC LIMIT 500',user.id,user.admin):[];
  const artists=user?.admin?await list('SELECT id,name,email AS username,(SELECT address FROM pricing WHERE id=1) AS address,balance,EXISTS(SELECT 1 FROM suspended WHERE owner=users.id) AS blocked FROM users WHERE admin=0 ORDER BY name'):[];
  const log=user?await list('SELECT l.*,u.name FROM ledger l JOIN users u ON u.id=l.owner WHERE l.owner=? OR ?=1 ORDER BY l.id DESC LIMIT 500',user.id,user.admin):[];
  const actions=user?.admin?await list('SELECT * FROM audit ORDER BY id DESC LIMIT 200'):[];
  const totals=user?.admin?await first("SELECT COUNT(*) AS requests, SUM(state='Pending') AS pending, SUM(CASE WHEN state='Sold' THEN amount ELSE 0 END) AS sales FROM items"):null;
  return json({actions,totals,paused,works,items,artists,log,cfg,user:user||null});
 }
 need(post&&user,'Sign in again',401);
 if(path==='Art'&&!user.admin){
  const parsed=await parseArtForm(req,env);
  data=parsed.form;artStored=parsed.stored;
 }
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
  const kind=path,id=uid();
  need(['Art','Deposit','Withdrawal'].includes(kind));
  if(kind==='Art'){
   try{
    const count=Number(val('count')||1);
    need(Number.isInteger(count)&&count>=1&&count<=8,'List between 1 and 8 artworks in one order.');
    need(user.balance>=cfg.gas,'You need 100 credits for the listing fee.');
    need(val('rights')==='on'&&val('quote')===String(cfg.gas),'Confirm the listing details and the 100 credit listing fee.');
    const works=[];
    for(let i=0;i<count;i++){
     const title=val('title'+i)||(i===0?val('title'):'');
     const description=val('description'+i)||(i===0?val('description'):'');
     const completed=val('completed'+i)||(i===0?val('completed'):'');
     const holder=val('holder'+i)||(i===0?val('holder'):'');
     const dollars=val('dollars'+i)||(i===0?val('dollars'):'');
     const file=data.get('photo'+i)||(i===0?data.get('photo'):null);
     need(title&&title.length<=65,'Enter a title for each artwork.');
     need(description&&description.length<=500,'Enter a description for each artwork.');
     need(validCompleted(completed),'Enter the date each original artwork was completed.');
     need(['Original owner','Reseller'].includes(holder),'Say whether you are the original owner or a reseller for each artwork.');
     const cents=dollarsToCents(dollars);
     need(file&&file.key&&file.size>0&&file.size<=ART_PHOTO_MAX,ART_PHOTO_MSG);
     need(file.type,'Upload a clear JPG or PNG photo of each artwork.');
     works.push({id:file.id,title,description,completed,holder,cents,amount:ethUnits(cents,ethRate.cents),type:file.type});
    }
    const order=orderId(),contract=contractId();
    const inserts=[stmt('INSERT INTO listing_orders(id,contract_id,owner,fee,eth_usd,artwork_count) VALUES(?,?,?,?,?,?)',order,contract,user.id,cfg.gas,ethRate.cents,count)];
    works.forEach((work,i)=>inserts.push(stmt('INSERT INTO items(id,owner,kind,title,amount,fee,completed,holder,dollars,eth_usd,order_id,contract_id,description) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? FROM settings WHERE label=? AND gas=? AND mode=? AND fee=? AND EXISTS(SELECT 1 FROM pricing WHERE cents=? AND address=? AND network=?)',work.id,user.id,'Art',work.title,work.amount,i?0:cfg.gas,work.completed,work.holder,work.cents,ethRate.cents,order,contract,work.description,cfg.label,cfg.gas,cfg.mode,cfg.fee,cfg.cents,cfg.address,cfg.network)));
    const results=await env.DB.batch(inserts);
    need(results.every(r=>r.meta.changes),'Settings changed. Please reload.');
    artStored=[];
    return json({ok:true,order_id:order,contract_id:contract,ethUsd:ethRate.usd,artworks:works.map(w=>({id:w.id,title:w.title,dollars:w.cents/100,amount:w.amount}))});
   }catch(e){
    for(const key of artStored)await env.MEDIA.delete(key);
    artStored=[];
    if(e instanceof Response)throw e;
    throw e;
   }
  }
  let amount=0,title=val('title'),fee=0,description=null,dollarCents=null;
  if(kind==='Withdrawal'){
   const payout=withdrawalPayout(data);
   if(payout.legacy){
    amount=units(val('amount'));
    need(amount>0);
    need(LEGACY_PAYOUT.includes(payout.title));
    title=payout.title;
   }else{
    dollarCents=payout.dollars;
    amount=ethUnits(dollarCents,ethRate.cents);
    title=payout.title;
    description=payout.description;
   }
   fee=cfg.mode==='Flat'?cfg.fee:Math.round(amount*cfg.fee/10000);
   need(fee<amount&&amount<=user.withdrawable&&String(fee)===val('quote'),'Only contract earnings from listed artworks can be withdrawn. Deposit funds stay locked for the listing fee.');
  }else if(kind==='Deposit'&&!data.get('photo')){
   amount=units(val('amount'));
   need(amount>0);
   need(user.address&&user.address===val('address'),'Refresh to get the current wallet address.');
   title=user.address;
  }else{
   amount=units(val('amount'));
   need(amount>0);
   title='Credit reference '+cfg.label;
   const file=data.get('photo');
   need(file instanceof File && file.size<=4000000,'Choose a JPG or PNG under 4 MB.');
   const buf=await file.arrayBuffer(),b=new Uint8Array(buf);
   const type=imageType(b);
   need(type,'Choose a JPG or PNG.');
   await env.MEDIA.put(kind+'/'+id,buf,{httpMetadata:{contentType:type}});
  }
  try{
   const result=await stmt('INSERT INTO items(id,owner,kind,title,amount,fee,description,dollars,eth_usd) SELECT ?,?,?,?,?,?,?,?,? FROM settings WHERE label=? AND gas=? AND mode=? AND fee=? AND EXISTS(SELECT 1 FROM pricing WHERE cents=? AND address=? AND network=?)',id,user.id,kind,title,amount,fee,description,dollarCents,dollarCents==null?null:ethRate.cents,cfg.label,cfg.gas,cfg.mode,cfg.fee,cfg.cents,cfg.address,cfg.network).run();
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
