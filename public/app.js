let s={works:[],items:[],log:[],artists:[]},slide=0,expanded=false;
const $=id=>document.getElementById(id),m=$('modal'),esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),round=v=>+v.toFixed(8),usd=v=>Desk.price(s.cfg||{cents:100},v),eth=v=>round(v)+(v===1?' credit':' credits'),money=v=>eth(v)+' · '+usd(v)
function pop(title,html,fn){m.innerHTML='<div class=row><h2>'+title+'</h2><button class=close aria-label="Close" onclick="modal.close()">×</button></div>'+(fn?'<form id=form>'+html+'<div class=error role=alert id=err></div></form>':html);if(fn)$('form').onsubmit=e=>{e.preventDefault();fn(Object.fromEntries(new FormData(e.target)))};if(!m.open)m.showModal();m.scrollTop=0}
const btn=(title,action='',style='dark')=>'<button class="pill full '+style+'" '+(action?'type=button onclick="'+action+'"':'type=submit')+'>'+title+'</button>',field=(title,key,attr='')=>'<label>'+title+'<input required name="'+key+'" '+attr+'></label>',amount=(title='Amount in ETH')=>field(title,'amount','type=number min=0.000001 step=0.000001 max=999999.999999 ')+'<div id=quote class=muted></div>',select=(title,key,values,attr='')=>'<label>'+title+'<select name="'+key+'" '+attr+'>'+values.map(v=>'<option>'+v+'</option>').join('')+'</select></label>',line=(l,r)=>'<div class="line row"><div>'+l+'</div>'+r+'</div>',sub=t=>'<div class=muted>'+t+'</div>',catalog=()=>s.works,id=w=>s.works.indexOf(w),pic=w=>'<img loading=lazy src="'+w.img+'" alt="'+esc(w.t)+'">'
const collection=[
 [9,'Clover','Nori Vale',7500],
 [0,'In Full Bloom','Amara Okafor',128000],
 [10,'Saltwater','Rio Alba',24500],
 [11,'Kickflip','Juno Lee',86000],
 [12,'Prism Petals','Mina West',310000],
 [6,'Mint Frequency','Kai Mori',54000],
 [1,'Quiet Distance','Leo Park',175000],
 [4,'Violet Vandal','Nova K',625000],
 [2,'Liquid Form','Inès Morel',480000],
 [5,'Orbit Kid','Tomi Gray',96000],
 [3,'Tidal Memory','Jade Ellis',210000],
 [7,'Fuzz Club','Luna Fox',335000],
 [8,'Afterglow','Ife James',790000],
 [13,'Pomegranate Table','Elena Voss',1125000],
 [14,'Marble Portrait','Soren Adeyemi',1800000],
 [15,'Harbor at Dawn','Calla Brennan',415000],
 [16,'Ochre Current','Mina Solis',950000],
 [17,'Indigo Loom','Priya Raman',158000]
].map(([image,t,a,usd],i)=>({t,a,usd,p:usd,img:image+'.jpg',illustration:true,address:'House collection',ref:['0xcec2…7056', '0x4430…a954', '0x132c…0392', '0x6872…c747', '0x780b…7207', '0x8484…3dac', '0x2766…7f09', '0x9855…db63', '0x1505…e2b8', '0x7d39…41b6', '0xe6e0…132d', '0xbf68…7c17', '0xecd1…ebf7', '0xa91f…4c20', '0x5b18…e773', '0x2d64…91af', '0xf0c3…18b6', '0x7e55…d904'][i]}))
const paths={search:'M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0',home:'M3 10L12 2l9 8v10q0 2-2 2h-4v-8H9v8H5q-2 0-2-2z',plus:'M12 4v16M4 12h16',menu:'M2 6h20M2 12h20M2 18h20',user:'M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 22q0-7 9-7t9 7',wallet:'M18 7V3L4 6Q2 6 2 9v10q0 2 2 2h16q2 0 2-2V9q0-2-2-2H3m19 5h-6v4h6',heart:'M12 21 3 12C-2 4 7 0 12 6c5-6 14-2 9 6z',prev:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6'}
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[n]+'"/></svg>',coin='<span class=diamond><svg viewBox="0 0 16 26" fill="currentColor"><path d="M8 0L0 13l8 5 8-5zM0 15l8 11 8-11-8 5z"/><path fill="#0005" d="M8 0v18l8-5zM8 20v6l8-11z"/></svg></span>',spark=c=>'<svg class="spark '+c+'" viewBox="0 0 40 50" fill="currentColor"><path d="M20 0Q22 23 40 25Q22 27 20 50Q18 27 0 25Q18 23 20 0"/></svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)))
document.querySelector('.label span').innerHTML=coin
function home(){$('office').hidden=true;document.body.classList.remove('inside');m.close();$('scroll').scrollTo({top:0,behavior:'smooth'})}
function heart(w){return '<button class=heart aria-label="Favorite '+esc(w.t)+'" aria-pressed="'+!!w.liked+'" onclick="favorite('+id(w)+')">'+icon('heart')+'</button>'}
function render(){
$('signup').innerText=s.joined?'Studio':'Sign up'
let w=collection[slide]
$('feature').innerHTML='<div class=poster>'+pic(w)+'</div>'+'<button class=ticket onclick="detail('+id(w)+')"><strong>'+esc(w.t)+'</strong>'+sub('by '+esc(w.a))+'<b>'+houseWorth(w)+'</b></button><div class=controls><button aria-label=Previous onclick="move(-1)">'+icon('prev')+'</button>'+'<button aria-label=Next onclick="move(1)">'+icon('next')+'</button></div>'
$('cards').innerHTML=(expanded?catalog():catalog().filter(item=>item!==collection[0]).slice(0,8)).map(w=>'<article class=tile><button class=card onclick="detail('+id(w)+')">'+pic(w)+'<div class=meta><h3>'+esc(w.t)+'</h3>'+sub('by '+esc(w.a))+'<div class=row><b>'+houseWorth(w)+'</b></div>'+sub(w.ref?'Collection · '+w.ref:esc(w.address))+'</div></button>'+heart(w)+'</article>').join('')
document.querySelector('#collection h2').innerText=expanded?'House collection':'Collection'
document.querySelector('.all').innerText=expanded?'Show less':'View all'
}
function searchArt(fav=false){
pop(fav?'Favorites':'Search art','<input id=query aria-label="Search title or artist" placeholder="Search title or artist" type=search><div id=results></div>')
let show=()=>{$('results').innerHTML=catalog().filter(w=>(!fav||w.liked)&&(w.t+' '+w.a).toLowerCase().includes($('query').value.toLowerCase())).map(w=>'<div class="line row"><button class=result onclick="detail('+id(w)+')">'+pic(w)+esc(w.t)+sub(esc(w.a)+' · '+houseWorth(w))+'</button></div>').join('')||'<p>'+(fav?'Tap the heart on a work to save it here.':'No matching artwork.')+'</p>'}
$('query').oninput=show;show();if(!fav)$('query').focus()
}
function move(n){slide=(slide+n+collection.length)%collection.length;render()}
function gallery(all=true){m.close();expanded=all;render();$('collection').scrollIntoView({behavior:'smooth'})}
function favorite(i){const w=s.works[i];w.liked=!w.liked;localStorage.setItem('fav-'+w.img,w.liked?'1':'0');render()}
async function api(path,data){
 const init=data?{method:'POST',body:data instanceof FormData?data:asForm(data),headers:{'X-House':'pilot'}}:{};
 const res=await fetch('/api/'+path,init);
 const value=await res.json();
 if(!res.ok)throw Error(value.error?.includes('OWNER_KEY')?'Account setup is pending. The gallery is open.':value.error||'Try again.');
 return value
}
function asForm(obj){let f=new FormData();for(const [k,v] of Object.entries(obj))f.append(k,v);return f}
function error(e){const box=m.open?m:$('office').hidden?$('notice'):$('office');let el=box.querySelector('.error')||box.appendChild(document.createElement('p'));el.className='error';el.textContent=e.message;el.scrollIntoView({block:'nearest'})}
async function refresh(){
 const result=await api('state');
 s={...result,joined:!!result.user,works:[...(result.works||[]).map(r=>({img:'/api/image/'+r.id,a:r.name,t:r.title,p:r.amount/1e6,dollars:r.dollars,address:(r.state==='Sold'?'Purchased by the house':'Listed')+' · '+r.stamp.slice(0,10),purchased:r.state==='Sold'})),...collection]};
 s.works.forEach(w=>w.liked=localStorage.getItem('fav-'+w.img)==='1');
 slide=0;render();
 $('notice').textContent='';
}
let busy=false;
async function send(path,data,next=studio){
 if(busy)return;
 busy=true;
 try{await api(path,data);await refresh();next()}catch(e){error(e)}finally{busy=false}
}
function auth(path){
 const login=path==='login';
 if(!s.cfg||s.setup)return pop('Account access','<p>Account setup is pending. You can still explore the gallery.</p>'+btn('Explore art','gallery()'));
 if(!login&&s.paused)return pop('Registration paused',btn('Sign in','login()'));
 pop(login?'Artist sign in':'Artist sign up',
 (login?'':field('Full Name','name','maxlength=70 autocomplete=name'))+
 field(login?'Username or previous email':'Username','username','autocomplete=username autocapitalize=none spellcheck=false '+(login?'maxlength=150':'pattern="[A-Za-z0-9_]{3,30}" maxlength=30 placeholder="3–30 letters, numbers or underscores"'))+
 field('Password','password','type=password minlength=12 maxlength=128 placeholder="At least 12 characters" autocomplete='+(login?'current-password':'new-password'))+
 (login?'':field('Confirm Password','confirm','type=password minlength=12 maxlength=128 autocomplete=new-password'))+
 '<p class=muted>Your username appears with your artwork. <a href=/privacy>Privacy Policy</a> · <a href=/terms>Terms of Use</a></p>'+btn(login?'Sign in':'Create account')+btn(login?'Create artist account':'Sign in instead',login?'join()':'login()',''),d=>{if(!login&&d.password!==d.confirm)return error(Error('Passwords do not match.'));send(path,d)})
}
function login(){auth('login')}
function join(){if(s.user)return studio();auth('signup')}
function logout(){send('logout',{},()=>{$('office').replaceChildren();m.replaceChildren();home()})}
function menu(){
 pop('Menu',[['Collection','gallery()'],['Favorites','searchArt(true)'],['How it works','guide()'],['Studio','studio()'],['Wallet','wallet()'],['Sales','historyView()'],s.user?['Sign out','logout()']:['Sign in','login()']].map(a=>btn(...a,'')).join(''))
}
function guide(){pop('How it works','<h3>Artist account</h3><p>Create an artist account, then deposit to the Ethereum address in Wallet. Those funds cover the listing fee and cannot be withdrawn.</p><h3>List artwork</h3><p>Each artwork needs a title, description, clear photo, completion date, dollar price, Ethereum worth, and whether you are the original owner or a reseller. One listing fee covers every artwork in the same order. A later order requires a new fee.</p><h3>Private smart contract</h3><p>Once the listing fee is paid, the artwork is securely entered into a private smart contract. NFT Art House purchases the work and controls full ownership of the artwork, NFT, and its use.</p><h3>Contract proceeds</h3><p>Paid contract amounts are recorded in USD with the equivalent ETH worth. Only those listed-artwork contract proceeds can be withdrawn.</p>'+btn('Open studio','studio()'))}
function detail(i){
 const w=s.works[i];
 const price=houseWorth(w)
 pop(esc(w.t),pic(w).replace('<img','<img class=detail')+line('Artist',esc(w.a))+line('Contract amount',price)+sub(esc(w.address))+(w.ref?line('Collection reference',w.ref):'')+btn(w.liked?'Remove from favorites':'Save to favorites','favorite('+i+');detail('+i+')'))
}
function historyView(){pop('Contract sales',s.works.map((w,i)=>w.purchased?line(esc(w.t)+sub(esc(w.address)),'<button onclick="detail('+i+')">'+contractWorth(w.p*1e6,w.dollars)+'</button>'):'').join('')||'<p>No contract sales yet.</p>')}
const cash=n=>eth(n/1e6),balance=()=>'<div class=balance>'+cash(s.user.balance)+'</div>'+sub('Listing fee balance')
const contractWorth=(ethUnits,dollarCents)=>{
 const ethAmount=Number(ethUnits||0)/1e6
 const usdAmount=dollarCents!=null?Number(dollarCents)/100:ethAmount*(Number(s.cfg?.ethUsd)||0)
 return usdAmount.toLocaleString('en-US',{style:'currency',currency:'USD'})+' · '+ethAmount.toLocaleString('en-US',{maximumFractionDigits:6})+' ETH'
}
const houseWorth=w=>{
 if(!w.illustration)return w.dollars!=null?contractWorth(w.p*1e6,w.dollars):contractWorth(w.p*1e6)
 const dollars=Number(w.usd)
 const rate=Number(s.cfg?.ethUsd)||0
 const usdText=dollars.toLocaleString('en-US',{style:'currency',currency:'USD'})
 if(!(rate>0))return usdText
 return usdText+' · '+(dollars/rate).toLocaleString('en-US',{maximumFractionDigits:6})+' ETH'
}
const ART_PHOTO_MAX=99000000,ART_ORDER_MAX=99500000
const file=field('JPG or PNG · up to 99 MB','photo','type=file accept="image/jpeg,image/png"');
function row(r,i){
 const media=(r.kind==='Withdrawal'||(r.kind==='Deposit'&&/^(HOUSE-|0x)/i.test(r.title)))?'':'<a target=_blank rel=noopener href="/api/image/'+r.id+'"><img alt="View upload" src="/api/image/'+r.id+'"></a>';
 const value=r.kind==='Art'||r.kind==='Withdrawal'?contractWorth(r.amount,r.dollars)+(r.kind==='Withdrawal'?' · Net '+contractWorth(r.amount-r.fee):''):cash(r.amount)
 return '<div class=line><div class=row>'+media+'<div>'+esc(r.kind==='Art'?r.title:displayRecord(r.title))+sub(esc(r.name)+' · '+r.kind+' · '+r.state)+sub(r.stamp+' UTC')+sub(value)+(r.description?sub(esc(r.description)):'')+(r.order_id?sub('Order '+esc(r.order_id)+' · Contract '+esc(r.contract_id||'')):'')+'</div></div>'+'</div>'
}
function admin(){s.user?studio():login()}
function studio(){openDesk('Studio')}
function wallet(){openDesk('Wallet')}
function openDesk(page){
 if(!s.user)return join()
 if(s.user.admin)return location.assign('/admin')
 m.close()
 const el=$('office'),c=s.cfg,u=s.user
 el.hidden=false
 document.body.classList.add('inside')
 const art=s.items.filter(r=>r.kind==='Art')
 const recent=n=>s.log.slice(0,n).map(r=>line(esc(displayRecord(r.note))+sub(r.stamp+' UTC'),/Contract earnings|Withdrawal/.test(r.note)?contractWorth(Math.abs(r.amount)):cash(r.amount))).join('')||sub('No activity yet.')
 const walletBox='<div class="box strip"><div>'+sub('Listing fee balance')+balance()+'<div class=muted>Listing funds '+cash(s.user.listingFunds||0)+' · cannot be withdrawn</div><div class=muted>Withdrawable contract proceeds '+contractWorth(s.user.withdrawable||0)+'</div></div><div class=row>'+btn('Deposit','deposit()')+btn('Withdraw','withdraw()','')+'</div></div>'
 const listingCost='<div class="box strip"><div>Listing fee'+sub('100 credits')+'</div>'+btn('+ New artwork','listing()')+'</div>'
 const artPrice=r=>contractWorth(r.amount,r.dollars)
 const artList='<div class=strip><h2>My artwork</h2>'+(page==='Studio'&&art.length>3?btn('View all','allArt()',''):'')+'</div><div class=portfolio>'+art.slice(0,page==='Studio'?3:500).map(r=>'<a target=_blank rel=noopener href="/api/image/'+r.id+'"><img loading=lazy src="/api/image/'+r.id+'" alt="'+esc(r.title)+'"><span class=badge>'+r.state+'</span><h3>'+esc(r.title)+'</h3>'+(r.description?sub(esc(r.description)):'')+sub(artPrice(r))+(r.order_id?sub('Order '+esc(r.order_id)): '')+(r.contract_id?sub('Contract '+esc(r.contract_id)):'')+'</a>').join('')+'</div>'
 const empty='<div class=box><h3>Start your collection</h3>'+sub('Upload a clear photo of each artwork and set the asking price in dollars.')+'</div>'
 const history='<h2>Recent activity</h2><div class=box>'+recent(5)+'</div>'
 const network='<h2>Deposit details</h2><div class=box>'+line('Network',esc(c.network))+line('Wallet address',esc(c.address))+depositQR(c)+btn('Fund listing fee','deposit()','')+'</div>'
 let main=walletBox+artList+(art.length?'':empty)+listingCost,side=network+history
 if(page==='Artworks'){main=listingCost+'<input type=search placeholder="Search my artwork" aria-label="Search my artwork" oninput="findMine(this.value)">'+artList+(art.length?'':empty);side=history}
 if(page==='Wallet'){main=walletBox+'<div class=box>'+walletStats()+btn('Request withdrawal','withdraw()','')+'</div><h2>Requests</h2><div class=box>'+(s.items.filter(r=>r.kind!=='Art').map(row).join('')||sub('No requests yet.'))+'</div>';side=network+history}
 if(page==='Activity'){main='<h2>Credit history</h2><div class=box>'+recent(500)+'</div>';side=walletBox+network}
 el.innerHTML='<div class=topline><button class=logo onclick="home()">'+document.querySelector('#scroll .logo').innerHTML+'</button><div class=row>'+btn(page==='Wallet'?'Refresh wallet':'Refresh','syncDesk()','')+btn('Sign out','logout()','')+'</div></div><div class=shell>'+Desk.nav(['Studio','Artworks','Wallet','Activity'],page,'openDesk')+'<div><div class=banner><h1>'+(page==='Studio'?'My studio':page)+'</h1><span>'+esc(u.name)+' · Artist</span><button class=lime onclick="listing()">+ List artwork</button></div>'+Desk.info(c)+'<div class=split><section>'+main+'</section><aside>'+side+'</aside></div></div></div>'
 el.dataset.page=page
 document.documentElement.scrollTop=0
}
function findMine(v){document.querySelectorAll('.portfolio a').forEach(a=>a.hidden=!a.textContent.toLowerCase().includes(v.toLowerCase()))}
function allArt(){openDesk('Artworks')}
async function syncDesk(){try{await refresh();if(!s.user)return home();openDesk($('office').dataset.page)}catch(e){error(e)}}
let listingCount=1
const ethWorth=dollars=>{
 const rate=Number(s.cfg?.ethUsd)||0
 if(!rate||!(Number(dollars)>0))return 'Enter a dollar price to see the Ethereum worth.'
 return 'Worth '+(Number(dollars)/rate).toFixed(6)+' ETH at $'+rate.toLocaleString('en-US',{maximumFractionDigits:2})+' per ETH'
}
function artworkBlock(i){
 const today=new Date().toISOString().slice(0,10)
 return '<div class=work data-work="'+i+'"><h3>Artwork '+(i+1)+'</h3>'+
 field('Title','title'+i,'maxlength=65')+
 '<label>Description<textarea required name="description'+i+'" maxlength=500 rows=3></textarea></label>'+
 field('Clear photo of the artwork · JPG or PNG · up to 99 MB','photo'+i,'type=file accept="image/jpeg,image/png"')+
 field('Date the original painting or artwork was completed','completed'+i,'type=date max="'+today+'"')+
 field('Asking price in dollars','dollars'+i,'type=number min=0.01 step=0.01 max=999999.99 inputmode=decimal')+
 '<div class="muted eth-worth" data-eth="'+i+'">'+ethWorth('')+'</div>'+
 '<label>Are you the original owner or a reseller?<select required name="holder'+i+'"><option>Original owner</option><option>Reseller</option></select></label>'+
 (i?'<button class="pill full" type=button onclick="removeArtwork('+i+')">Remove this artwork</button>':'')+
 '</div>'
}
function listingForm(){
 return '<div class=note>After the listing fee is paid, each artwork is securely entered into a private smart contract for this order. NFT Art House purchases the work and controls full ownership of the artwork, the NFT, and its use. Contract proceeds are recorded in USD with the equivalent ETH worth.</div>'+
 '<p>Provide a title, description, clear photograph, completion date, dollar asking price, and ownership status for every artwork. One listing fee covers the entire order. A later submission is a new order and requires a new fee.</p>'+
 '<div id=works>'+artworkBlock(0)+'</div>'+
 '<input type=hidden name=count id=count value="1">'+
 btn('Add another artwork','addArtwork()','')+
 line('Listing fee for this order','100 credits')+
 '<p class=muted>The Ethereum worth is calculated from the current ETH/USD rate'+(s.cfg.ethUsdSource==='configured'?' of $'+Number(s.cfg.ethUsd).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' per ETH':'')+'.</p>'+
 '<label><input required name=rights type=checkbox style="display:inline;width:auto"> I confirm these details and authorize NFT Art House to purchase and hold full ownership of the listed artwork, NFT, and its use.</label>'+
 btn('Submit listing order')
}
function listing(){
 if(!s.user)return join();if(s.user.admin)return studio()
 if(s.user.balance<s.cfg.gas){
  return pop('Listing fee required',line('Listing fee','100 credits')+line('Available',cash(s.user.balance))+line('Shortfall',cash(Math.max(0,s.cfg.gas-s.user.balance)))+'<p>You need 100 credits for the listing fee. Deposit to the Ethereum address in Wallet so the house can fund this fee. Those deposited funds cannot be withdrawn.</p>'+btn('Deposit 100 credits','deposit()')+btn('Check balance again','checkListing()','')+btn('Back to studio','studio()',''))
 }
 listingCount=1
 pop('List artwork',listingForm(),()=>{})
 $('form').onsubmit=e=>{e.preventDefault();submitListing(e.target)}
}
function addArtwork(){
 if(listingCount>=8)return error(Error('You can include up to 8 artworks in one order.'))
 $('works').insertAdjacentHTML('beforeend',artworkBlock(listingCount++))
 $('count').value=String(listingCount)
}
function removeArtwork(i){
 const block=document.querySelector('[data-work="'+i+'"]')
 if(block)block.remove()
 listingCount=[...document.querySelectorAll('#works .work')].length
 ;[...document.querySelectorAll('#works .work')].forEach((el,n)=>{
  el.dataset.work=n
  el.querySelector('h3').textContent='Artwork '+(n+1)
  el.querySelectorAll('[name]').forEach(input=>input.name=input.name.replace(/\d+$/,String(n)))
  const worth=el.querySelector('.eth-worth');if(worth)worth.dataset.eth=n
  const remove=el.querySelector('button[type=button]');if(remove)remove.setAttribute('onclick','removeArtwork('+n+')')
 })
 $('count').value=String(listingCount)
}
function checkListingPhotos(form){
 let total=0
 for(const input of form.querySelectorAll('input[type=file]')){
  const photo=input.files[0]
  if(!photo)continue
  if(!['image/jpeg','image/png'].includes(photo.type)||photo.size>ART_PHOTO_MAX)throw Error('Upload a clear JPG or PNG photo of each artwork, up to 99 MB.')
  total+=photo.size
 }
 if(total>ART_ORDER_MAX)throw Error('Keep this listing order under 99.5 MB in total.')
}
async function submitListing(form){
 if(busy)return
 busy=true
 try{
  checkListingPhotos(form)
  const body=new FormData(form)
  body.set('count',String(listingCount))
  body.set('quote',String(s.cfg.gas))
  body.set('cents',String(s.cfg.cents))
  const result=await api('Art',body)
  await refresh()
  pop('Listing received',
   line('Order',esc(result.order_id))+
   line('Contract',esc(result.contract_id))+
   (result.artworks||[]).map(w=>line(esc(w.title),contractWorth(w.amount,Math.round(Number(w.dollars)*100)))).join('')+
   '<p>The listing fee has been paid. Each artwork is entered into the private smart contract for this order. NFT Art House purchases the work and controls full ownership of the artwork, the NFT, and its use. Paid contract amounts will be recorded in USD with the equivalent ETH worth.</p>'+
   btn('Back to studio','studio()'))
 }catch(e){error(e)}finally{busy=false}
}
const labels=['Ethereum wallet','Bank · Nigeria','Bank · Ghana'];
function displayRecord(v){
 return v.replace(/Test (?=ETH wallet|bank)/g,'Virtual ').replace(/TEST-ETH-([A-Z0-9]+)-VOID/g,'Credit reference $1');
}
function walletStats(){
 const {deposits,held,earnings}=s.user.stats
 return line('Listing funds',cash(s.user.listingFunds||0))+line('Withdrawable contract proceeds',contractWorth(s.user.withdrawable||0))+line('Pending listing-fee deposits',cash(deposits))+line('Listed artwork contract proceeds',contractWorth(earnings))+line('Reserved for withdrawal',contractWorth(held))+sub('Deposits cover the listing fee and cannot be withdrawn. Only contract proceeds from listed artworks can be withdrawn, in USD with the equivalent ETH worth.')
}
async function copyWallet(){
 try{await navigator.clipboard.writeText(s.user.address);$('copied').textContent='Wallet ID copied.'}
 catch{$('address').select();$('copied').textContent='Press and hold the ID to copy.'}
}
function deposit(){
 pop('Fund the listing fee',depositQR(s.cfg)+line('Network',esc(s.cfg.network))+
 '<label>Ethereum address<input id=address readonly value="'+esc(s.user.address)+'"></label>'+btn('Copy address','copyWallet()','')+
 '<div id=copied role=status></div><p>Send the listing-fee deposit to this Ethereum address, then enter the amount for review. These funds cover the listing fee and cannot be withdrawn.</p>'+amount('Listing fee amount')+btn('Submit deposit')+btn('Back to wallet','wallet()',''),d=>send('Deposit',{...d,address:s.user.address,cents:s.cfg.cents},wallet))
}
function withdraw(){
 const available=s.user.withdrawable||0
 const rate=Number(s.cfg?.ethUsd)||0
 pop('Request withdrawal',line('Withdrawable contract proceeds',contractWorth(available))+line('Listing funds locked',cash(s.user.listingFunds||0))+'<p>Only contract proceeds from listed artworks can be withdrawn. Enter the amount in USD. The equivalent ETH worth is shown before you confirm. Deposit funds remain reserved for the listing fee.</p>'+field('Amount in USD','usd','type=number min=0.01 step=0.01')+'<div id=quote class=muted></div>'+select('Destination','title',labels)+btn('Review'),d=>{
 const usdAmount=Number(d.usd),ethAmount=rate?usdAmount/rate:0,n=Math.round(ethAmount*1e6),fee=s.cfg.mode==='Flat'?s.cfg.fee:Math.round(n*s.cfg.fee/10000);
 if(!(usdAmount>0)||n>available||fee>=n)return error(Error('Only contract proceeds from listed artworks can be withdrawn.'));
 pop('Confirm withdrawal',line('Amount',contractWorth(n,Math.round(usdAmount*100)))+line('Fee',contractWorth(fee))+line('Net',contractWorth(n-fee))+sub(esc(d.title))+btn('Submit request'),()=>send('Withdrawal',{amount:(n/1e6).toFixed(6),title:d.title,quote:fee,cents:s.cfg.cents},wallet))
 })
}
m.addEventListener('input',e=>{
 if(e.target.name==='usd'&&$('quote')){
  const rate=Number(s.cfg?.ethUsd)||0
  $('quote').textContent=e.target.value&&rate?'Equivalent · '+(Number(e.target.value)/rate).toFixed(6)+' ETH':''
 }
 if(e.target.name==='amount'&&$('quote'))$('quote').textContent=e.target.value?'Listing fee amount entered.':''
 if(/^dollars\d+$/.test(e.target.name)){
  const box=document.querySelector('[data-eth="'+e.target.name.slice(7)+'"]')
  if(box)box.textContent=ethWorth(e.target.value)
 }
})
m.addEventListener('change',e=>{
 if(e.target.type==='file'&&/^photo\d+$/.test(e.target.name)&&e.target.files[0]){
  try{checkListingPhotos(e.target.form)}catch(err){error(err);e.target.value=''}
 }
})
s.works=[...collection];render();refresh().then(()=>{if(s.user&&!s.user.admin)studio()}).catch(error)

async function checkListing(){try{await refresh();listing()}catch(e){error(e)}}
