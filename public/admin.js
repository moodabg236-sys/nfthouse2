const $=id=>document.getElementById(id), root=$('root')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const credit=n=>(n/1e6).toLocaleString('en-US',{maximumFractionDigits:6})+' credits'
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
 const panels='<aside><h2>House settings</h2><div class=box><small>USD per credit</small><h3>'+Desk.price(c)+'</h3><small>Listing fee</small><h3>'+credit(c.gas)+'</h3><small>Network</small><h3>'+esc(c.network)+'</h3><small>Deposit ID</small><h3>'+esc(c.address)+'</h3>'+button('Edit settings','show(tabs[7])')+'</div><h2>Recent activity</h2>'+data.actions.slice(0,4).map(x=>'<div class=box>'+clean(x.action)+'<small>'+x.stamp+' UTC</small></div>').join('')+'</aside>'
 root.innerHTML='<div class=shell>'+Desk.nav(tabs,name,'show')+'<div><div class=banner><h1>Admin desk</h1><span>'+Number(data.totals.pending||0)+' requests awaiting review</span>'+button('Review inbox','show(tabs[0])','lime')+'</div>'+Desk.info(c)+'<div class=stats>'+[['Pending',data.totals.pending||0],['Artists',data.artists.length],['Art sales',credit(data.totals.sales)],['All requests',data.totals.requests]].map(([k,v])=>'<div><small>'+k+'</small>'+v+'</div>').join('')+'</div><div class=split><div><h2>'+name+'</h2><section id=panel></section></div>'+panels+'</div></div></div>'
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
 else if(tab==='Ledger')html=esc(r.name)+' · '+credit(r.amount)+'<br>'+clean(r.note)
 else{
  const art=r.kind==='Art', media=art||(r.kind==='Deposit'&&!r.title.startsWith('HOUSE-'))
  const url='/api/image/'+encodeURIComponent(r.id)
  html=(media?'<a href="'+url+'" target=_blank rel=noopener><img loading=lazy alt="View upload" src="'+url+'"></a>':'')+
  '<small>'+r.kind+' · '+r.state+' · '+esc(artist?.username)+'</small><h3>'+(art?esc(r.title):clean(r.title))+'</h3>'+credit(r.amount)+(r.kind==='Withdrawal'?' · Fee '+credit(r.fee)+' · Net '+credit(r.amount-r.fee):'')
  if(r.state==='Pending'||r.state==='Listed'){
   html+='<div class=row>'+button(art?'Approve &amp; credit':r.kind==='Deposit'?'Approve deposit':'Approve withdrawal','review('+i+','+(art?0:1)+')','on')+(art&&r.state==='Pending'?button('Publish only','review('+i+',2)'):'')+button('Reject','review('+i+',3)','danger')+'</div>'
  }
 }
 return '<article>'+html+(r.stamp?'<small>'+esc(r.stamp)+' UTC</small>':'')+'</article>'
}
function review(i,n){
 const r=visible[i],state=['Sold','Approved','Listed','Rejected'][n]
 if(confirm(['Buy this work and credit the artist','Approve this request','Publish without crediting','Reject this request'][n]+' · '+credit(r.amount)+'?'))run('review',{id:r.id,state})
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
 $('panel').innerHTML='<form id=entry><h3>Credit pricing</h3>'+field('USD per credit','rate','type=number min=0.01 max=99999.99 step=0.01 value='+c.cents/100+' oninput="previewPrice(this)"')+'<small id=preview></small><p>Display estimate only. Existing credit balances stay the same.</p><h3>Shared deposit details</h3>'+field('Internal network','network','maxlength=30 value="'+esc(c.network)+'"')+field('House deposit ID','address','maxlength=30 value="'+esc(c.address)+'"')+'<small>Use a name beginning with House and an ID beginning with HOUSE-. These details appear for every artist.</small><h3>Access and fees</h3><label><input type=checkbox name=paused '+(data.paused?'checked':'')+'> Pause artist registration</label>'+field('Listing fee in credits','gas','type=number min=0 step=0.000001 value='+c.gas/1e6)+'<label>Withdrawal fee type<select name=mode><option>Percent</option><option>Flat</option></select></label>'+field('Percentage or flat credits','fee','type=number min=0 step=0.000001 value='+c.fee/(c.mode==='Flat'?1e6:100))+'<button class=on>Save settings</button></form>'
 $('entry').elements.mode.value=c.mode
 previewPrice($('entry').elements.rate)
 bind('settings',{label:c.label})
}
function downloadRows(){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(visible,null,2)],{type:'application/json'}))
 link.download='house-'+tab+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
run()

function previewPrice(input){$('preview').textContent=input.validity.valid?'10 credits ≈ '+Desk.price({cents:Math.round(input.value*100)},10):'Enter a positive dollar value.'}
