const $=id=>document.getElementById(id), root=$('root')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const credit=n=>(n/1e6).toLocaleString('en-US',{maximumFractionDigits:6})+' credits'
const contractWorth=(ethUnits,dollarCents)=>{
 const ethAmount=Number(ethUnits||0)/1e6
 const usdAmount=dollarCents!=null?Number(dollarCents)/100:ethAmount*(Number(data?.cfg?.ethUsd)||0)
 return usdAmount.toLocaleString('en-US',{style:'currency',currency:'USD'})+' · '+ethAmount.toLocaleString('en-US',{maximumFractionDigits:6})+' ETH'
}
const clean=v=>esc(v).replace(/Test (?=ETH wallet|bank)/g,'Virtual ').replace(/TEST-ETH-([A-Z0-9]+)-VOID/g,'Credit reference $1')
const tabs=['Inbox','Artworks','Deposits','Withdrawals','Artists','Ledger','Audit','Settings']
let data,tab='Inbox',busy=false,visible=[],limit=30
const button=(text,fn,cls='')=>'<button type=button class="'+cls+'" onclick="'+fn+'">'+text+'</button>'
const field=(title,key,attrs='')=>'<label>'+title+'<input required name="'+key+'" '+attrs+'></label>'
async function run(path='state',values){
 if(busy)return
 busy=true
 $('message').textContent=''
 try{
  if(values){
   const body=new FormData()
   for(const [k,v] of Object.entries(values))body.append(k,v)
   const res=await fetch('/api/'+path,{method:'POST',headers:{'X-House':'pilot'},body})
   if(!res.ok)throw Error((await res.json()).error)
  }
  const res=await fetch('/api/state',{cache:'no-store'})
  data=await res.json()
  if(!res.ok)throw Error(data.error)
  if(!data.user?.admin){login();return}
  $('actions').innerHTML=button('Refresh','run()')+button('Sign out','signout()')
  show(tab)
  if(values)$('message').textContent='Saved · '+(values.state==='Sold'?'Artist credited.':'Records updated.')
 }catch(e){$('message').textContent=e.message;if(root.textContent==='Opening admin…')root.innerHTML=button('Retry','run()')}
 finally{busy=false}
}
function signout(){tab='Inbox';run('logout',{})}
function bind(path,extra={}){
 $('entry').onsubmit=e=>{e.preventDefault();run(path,{...Object.fromEntries(new FormData(e.target)),...extra})}
}
function login(){
 $('actions').innerHTML=''
 const setup=data.setup
 if(data.user){root.innerHTML='<h1>Artist session active</h1><p>Use a private browser window for admin or sign out here.</p>'+button('Sign out','signout()');return}
 if(setup&&!data.keyReady){root.innerHTML='<h1>Owner setup</h1><p>In Cloudflare, add OWNER_KEY as a Worker secret with at least 20 characters. Deploy and refresh this page.</p>'+button('Refresh','run()');return}
 root.innerHTML='<form id=entry><small>NFT ART HOUSE / ADMIN</small><h1>'+(setup?'Create owner account':'Admin login')+'</h1>'+
 (setup?field('Owner key','key','type=password autocomplete=off')+field('Full Name','name','maxlength=70'):'')+
 field(setup?'Username':'Username or previous email','username','autocapitalize=none autocomplete=username spellcheck=false')+
 field('Password','password','type=password minlength=12 maxlength=128 placeholder="At least 12 characters" autocomplete='+(setup?'new-password':'current-password'))+
 (setup?field('Confirm Password','confirm','type=password autocomplete=new-password'):'')+
 '<button class=on>'+(setup?'Create admin':'Sign in')+'</button></form>'
 bind(setup?'setup':'admin-login')
}
function show(name){
 tab=name;limit=30;document.documentElement.scrollTop=0
 const c=data.cfg
 const account='<h2>Account</h2><div class=box><h3>'+esc(data.user.name||'Owner')+'</h3><small>'+esc(data.user.username||'')+' · Administrator</small><small>'+Number(data.totals.pending||0)+' requests are waiting. Review listings, deposits, and bank or crypto withdrawals from this desk.</small></div>'
 const panels='<aside>'+account+'<h2>House settings</h2><div class=box><small>USD per credit</small><h3>'+Desk.price(c)+'</h3><small>Listing fee</small><h3>'+credit(c.gas)+'</h3><small>Network</small><h3>'+esc(c.network)+'</h3><small>Wallet address</small><h3>'+esc(c.address)+'</h3>'+button('Edit settings','show(tabs[7])')+'</div><h2>Recent activity</h2>'+data.actions.slice(0,4).map(x=>'<div class=box>'+clean(x.action)+'<small>'+x.stamp+' UTC</small></div>').join('')+'</aside>'
 root.innerHTML='<div class=shell>'+Desk.nav(tabs,name,'show')+'<div><div class=banner><h1>Admin desk</h1><span>'+Number(data.totals.pending||0)+' requests awaiting review</span>'+button('Review inbox','show(tabs[0])','lime')+'</div>'+Desk.info(c)+'<div class=stats>'+[['Pending',data.totals.pending||0],['Artists',data.artists.length],['Art sales',contractWorth(data.totals.sales)],['All requests',data.totals.requests]].map(([k,v])=>'<div><small>'+k+'</small>'+v+'</div>').join('')+'</div><div class=split><div><h2>'+name+'</h2><section id=panel></section></div>'+panels+'</div></div></div>'
 const active=root.querySelector('.chosen')
 if(active)active.parentNode.scrollLeft=active.offsetLeft-90
 if(name==='Settings')return settings()
 const states=name==='Artists'?['Active','Suspended']:name==='Artworks'?['Pending','Listed','Sold','Rejected']:['Deposits','Withdrawals'].includes(name)?['Pending','Approved','Rejected']:[]
 $('panel').innerHTML='<div class=row><input type=search id=q aria-label="Search" placeholder="Search '+name.toLowerCase()+'" oninput="filterRows()"><select id=filter aria-label="Status" onchange="filterRows()" '+(states.length?'':'hidden')+'><option value="">All statuses</option>'+states.map(t=>'<option>'+t+'</option>').join('')+'</select>'+button('Export JSON','downloadRows()')+'</div><p><small id=count></small></p><div id=rows></div>'
 filterRows()
}
function filterRows(){
 const source={Artists:data.artists,Ledger:data.log,Audit:data.actions,Inbox:data.items.filter(r=>r.state==='Pending')}[tab]||data.items.filter(r=>r.kind===({Artworks:'Art',Deposits:'Deposit',Withdrawals:'Withdrawal'})[tab])
 visible=source.filter(r=>{
  const artist=data.artists.find(a=>a.id===r.owner)
  return (!addrFilter()||addrFilter()===(r.state||(r.blocked?'Suspended':'Active')))&&[...Object.values(r),artist?.username].join(' ').toLowerCase().includes($('q').value.toLowerCase().trim())
 })
 function addrFilter(){return $('filter').value}
 $('count').textContent=visible.length+' results · UTC · '+(tab==='Artists'?'All accounts':tab==='Audit'?'Last 200 actions':tab==='Ledger'?'Last 500 entries':'Up to 500 recent requests across categories, pending first')
 $('rows').innerHTML=visible.slice(0,limit).map(row).join('')||'<article>No matching records.</article>'
 if(visible.length>limit)$('rows').innerHTML+=button('Show more','limit+=30;filterRows()')
}
function row(r,i){
 let html=''
 const artist=data.artists.find(a=>a.id===r.owner)
 if(tab==='Artists'){
  html='<h3>'+esc(r.name)+'</h3>'+esc(r.username)+' · '+credit(r.balance)+'<small>'+esc(r.address||'No deposit wallet')+' · '+(r.blocked?'Suspended':'Active')+'</small><div class=row>'+button('Adjust credits','adjust('+i+')','on')+button('Activity','activity('+i+')')+button(r.blocked?'Restore':'Suspend','access('+i+')','danger')+'</div>'
 }else if(tab==='Audit')html=clean(r.action)
 else if(tab==='Ledger')html=esc(r.name)+' · '+(/Contract earnings|Withdrawal/.test(r.note)?contractWorth(Math.abs(r.amount)):credit(r.amount))+'<br>'+clean(r.note)
 else{
  const art=r.kind==='Art', media=art||(r.kind==='Deposit'&&!/^(HOUSE-|0x)/i.test(r.title))
  const url='/api/image/'+encodeURIComponent(r.id)
  html=(media?'<a href="'+url+'" target=_blank rel=noopener><img loading=lazy alt="View upload" src="'+url+'"></a>':'')+
  '<small>'+r.kind+' · '+r.state+' · '+esc(artist?.username)+'</small><h3>'+(art?esc(r.title):clean(r.title))+'</h3>'+
  (art&&r.description?'<p>'+esc(r.description)+'</p>':'')+
  (art||r.kind==='Withdrawal'?contractWorth(r.amount,r.dollars):credit(r.amount))+
  (r.kind==='Deposit'?'<small>Listing-fee deposit. These funds cannot be withdrawn.</small>':'')+
  (r.kind==='Withdrawal'?' · Fee '+contractWorth(r.fee)+' · Net '+contractWorth(r.amount-r.fee)+'<small>Paid from listed-artwork contract proceeds only.</small>'+(r.description?'<p>'+esc(r.description)+'</p>':''):'')+
  (art&&r.completed?'<small>Completed '+esc(r.completed)+' · '+esc(r.holder||'')+'</small>':'')+
  (art&&r.order_id?'<small>Order '+esc(r.order_id)+' · Contract '+esc(r.contract_id||'')+'</small>':'')
  if(r.state==='Pending'||r.state==='Listed'){
   html+='<div class=row>'+button(art?'Approve &amp; credit':r.kind==='Deposit'?'Approve deposit':'Approve withdrawal','review('+i+','+(art?0:1)+')','on')+(art&&r.state==='Pending'?button('Publish only','review('+i+',2)'):'')+button('Reject','review('+i+',3)','danger')+'</div>'
  }
 }
 return '<article>'+html+(r.stamp?'<small>'+esc(r.stamp)+' UTC</small>':'')+'</article>'
}
function review(i,n){
 const r=visible[i],state=['Sold','Approved','Listed','Rejected'][n]
 if(confirm(['Purchase this work and record the contract proceeds','Approve this request','Publish without recording a purchase','Reject this request'][n]+' · '+(r.kind==='Art'||r.kind==='Withdrawal'?contractWorth(r.amount,r.dollars):credit(r.amount))+'?'))run('review',{id:r.id,state})
}
function activity(i){const id=visible[i].id;show('Ledger');$('q').value=id;filterRows()}
function access(i){
 const a=visible[i],action=a.blocked?'Restore':'Suspend'
 if(confirm(action+' access for '+a.username+'?'))run('access',{id:a.id,action})
}
function adjust(i){
 const a=visible[i];document.documentElement.scrollTop=0
 $('panel').innerHTML='<form id=entry><h2>'+esc(a.username)+'</h2>Available · '+credit(a.balance)+'<label>Action<select name=direction><option>Add</option><option>Remove</option></select></label>'+field('Amount in credits','amount','type=number min=0.000001 step=0.000001 max=999999')+field('Reason visible to artist','note','maxlength=100')+'<button class=on>Apply adjustment</button> '+button('Cancel','show(tab)')+'</form>'
 bind('adjust',{id:a.id})
}
function settings(){
 const c=data.cfg
 const dec='type=number inputmode=decimal max=999999.999999 min=0 step=0.000001 value='
 $('panel').innerHTML='<form id=entry><h3>Credit pricing</h3>'+
 field('USD estimate per credit','rate','type=number inputmode=decimal min=0.01 max=99999.99 step=0.01 value='+c.cents/100)+
 '<small id=preview></small><p>Fictional credits only. Updating the estimate leaves all balances unchanged.</p>'+
 '<h3>Listing fee</h3>'+field('Flat credits per listing order','gas',dec+c.gas/1e6)+
 '<small id=listingQuote></small><h3>Withdrawal fee</h3><label>Charge<select name=mode><option value=Flat>Flat fee in credits</option><option value=Percent>Percentage</option></select></label>'+
 '<label><span id=unit></span><input name=fee required type=number min=0 inputmode=decimal></label><small id=example></small>'+
 '<label><input type=checkbox name=paused '+(data.paused?'checked':'')+'> Pause artist registration</label><button class=on>Save settings</button></form>'+
 '<form id=details><h3>Shared wallet</h3>'+
 field('Network','network','maxlength=30 placeholder="Ethereum" autocomplete=off')+
 field('Wallet address','address','maxlength=42 autocomplete=off autocapitalize=off spellcheck=false value="'+esc(c.address)+'"')+
 '<small>Paste an Ethereum address starting with 0x followed by 40 hex characters. The existing HOUSE- ID also remains valid.</small>'+
 '<label>Upload QR code<input type=file id=qrfile accept="image/png,image/jpeg"></label><small>Upload a JPG or PNG QR for this deposit destination. Artists see the saved image. If the QR contains an Ethereum address or HOUSE- ID, that value fills the address field.</small><div role=status id=qrstatus></div><div id=qrpreview></div><button class=on id=savewallet>Save wallet details</button></form>'
 const address=$('details').elements.address
 $('details').elements.network.value=c.network
 let pendingQR=null,qrPreviewUrl=''
 const validAddress=v=>/^0x[0-9a-fA-F]{40}$/.test(v)||/^HOUSE-[A-Z0-9-]{3,24}$/.test(v)
 function previewQR(message){
  const ok=validAddress(address.value)
  $('savewallet').disabled=!ok
  if(qrPreviewUrl){$('qrpreview').innerHTML='<div style="text-align:center"><img class=depositqr alt="Uploaded deposit QR" src="'+qrPreviewUrl+'" style="width:174px;height:174px;object-fit:contain;background:white;margin:auto;display:block;float:none"></div>';$('qrstatus').textContent=message||'QR image ready to save.';return}
  if(c.qr&&!pendingQR){$('qrpreview').innerHTML=depositQR(c);$('qrstatus').textContent=message||(ok?'':'Enter an Ethereum address starting with 0x followed by 40 hex characters.');return}
  const code=mockQR(address.value)
  $('qrpreview').innerHTML=code
  $('qrstatus').textContent=message||(ok?'':'Enter an Ethereum address starting with 0x followed by 40 hex characters.')
 }
 previewQR()
 address.oninput=()=>previewQR()
 $('qrfile').onchange=async event=>{
  const file=event.target.files[0]
  if(!file)return
  const save=$('savewallet'),status=$('qrstatus')
  save.disabled=true;address.readOnly=true;event.target.disabled=true
  status.textContent='Reading QR…'
  try{
   if(!['image/jpeg','image/png'].includes(file.type)||file.size>4000000)throw Error('Choose a PNG or JPG under 4 MB.')
   if(qrPreviewUrl)URL.revokeObjectURL(qrPreviewUrl)
   pendingQR=file;qrPreviewUrl=URL.createObjectURL(file)
   let filled=''
   try{
    const image=await createImageBitmap(file)
    const ratio=Math.min(1,1200/Math.max(image.width,image.height))
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio))
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close()
    const code=jsQR(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height)
    const value=String(code?.data||'').trim().replace(/^ethereum:/i,'')
    if(validAddress(value)){address.value=value;filled=' Address filled from the QR.'}
   }catch{}
   if(!address.isConnected)return
   previewQR('QR image selected. Save wallet details to show it to artists.'+filled)
  }catch(err){pendingQR=null;if(qrPreviewUrl){URL.revokeObjectURL(qrPreviewUrl);qrPreviewUrl=''}status.textContent=err.message;if(address.isConnected)previewQR(err.message)}
  finally{address.readOnly=false;event.target.disabled=false;previewQR($('qrstatus').textContent)}
 }
 const f=$('entry'),e=f.elements
 const values={Flat:'0',Percent:'0'}
 values[c.mode]=String(c.fee/(c.mode==='Flat'?1e6:100))
 e.mode.value=c.mode
 function preview(){
  const rate=Math.round(e.rate.value*100),flat=e.mode.value==='Flat',fee=Number(e.fee.value)
  $('preview').textContent=e.rate.validity.valid?'10 credits ≈ '+Desk.price({cents:rate},10):'Enter a positive USD estimate.'
  $('listingQuote').textContent=e.rate.validity.valid&&e.gas.validity.valid?'Per listing ≈ '+Desk.price({cents:rate},Number(e.gas.value))+' · Enter 0 for free listings.':''
  const amount=flat?Math.max(100,Math.ceil(fee*2)):100
  const net=flat?amount-fee:amount*(1-fee/100)
  $('example').textContent=e.fee.validity.valid?'Example · '+amount+' credits requested → '+credit(Math.round(net*1e6))+' after fees.':'Check the withdrawal fee.'
 }
 function mode(){
  const flat=e.mode.value==='Flat'
  $('unit').textContent=flat?'Flat fee in credits':'Fee percentage (%)'
  e.fee.max=flat?'999999.999999':'99.99'
  e.fee.step=flat?'0.000001':'0.01'
  e.fee.value=values[e.mode.value]
  preview()
 }
 e.mode.onchange=mode
 e.fee.oninput=()=>{values[e.mode.value]=e.fee.value}
 f.oninput=preview
 mode()
 bind('settings',{label:c.label})
 $('details').onsubmit=event=>{
  event.preventDefault()
  if(!validAddress(address.value)){$('qrstatus').textContent='Enter an Ethereum address starting with 0x followed by 40 hex characters.';return}
  const payload={...Object.fromEntries(new FormData(event.target)),label:c.label,mode:c.mode,gas:c.gas/1e6,fee:c.fee/(c.mode==='Flat'?1e6:100),paused:data.paused?'on':''}
  if(pendingQR)payload.qr=pendingQR
  run('settings',payload)
 }
}
function downloadRows(){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(visible,null,2)],{type:'application/json'}))
 link.download='house-'+tab+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
run()

