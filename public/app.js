let s={works:[],items:[],log:[],artists:[]},slide=0,expanded=false;
const $=id=>document.getElementById(id),m=$('modal'),esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),round=v=>+v.toFixed(8),usd=v=>Desk.price(s.cfg||{cents:100},v),eth=v=>round(v)+' '+(v===1?t('creditWord'):t('creditsWord')),money=v=>eth(v)+' · '+usd(v)
function pop(title,html,fn){m.innerHTML='<div class=row><h2>'+title+'</h2><button class=close aria-label="'+t('close')+'" onclick="modal.close()">×</button></div>'+(fn?'<form id=form>'+html+'<div class=error role=alert id=err></div></form>':html);if(fn)$('form').onsubmit=e=>{e.preventDefault();fn(Object.fromEntries(new FormData(e.target)))};if(!m.open)m.showModal();m.scrollTop=0}
const btn=(title,action='',style='dark')=>'<button class="pill full '+style+'" '+(action?'type=button onclick="'+action+'"':'type=submit')+'>'+title+'</button>',field=(title,key,attr='')=>'<label>'+title+'<input required name="'+key+'" '+attr+'></label>',amount=(title=t('amount'))=>field(title,'amount','type=number min=0.000001 step=0.000001 max=999999.999999 ')+'<div id=quote class=muted></div>',select=(title,key,values,attr='')=>'<label>'+title+'<select name="'+key+'" '+attr+'>'+values.map(v=>'<option>'+v+'</option>').join('')+'</select></label>',line=(l,r)=>'<div class="line row"><div>'+l+'</div>'+r+'</div>',sub=t=>'<div class=muted>'+t+'</div>',catalog=()=>s.works,id=w=>s.works.indexOf(w),pic=w=>'<img loading=lazy src="'+w.img+'" alt="'+esc(w.t)+'">'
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
const mark=document.querySelector('.label span');if(mark)mark.innerHTML=coin
function pageName(){return document.body.dataset.page||'home'}
function go(path){
 closeSiteNav()
 if(m&&m.open)m.close()
 const here=location.pathname.endsWith('index.html')?'/':location.pathname
 if(here===path){window.scrollTo(0,0);paint();return}
 location.assign(path)
}
function home(){go('/')}
function toggleSiteNav(force){
 const nav=document.getElementById('site-nav'),btn=document.querySelector('.hamburger')
 if(!nav||!btn)return
 const open=force==null?!nav.classList.contains('open'):!!force
 nav.classList.toggle('open',open)
 btn.setAttribute('aria-expanded',open?'true':'false')
}
function closeSiteNav(){toggleSiteNav(false)}
function heart(w){return '<button class=heart aria-label="'+t('favoriteWork',{title:esc(w.t)})+'" aria-pressed="'+!!w.liked+'" onclick="favorite('+id(w)+')">'+icon('heart')+'</button>'}
function workPlace(w){return w.illustration?t('houseCollection'):((w.purchased?t('purchasedByHouse'):t('listed'))+(w.address?' · '+w.address:''))}
function kindLabel(k){return t({Art:'kindArt',Deposit:'kindDeposit',Withdrawal:'kindWithdrawal'}[k]||k)}
function stateLabel(st){return t({Pending:'statePending',Listed:'stateListed',Sold:'stateSold',Rejected:'stateRejected',Approved:'stateApproved'}[st]||st)}
function noteLabel(v){
 v=displayRecord(v)
 const pairs=[['Listing fee · ',t('noteListingFee')+' · '],['Withdrawal · listed artwork contract earnings',t('noteWithdrawal')],['Listing funds · cannot withdraw · ',t('noteListingFunds')+' · '],['Contract earnings · ',t('noteContractEarnings')+' · '],['Withdrawal returned · ',t('noteWithdrawalReturned')+' · '],['Adjustment · ',t('noteAdjustment')+' · ']]
 for(const [from,to] of pairs)if(v.startsWith(from))return to+v.slice(from.length)
 return v
}
function card(w){return '<article class=tile><button class=card onclick="detail('+id(w)+')">'+pic(w)+'<div class=meta><h3>'+esc(w.t)+'</h3>'+sub(t('byArtist',{name:esc(w.a)}))+'<div class=row><b>'+houseWorth(w)+'</b></div>'+sub(w.ref?t('collectionRef',{ref:w.ref}):esc(workPlace(w)))+'</div></button>'+heart(w)+'</article>'}
function paintHome(){
 if(!$('feature'))return
 const w=collection[slide]
 $('feature').innerHTML='<button class=feature-shot onclick="detail('+id(w)+')">'+pic(w)+'</button><div class=feature-cap><div><p class=kicker>'+t('nftCollection')+'</p><h2>'+esc(w.t)+'</h2>'+sub(t('byArtist',{name:esc(w.a)}))+'<b>'+houseWorth(w)+'</b></div><div class=controls><button aria-label="'+t('previous')+'" onclick="move(-1)">'+icon('prev')+'</button><button aria-label="'+t('next')+'" onclick="move(1)">'+icon('next')+'</button></div></div>'
 if($('cards'))$('cards').innerHTML=collection.slice(0,4).map(card).join('')
}
function paintCollection(){
 if(!$('cards'))return
 const q=($('searchbox')&&$('searchbox').value||'').toLowerCase()
 const list=catalog().filter(w=>(w.t+' '+w.a).toLowerCase().includes(q))
 $('cards').innerHTML=list.map(card).join('')||'<p class=muted>'+t('noMatching')+'</p>'
}
function paintSales(){
 if(!$('sales'))return
 const sold=s.works.filter(w=>w.purchased)
 $('sales').innerHTML=sold.map(w=>'<button class=record onclick="detail('+id(w)+')">'+pic(w)+'<span><strong>'+esc(w.t)+'</strong>'+sub(esc(w.a)+' · '+houseWorth(w))+'</span></button>').join('')||'<p class=muted>'+t('noContractSales')+'</p>'
}
function paintFavorites(){
 if(!$('cards'))return
 const saved=s.works.filter(w=>w.liked)
 $('cards').innerHTML=saved.map(card).join('')||'<p class=muted>'+t('tapHeart')+'</p>'
}
function accountGate(){return '<p class=muted>'+t('guideAccountP')+'</p><div class=actions>'+btn(t('signIn'),'login()')+btn(t('createArtistAccount'),'join()','')+'</div>'}
function paintAccount(){
 const el=$('desk');if(!el)return
 if(!s.user){el.innerHTML=accountGate();return}
 if(s.user.admin){location.replace('/admin');return}
 const u=s.user,name=pageName(),art=(s.items||[]).filter(r=>r.kind==='Art')
 if(name==='account'){
  el.innerHTML='<div class=account-stats><div class=box><div class=muted>'+t('listingFeeBalance')+'</div><div class=balance>'+cash(u.balance)+'</div></div><div class=box><div class=muted>'+t('withdrawableProceeds')+'</div><div class=balance>'+contractWorth(u.withdrawable||0)+'</div></div><div class=box><div class=muted>'+t('myArtwork')+'</div><div class=balance>'+art.length+'</div></div></div><div class=actions>'+btn(t('listArtwork'),'listing()')+btn(t('wallet'),"go('/wallet.html')",'')+'</div><p class=muted>'+esc(u.name)+(u.username?' · '+esc(u.username):'')+'</p>'
 }
 if(name==='artworks'){
  const q=($('mine')&&$('mine').value||'').toLowerCase()
  const shown=art.filter(r=>(r.title+' '+(r.description||'')+' '+r.state).toLowerCase().includes(q))
  el.innerHTML=shown.length?'<div class=portfolio>'+shown.map(r=>'<a href="/api/image/'+r.id+'" target=_blank rel=noopener><img alt="'+esc(r.title)+'" src="/api/image/'+r.id+'"><h3>'+esc(r.title)+'</h3>'+sub(stateLabel(r.state)+' · '+contractWorth(r.amount,r.dollars))+(r.description?sub(esc(r.description)):'')+'</a>').join('')+'</div>':'<p class=muted>'+t('startCollectionHint')+'</p>'
 }
 if(name==='wallet'){
  el.innerHTML='<div class=box><div class=balance>'+contractWorth(u.withdrawable||0)+'</div>'+sub(t('withdrawableProceeds'))+walletStats()+'<div class=actions>'+btn(t('deposit'),'deposit()')+btn(t('withdraw'),'withdraw()','')+'</div></div><h2>'+t('requests')+'</h2><div class=box>'+(s.items.filter(r=>r.kind!=='Art').map(row).join('')||sub(t('noRequests')))+'</div>'
 }
 if(name==='activity'){
  const rows=s.log.length?s.log.map(r=>line(esc(noteLabel(r.note))+sub(r.stamp+' UTC'),/Contract earnings|Withdrawal/.test(r.note)?contractWorth(Math.abs(r.amount)):cash(r.amount))).join(''):sub(t('noActivity'))
  el.innerHTML='<div class=box>'+rows+'</div>'
 }
 if(name==='profile'){
  el.innerHTML='<div class=box>'+line(t('fullName'),esc(u.name))+line(t('username'),esc(u.username||''))+line(t('artistRole'),t('artistRole'))+line(t('listingFeeBalance'),cash(u.balance))+line(t('listingFunds'),cash(u.listingFunds||0))+line(t('withdrawableProceeds'),contractWorth(u.withdrawable||0))+line(t('walletAddress'),esc(u.address||''))+sub(t('profileNote'))+btn(t('signOut'),'logout()','')+'</div>'
 }
}
function paint(){
 const signup=$('signup')
 if(signup)signup.textContent=s.user?(s.user.admin?'Admin':t('studio')):t('signUp')
 const name=pageName()
 if(name==='home')paintHome()
 else if(name==='collection')paintCollection()
 else if(name==='sales')paintSales()
 else if(name==='favorites')paintFavorites()
 else if(['account','artworks','wallet','activity','profile'].includes(name))paintAccount()
}
function render(){paint()}
function searchArt(fav=false){go(fav?'/favorites.html':'/collection.html')}
function move(n){slide=(slide+n+collection.length)%collection.length;render()}
function gallery(){go('/collection.html')}
function favorite(i){const w=s.works[i];w.liked=!w.liked;localStorage.setItem('fav-'+w.img,w.liked?'1':'0');render()}
async function api(path,data){
 const init=data?{method:'POST',body:data instanceof FormData?data:asForm(data),headers:{'X-House':'pilot'}}:{};
 const res=await fetch('/api/'+path,init);
 const value=await res.json();
 if(!res.ok)throw Error(value.error?.includes('OWNER_KEY')?t('setupOpenGallery'):value.error||t('tryAgain'));
 return value
}
function asForm(obj){let f=new FormData();for(const [k,v] of Object.entries(obj))f.append(k,v);return f}
function error(e){const box=m&&m.open?m:($('notice')||$('desk')||document.body);let el=box.querySelector('.error')||box.appendChild(document.createElement('p'));el.className='error';el.textContent=e.message}
async function refresh(){
 const result=await api('state');
 s={...result,joined:!!result.user,works:[...(result.works||[]).map(r=>({img:'/api/image/'+r.id,a:r.name,t:r.title,p:r.amount/1e6,dollars:r.dollars,address:r.stamp.slice(0,10),purchased:r.state==='Sold'})),...collection]};
 s.works.forEach(w=>w.liked=localStorage.getItem('fav-'+w.img)==='1');
 slide=0;render();
 const note=$('notice');if(note)note.textContent=s.user?'Signed in as '+(s.user.username||s.user.name):'';
}
let busy=false;
async function send(path,data,next=studio){
 if(busy)return;
 busy=true;
 try{await api(path,data);await refresh();next()}catch(e){error(e)}finally{busy=false}
}
function auth(path){
 const login=path==='login';
 if(!s.cfg||s.setup)return pop(t('accountAccess'),'<p>'+t('setupPending')+'</p>'+btn(t('exploreArt'),'gallery()'));
 if(!login&&s.paused)return pop(t('registrationPaused'),btn(t('signIn'),'login()'));
 pop(login?t('artistSignIn'):t('artistSignUp'),
 (login?'':field(t('fullName'),'name','maxlength=70 autocomplete=name'))+
 field(login?t('usernameOrEmail'):t('username'),'username','autocomplete=username autocapitalize=none spellcheck=false '+(login?'maxlength=150':'pattern="[A-Za-z0-9_]{3,30}" maxlength=30 placeholder="'+t('usernameHint')+'"'))+
 field(t('password'),'password','type=password minlength=12 maxlength=128 placeholder="'+t('passwordMin')+'" autocomplete='+(login?'current-password':'new-password'))+
 (login?'':field(t('confirmPassword'),'confirm','type=password minlength=12 maxlength=128 autocomplete=new-password'))+
 '<p class=muted>'+t('usernameAppears')+' <a href=/privacy.html>'+t('privacyPolicy')+'</a> · <a href=/terms.html>'+t('termsOfUse')+'</a></p>'+btn(login?t('signIn'):t('createAccount'))+btn(login?t('createArtistAccount'):t('signInInstead'),login?'join()':'login()',''),d=>{if(!login&&d.password!==d.confirm)return error(Error(t('passwordsMismatch')));send(path,d,home)})
}
function login(){auth('login')}
function join(){if(s.user)return studio();auth('signup')}
function logout(){send('logout',{},()=>{location.assign('/')})}
function menu(){
 pop(t('menu'),[[t('collection'),'gallery()'],[t('favorites'),'searchArt(true)'],[t('howItWorks'),'guide()'],[t('studio'),'studio()'],[t('wallet'),'wallet()'],[t('sales'),'historyView()'],s.user?[t('signOut'),'logout()']:[t('signIn'),'login()']].map(a=>btn(...a,'')).join(''))
}
function guide(){go('/guide.html')}
function detail(i){
 const w=s.works[i];
 const price=houseWorth(w)
 pop(esc(w.t),pic(w).replace('<img','<img class=detail')+line(t('artist'),esc(w.a))+line(t('contractAmount'),price)+sub(esc(workPlace(w)))+(w.ref?line(t('collectionReference'),w.ref):'')+btn(w.liked?t('removeFavorites'):t('saveFavorites'),'favorite('+i+');detail('+i+')'))
}
function historyView(){go('/sales.html')}
const cash=n=>eth(n/1e6),balance=()=>'<div class=balance>'+cash(s.user.balance)+'</div>'+sub(t('listingFeeBalance'))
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
const file=field(t('photoListing'),'photo','type=file accept="image/jpeg,image/png"');
function row(r,i){
 const media=(r.kind==='Withdrawal'||(r.kind==='Deposit'&&/^(HOUSE-|0x)/i.test(r.title)))?'':'<a target=_blank rel=noopener href="/api/image/'+r.id+'"><img alt="'+t('viewUpload')+'" src="/api/image/'+r.id+'"></a>';
 const value=r.kind==='Art'||r.kind==='Withdrawal'?contractWorth(r.amount,r.dollars)+(r.kind==='Withdrawal'?' · '+t('netPrefix',{amount:contractWorth(r.amount-r.fee)}):''):cash(r.amount)
 return '<div class=line><div class=row>'+media+'<div>'+esc(r.kind==='Art'?r.title:displayRecord(r.title))+sub(esc(r.name)+' · '+kindLabel(r.kind)+' · '+stateLabel(r.state))+sub(r.stamp+' UTC')+sub(value)+(r.description?sub(esc(r.description)):'')+(r.order_id?sub(t('order')+' '+esc(r.order_id)+' · '+t('contract')+' '+esc(r.contract_id||'')):'')+'</div></div>'+'</div>'
}
function studio(){if(s.user&&s.user.admin)return location.assign('/admin');go('/account.html')}
function wallet(){go('/wallet.html')}
function openDesk(page){
 if(s.user&&s.user.admin)return location.assign('/admin')
 go({Studio:'/account.html',Artworks:'/artworks.html',Wallet:'/wallet.html',Activity:'/activity.html',Profile:'/profile.html'}[page]||'/account.html')
}
function findMine(v){document.querySelectorAll('.portfolio a').forEach(a=>a.hidden=!a.textContent.toLowerCase().includes(v.toLowerCase()))}
function allArt(){openDesk('Artworks')}
async function syncDesk(){try{await refresh()}catch(e){error(e)}}
let listingCount=1
const ethWorth=dollars=>{
 const rate=Number(s.cfg?.ethUsd)||0
 if(!rate||!(Number(dollars)>0))return t('enterDollarPrice')
 return t('worthAtRate',{eth:(Number(dollars)/rate).toFixed(6),rate:'$'+rate.toLocaleString('en-US',{maximumFractionDigits:2})})
}
function artworkBlock(i){
 const today=new Date().toISOString().slice(0,10)
 return '<div class=work data-work="'+i+'"><h3>'+t('artworkN',{n:i+1})+'</h3>'+
 field(t('title'),'title'+i,'maxlength=65')+
 '<label>'+t('description')+'<textarea required name="description'+i+'" maxlength=500 rows=3></textarea></label>'+
 field(t('photoListing'),'photo'+i,'type=file accept="image/jpeg,image/png"')+
 field(t('completedDate'),'completed'+i,'type=date max="'+today+'"')+
 field(t('askingPrice'),'dollars'+i,'type=number min=0.01 step=0.01 max=999999.99 inputmode=decimal')+
 '<div class="muted eth-worth" data-eth="'+i+'">'+ethWorth('')+'</div>'+
 '<label>'+t('originalOrReseller')+'<select required name="holder'+i+'"><option value="Original owner">'+t('originalOwner')+'</option><option value="Reseller">'+t('reseller')+'</option></select></label>'+
 (i?'<button class="pill full" type=button onclick="removeArtwork('+i+')">'+t('removeArtwork')+'</button>':'')+
 '</div>'
}
function listingForm(){
 return '<div class=note>'+t('listingNote')+'</div>'+
 '<p>'+t('listingIntro')+'</p>'+
 '<div id=works>'+artworkBlock(0)+'</div>'+
 '<input type=hidden name=count id=count value="1">'+
 btn(t('addAnother'),'addArtwork()','')+
 line(t('listingFeeOrder'),t('hundredCredits'))+
 '<p class=muted>'+(s.cfg.ethUsdSource==='configured'?t('ethWorthNoteOf',{rate:'$'+Number(s.cfg.ethUsd).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}):t('ethWorthNote'))+'</p>'+
 '<label><input required name=rights type=checkbox style="display:inline;width:auto"> '+t('confirmRights')+'</label>'+
 btn(t('submitListing'))
}
function listing(){
 if(!s.user)return join();if(s.user.admin)return studio()
 if(s.user.balance<s.cfg.gas){
  return pop(t('listingFeeRequired'),line(t('listingFee'),t('hundredCredits'))+line(t('available'),cash(s.user.balance))+line(t('shortfall'),cash(Math.max(0,s.cfg.gas-s.user.balance)))+'<p>'+t('listingFeeNeed')+'</p>'+btn(t('deposit100'),'deposit()')+btn(t('checkBalance'),'checkListing()','')+btn(t('backToStudio'),'studio()',''))
 }
 listingCount=1
 pop(t('listArtwork'),listingForm(),()=>{})
 $('form').onsubmit=e=>{e.preventDefault();submitListing(e.target)}
}
function addArtwork(){
 if(listingCount>=8)return error(Error(t('maxArtworks')))
 $('works').insertAdjacentHTML('beforeend',artworkBlock(listingCount++))
 $('count').value=String(listingCount)
}
function removeArtwork(i){
 const block=document.querySelector('[data-work="'+i+'"]')
 if(block)block.remove()
 listingCount=[...document.querySelectorAll('#works .work')].length
 ;[...document.querySelectorAll('#works .work')].forEach((el,n)=>{
  el.dataset.work=n
  el.querySelector('h3').textContent=t('artworkN',{n:n+1})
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
  if(!['image/jpeg','image/png'].includes(photo.type)||photo.size>ART_PHOTO_MAX)throw Error(t('photoTooLarge'))
  total+=photo.size
 }
 if(total>ART_ORDER_MAX)throw Error(t('orderTooLarge'))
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
  pop(t('listingReceived'),
   line(t('order'),esc(result.order_id))+
   line(t('contract'),esc(result.contract_id))+
   (result.artworks||[]).map(w=>line(esc(w.title),contractWorth(w.amount,Math.round(Number(w.dollars)*100)))).join('')+
   '<p>'+t('listingPaid')+'</p>'+
   btn(t('backToStudio'),'studio()'))
 }catch(e){error(e)}finally{busy=false}
}
const COUNTRIES=["Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Antigua and Barbuda", "Argentina", "Armenia", "Australia", "Austria", "Azerbaijan", "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin", "Bhutan", "Bolivia", "Bosnia and Herzegovina", "Botswana", "Brazil", "Brunei", "Bulgaria", "Burkina Faso", "Burundi", "Cabo Verde", "Cambodia", "Cameroon", "Canada", "Central African Republic", "Chad", "Chile", "China", "Colombia", "Comoros", "Congo", "Costa Rica", "Croatia", "Cuba", "Cyprus", "Czechia", "Democratic Republic of the Congo", "Denmark", "Djibouti", "Dominica", "Dominican Republic", "Ecuador", "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea", "Estonia", "Eswatini", "Ethiopia", "Fiji", "Finland", "France", "Gabon", "Gambia", "Georgia", "Germany", "Ghana", "Greece", "Grenada", "Guatemala", "Guinea", "Guinea-Bissau", "Guyana", "Haiti", "Honduras", "Hungary", "Iceland", "India", "Indonesia", "Iran", "Iraq", "Ireland", "Israel", "Italy", "Ivory Coast", "Jamaica", "Japan", "Jordan", "Kazakhstan", "Kenya", "Kiribati", "Kosovo", "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon", "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania", "Luxembourg", "Madagascar", "Malawi", "Malaysia", "Maldives", "Mali", "Malta", "Marshall Islands", "Mauritania", "Mauritius", "Mexico", "Micronesia", "Moldova", "Monaco", "Mongolia", "Montenegro", "Morocco", "Mozambique", "Myanmar", "Namibia", "Nauru", "Nepal", "Netherlands", "New Zealand", "Nicaragua", "Niger", "Nigeria", "North Korea", "North Macedonia", "Norway", "Oman", "Pakistan", "Palau", "Palestine", "Panama", "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Poland", "Portugal", "Qatar", "Romania", "Russia", "Rwanda", "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines", "Samoa", "San Marino", "Sao Tome and Principe", "Saudi Arabia", "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore", "Slovakia", "Slovenia", "Solomon Islands", "Somalia", "South Africa", "South Korea", "South Sudan", "Spain", "Sri Lanka", "Sudan", "Suriname", "Sweden", "Switzerland", "Syria", "Taiwan", "Tajikistan", "Tanzania", "Thailand", "Timor-Leste", "Togo", "Tonga", "Trinidad and Tobago", "Tunisia", "Turkey", "Turkmenistan", "Tuvalu", "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom", "United States", "Uruguay", "Uzbekistan", "Vanuatu", "Vatican City", "Venezuela", "Vietnam", "Yemen", "Zambia", "Zimbabwe"];
const NETWORKS=["Ethereum", "Bitcoin", "Solana", "Tron", "BNB Smart Chain", "Polygon", "Arbitrum", "Base", "Avalanche", "Litecoin", "USDT (ERC-20)", "USDT (TRC-20)", "USDC (ERC-20)"];
const labels=['Ethereum wallet','Bank · Nigeria','Bank · Ghana','Bank transfer','Crypto'];
const destKeys=['destEth','destNigeria','destGhana','bankTransfer','cryptoPayout']
function destLabel(v){const i=labels.indexOf(v);return i>=0?t(destKeys[i]):displayRecord(v)}
function displayRecord(v){
 return String(v).replace(/Test (?=ETH wallet|bank)/g,'Virtual ').replace(/TEST-ETH-([A-Z0-9]+)-VOID/g,'Credit reference $1');
}
function walletStats(){
 const {deposits,held,earnings}=s.user.stats
 return line(t('listingFunds'),cash(s.user.listingFunds||0))+line(t('withdrawableProceeds'),contractWorth(s.user.withdrawable||0))+line(t('pendingDeposits'),cash(deposits))+line(t('listedProceeds'),contractWorth(earnings))+line(t('reservedWithdrawal'),contractWorth(held))+sub(t('walletStatsNote'))
}
async function copyWallet(){
 try{await navigator.clipboard.writeText(s.user.address);$('copied').textContent=t('walletCopied')}
 catch{$('address').select();$('copied').textContent=t('walletCopyHint')}
}
function deposit(){
 pop(t('fundListingTitle'),depositQR(s.cfg)+line(t('network'),esc(s.cfg.network))+
 '<label>'+t('ethereumAddress')+'<input id=address readonly value="'+esc(s.user.address)+'"></label>'+btn(t('copyAddress'),'copyWallet()','')+
 '<div id=copied role=status></div><p>'+t('depositInstructions')+'</p>'+amount(t('listingFeeAmount'))+btn(t('submitDeposit'))+btn(t('backToWallet'),'wallet()',''),d=>send('Deposit',{...d,address:s.user.address,cents:s.cfg.cents},wallet))
}
function syncPayout(){
 const method=$('payout-method')?.value
 const bank=$('bank-panel'),crypto=$('crypto-panel'),amount=$('amount-block'),fields=$('bank-fields')
 if(!method||!bank)return
 bank.hidden=method!=='bank'
 crypto.hidden=method!=='crypto'
 if(fields)fields.hidden=method!=='bank'||!$('country').value
 if(amount)amount.hidden=method==='bank'?!$('country').value:false
 const usd=document.querySelector('#form [name=usd]')
 if(usd)usd.dispatchEvent(new Event('input',{bubbles:true}))
}
function withdraw(){
 const available=s.user.withdrawable||0
 const opt=(list,blank)=>'<option value="">'+blank+'</option>'+list.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('')
 const input=(title,key,attr='')=>'<label>'+title+'<input name="'+key+'" '+attr+'></label>'
 pop(t('requestWithdrawal'),line(t('withdrawableProceeds'),contractWorth(available))+line(t('listingFundsLocked'),cash(s.user.listingFunds||0))+'<p>'+t('withdrawInstructions')+'</p>'+
  '<label>'+t('payoutMethod')+'<select name=method id=payout-method><option value=bank>'+t('bankTransfer')+'</option><option value=crypto>'+t('cryptoPayout')+'</option></select></label>'+
  '<div id=bank-panel><label>'+t('selectCountry')+'<select name=country id=country>'+opt(COUNTRIES,t('chooseCountry'))+'</select></label><div id=bank-fields hidden>'+
  input(t('bankName'),'bank','maxlength=80')+input(t('accountNumber'),'account','maxlength=42 autocapitalize=off')+input(t('holderName'),'holder','maxlength=80')+
  input(t('swiftCode'),'swift','maxlength=11 autocapitalize=characters')+
  '<label>'+t('transferInfo')+'<textarea name=note maxlength=300 rows=3 placeholder="'+esc(t('transferInfoHint'))+'"></textarea></label></div></div>'+
  '<div id=crypto-panel hidden>'+input(t('cryptoAddress'),'address','maxlength=128 autocapitalize=off spellcheck=false')+'<label>'+t('cryptoNetwork')+'<select name=network>'+opt(NETWORKS,t('chooseNetwork'))+'</select></label></div>'+
  '<div id=amount-block hidden>'+input(t('amountUsd'),'usd','type=number min=0.01 step=0.01 inputmode=decimal')+'<div id=quote class=muted></div></div>'+btn(t('review')),d=>{
 const method=d.method==='crypto'?'crypto':'bank'
 const rate=Number(s.cfg?.ethUsd)||0
 const cents=Math.round(Number(d.usd)*100)
 const ethCents=Math.round(rate*100)
 const usdAmount=cents/100
 const n=ethCents?Math.round(cents*1e6/ethCents):0
 const fee=s.cfg.mode==='Flat'?s.cfg.fee:Math.round(n*s.cfg.fee/10000)
 if(!(usdAmount>0)||!rate||n>available||fee>=n)return error(Error(t('onlyProceeds')))
 if(method==='bank'){
  if(!d.country)return error(Error(t('chooseCountry')))
  if(!String(d.bank||'').trim()||!String(d.account||'').trim()||!String(d.holder||'').trim())return error(Error(t('payoutDetailsMissing')))
  if(String(d.swift||'').trim()&&!/^[A-Za-z0-9]{8,11}$/.test(String(d.swift).trim()))return error(Error(t('swiftInvalid')))
 }else if(!String(d.address||'').trim()||!d.network)return error(Error(t('payoutDetailsMissing')))
 const detail=method==='bank'
  ?[t('bankTransfer'),d.country,String(d.bank).trim(),String(d.account).trim(),String(d.holder).trim(),String(d.swift||'').trim(),String(d.note||'').trim()].filter(Boolean).map(esc).join('<br>')
  :esc(t('cryptoPayout'))+'<br>'+esc(d.network)+'<br>'+esc(String(d.address).trim())
 pop(t('confirmWithdrawal'),line(t('balancePreview'),contractWorth(available))+line(t('amount'),contractWorth(n,Math.round(usdAmount*100)))+line(t('ethWorthPreview'),(usdAmount/rate).toLocaleString('en-US',{maximumFractionDigits:6})+' ETH')+line(t('fee'),contractWorth(fee))+line(t('net'),contractWorth(n-fee))+'<div class=note>'+detail+'</div>'+btn(t('submitRequest')),()=>send('Withdrawal',{method,usd:usdAmount.toFixed(2),amount:(n/1e6).toFixed(6),quote:fee,cents:s.cfg.cents,country:method==='bank'?d.country:'',bank:d.bank||'',account:d.account||'',holder:d.holder||'',swift:d.swift||'',note:d.note||'',address:method==='crypto'?d.address:'',network:method==='crypto'?d.network:''},wallet))
 })
 syncPayout()
}
function onLangChange(){
 applyI18n()
 paint()
 if(m&&m.open)m.close()
}
if(m)m.addEventListener('input',e=>{
 if(e.target.name==='usd'&&$('quote')){
  const rate=Number(s.cfg?.ethUsd)||0
  const cents=Math.round(Number(e.target.value)*100)
  const ethCents=Math.round(rate*100)
  const available=s.user?.withdrawable||0
  const bits=[esc(t('balancePreview')+' · '+contractWorth(available))]
  if(cents>0&&ethCents){
   const usdAmount=cents/100
   const eth=Math.round(cents*1e6/ethCents)/1e6
   bits.push(esc(t('ethWorthPreview')+' · '+usdAmount.toLocaleString('en-US',{style:'currency',currency:'USD'})+' · '+eth.toLocaleString('en-US',{maximumFractionDigits:6})+' ETH'))
  }
  $('quote').innerHTML=bits.join('<br>')
 }
 if(e.target.name==='amount'&&$('quote'))$('quote').textContent=e.target.value?t('listingFeeEntered'):''
 if(/^dollars\d+$/.test(e.target.name)){
  const box=document.querySelector('[data-eth="'+e.target.name.slice(7)+'"]')
  if(box)box.textContent=ethWorth(e.target.value)
 }
})
if(m)m.addEventListener('change',e=>{
 if(e.target.id==='payout-method'||e.target.id==='country')syncPayout()
 if(e.target.type==='file'&&/^photo\d+$/.test(e.target.name)&&e.target.files[0]){
  try{checkListingPhotos(e.target.form)}catch(err){error(err);e.target.value=''}
 }
})
s.works=[...collection];paint();refresh().catch(error)

async function checkListing(){try{await refresh();listing()}catch(e){error(e)}}
