let s={works:[],items:[],log:[],artists:[]},slide=0,expanded=false;
const $=id=>document.getElementById(id),m=$('modal'),esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),round=v=>+v.toFixed(8),usd=v=>(v*3000).toLocaleString('en-US',{style:'currency',currency:'USD'}),eth=v=>round(v)+' ETH',money=v=>eth(v)+' · '+usd(v),now=()=>new Date().toLocaleDateString('en-GB',{dateStyle:'medium'}),addr=()=> '0x'+Array.from(crypto.getRandomValues(new Uint16Array(2)),v=>v.toString(16).padStart(4,'0')).join('••••')
function pop(title,html,fn){m.innerHTML='<div class=row><h2>'+title+'</h2><button class=close aria-label="Close" onclick="modal.close()">×</button></div><div class=note>Test credits only. Use fictional details. Never send money.</div>'+(fn?'<form id=form>'+html+'<div class=error role=alert id=err></div></form>':html);if(fn)$('form').onsubmit=e=>{e.preventDefault();fn(Object.fromEntries(new FormData(e.target)))};if(!m.open)m.showModal();m.scrollTop=0}
const btn=(title,action='',style='dark')=>'<button class="pill full '+style+'" '+(action?'type=button onclick="'+action+'"':'type=submit')+'>'+title+'</button>',field=(title,key,attr='')=>'<label>'+title+'<input required maxlength=70 name="'+key+'" '+attr+'></label>',amount=(title='Amount in ETH')=>field(title,'amount','type=number min=0.0001 step=0.0001 max=1000000 ')+'<div id=quote class=muted></div>',select=(title,key,values,attr='')=>'<label>'+title+'<select name="'+key+'" '+attr+'>'+values.map(v=>'<option>'+v+'</option>').join('')+'</select></label>',line=(l,r)=>'<div class="line row"><div>'+l+'</div>'+r+'</div>',sub=t=>'<div class=muted>'+t+'</div>',sold=()=>s.works.filter(w=>w.sold),id=w=>s.works.indexOf(w),pic=w=>'<img src="'+w.img+'" alt="'+esc(w.t)+'">'
const samples=['Violet Vandal','Orbit Kid','Mint Frequency','Fuzz Club','Afterglow'].map((t,i)=>({t,img:(i+4)+'.jpg',a:['Nova K','Tomi Gray','Kai Mori','Luna Fox','Ife James'][i],p:[3.75,1.2,2.6,1.85,3.05][i],sold:true,date:['31 Dec 2026','31 Dec 2026','30 Dec 2026','30 Dec 2026','30 Dec 2026'][i],address:addr()}))
const paths={search:'M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0',home:'M3 10L12 2l9 8v10q0 2-2 2h-4v-8H9v8H5q-2 0-2-2z',plus:'M12 4v16M4 12h16',menu:'M2 6h20M2 12h20M2 18h20',user:'M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 22q0-7 9-7t9 7',wallet:'M18 7V3L4 6Q2 6 2 9v10q0 2 2 2h16q2 0 2-2V9q0-2-2-2H3m19 5h-6v4h6',heart:'M12 21 3 12C-2 4 7 0 12 6c5-6 14-2 9 6z',prev:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6'}
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[n]+'"/></svg>',coin='<span class=diamond><svg viewBox="0 0 16 26" fill="currentColor"><path d="M8 0L0 13l8 5 8-5zM0 15l8 11 8-11-8 5z"/><path fill="#0005" d="M8 0v18l8-5zM8 20v6l8-11z"/></svg></span>',spark=c=>'<svg class="spark '+c+'" viewBox="0 0 40 50" fill="currentColor"><path d="M20 0Q22 23 40 25Q22 27 20 50Q18 27 0 25Q18 23 20 0"/></svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)))
document.querySelector('.label span').innerHTML=coin
function home(){m.close();scrollTo({top:0,behavior:'smooth'})}
function heart(w){return '<button class=heart aria-label="Favorite '+esc(w.t)+'" aria-pressed="'+!!w.liked+'" onclick="favorite('+id(w)+')">'+icon('heart')+'</button>'}
function render(){
$('signup').innerText=s.joined?'Studio':'Sign up'
let w=sold()[slide]
$('feature').innerHTML='<div class=poster>'+pic(w)+'</div>'+spark('')+spark('second')+'<button class=ticket onclick="detail('+id(w)+')"><strong>'+esc(w.t)+'</strong>'+sub('by '+esc(w.a))+'<b>'+coin+eth(w.p)+'</b></button><div class=controls><button aria-label=Previous onclick="move(-1)">'+icon('prev')+'</button>'+sold().slice(0,5).map((_,i)=>'<span class="'+(slide===i?'on':'')+'"></span>').join('')+'<button aria-label=Next onclick="move(1)">'+icon('next')+'</button></div>'
$('cards').innerHTML=(expanded?sold():sold().filter(item=>item!==w).slice(0,4)).map(w=>'<article class=tile><button class=card onclick="detail('+id(w)+')">'+pic(w)+'<div class=meta><h3>'+esc(w.t)+'</h3>'+sub('by '+esc(w.a))+'<div class=row><b>'+coin+eth(w.p)+'</b>'+sub(usd(w.p))+'</div>'+sub(w.address)+'</div></button>'+heart(w)+'</article>').join('')
document.querySelector('#collection h2').innerText=expanded?'House collection':'Collection'
document.querySelector('.all').innerText=expanded?'Show less':'View all'
}
function searchArt(fav=false){
pop(fav?'Favorites':'Search NFTs','<input id=query aria-label="Search title or artist" placeholder="Search title or artist" type=search><div id=results></div>')
let show=()=>{$('results').innerHTML=sold().filter(w=>(!fav||w.liked)&&(w.t+' '+w.a).toLowerCase().includes($('query').value.toLowerCase())).map(w=>'<div class="line row"><button class=result onclick="detail('+id(w)+')">'+pic(w)+esc(w.t)+sub(esc(w.a)+' · '+eth(w.p))+'</button></div>').join('')||'<p>'+(fav?'Tap the heart on a work to save it here.':'No matching artwork.')+'</p>'}
$('query').oninput=show;show();if(!fav)$('query').focus()
}
function move(n){slide=(slide+n+Math.min(5,sold().length))%Math.min(5,sold().length);render()}
function gallery(all=true){m.close();expanded=all;render();$('collection').scrollIntoView({behavior:'smooth'})}
function favorite(i){const w=s.works[i];w.liked=!w.liked;localStorage.setItem('fav-'+w.img,w.liked?'1':'0');render()}
async function api(path,data){
 const init=data?{method:'POST',body:data instanceof FormData?data:asForm(data),headers:{'X-House':'pilot'}}:{};
 const res=await fetch('/api/'+path,init);
 const value=await res.json();
 if(!res.ok)throw Error(value.error||'Try again.');
 return value
}
function asForm(obj){let f=new FormData();for(const [k,v] of Object.entries(obj))f.append(k,v);return f}
function error(e){const box=m.open?m:$('notice');let el=box.querySelector('.error')||box.appendChild(document.createElement('p'));el.className='error';el.textContent=e.message;el.scrollIntoView({block:'nearest'})}
async function refresh(){
 const result=await api('state');
 s={...result,joined:!!result.user,works:[...(result.works||[]).map(r=>({img:'/api/image/'+r.id,a:r.name,t:r.title,p:r.amount/1e6,address:r.state+' · '+r.stamp.slice(0,10),sold:true})),...samples.map(w=>({...w,address:'Sample artwork'}))]};
 s.works.forEach(w=>w.liked=localStorage.getItem('fav-'+w.img)==='1');
 slide=0;render();
 if(s.setup)auth('setup')
}
let busy=false;
async function send(path,data,next=studio){
 if(busy)return;
 busy=true;
 try{await api(path,data);await refresh();next()}catch(e){error(e)}finally{busy=false}
}
function auth(path){
 const setup=path==='setup',login=path==='login';
 pop(setup?'Owner setup':login?'Sign in':'Artist sign up',
 (login?'':field('Display name','name','maxlength=42')+field(setup?'Private owner key':'Pilot code',setup?'key':'code','type=password autocomplete=off'))+
 field('Fictional email','email','type=email')+field('Password · at least 12 characters','password','type=password minlength=12')+
 btn(login?'Sign in':'Create account')+(setup?'':btn(login?'Create artist account':'Sign in instead',login?'join()':'login()','')),d=>send(path,d))
}
function login(){auth('login')}
function join(){if(s.setup)return auth('setup');if(s.user)return studio();auth('signup')}
function logout(){send('logout',{},home)}
function menu(){
 pop('Menu',[['Collection','gallery()'],['Favorites','searchArt(true)'],['How it works','guide()'],['Studio','studio()'],['Wallet','wallet()'],['Sales','historyView()'],s.user?['Sign out','logout()']:['Sign in','login()']].map(a=>btn(...a,'')).join(''))
}
function guide(){pop('Manual pilot','<p>Use your test invitation to sign up. Add fictional credits by submitting a sample receipt. The owner approves it manually.</p><p>Listing uses simulated gas to model minting an NFT. No network transaction occurs. The test fee is charged even if the artwork is declined.</p><p>When the House buys your work, your wallet gets the asking price. Withdrawals are practice requests. Dollar estimates use $3,000 per test ETH.</p>'+btn('Open Studio','studio()'))}
function detail(i){let w=s.works[i];pop(esc(w.t),pic(w).replace('<img','<img class=detail')+line('Artist',esc(w.a))+line('Test price',money(w.p))+sub(w.address)+btn(w.liked?'Unsave':'Save','favorite('+i+');detail('+i+')'))}
function historyView(){pop('Test sales',s.works.map((w,i)=>w.address.startsWith('Sold')?line(esc(w.t),'<button onclick="detail('+i+')">'+eth(w.p)+'</button>'):'').join('')||'<p>No sales yet.</p>')}
const cash=n=>eth(n/1e6),balance=()=>'<div class=balance>'+cash(s.user.balance)+'</div>'+sub(usd(s.user.balance/1e6)+' simulated'),file=field('JPG or PNG · up to 4 MB','photo','type=file accept="image/jpeg,image/png"');
function review(i,state){const item=s.items[i];if(confirm(state==='Sold'?'Buy for '+cash(item.amount)+' in test credits?':'Set status to '+state+'?'))send('review',{id:item.id,state},item.kind==='Art'?studio:wallet)}
function row(r,i){
 const media=r.kind==='Withdrawal'?'':'<a target=_blank rel=noopener href="/api/image/'+r.id+'"><img alt="View upload" src="/api/image/'+r.id+'"></a>';
 let states=r.kind==='Art'?(r.state==='Pending'?['Listed','Sold','Rejected']:r.state==='Listed'?['Sold','Rejected']:[]):r.state==='Pending'?['Approved','Rejected']:[];
 return '<div class=line><div class=row>'+media+'<div>'+esc(r.title)+sub(esc(r.name)+' · '+r.kind+' · '+r.state)+sub(cash(r.amount)+(r.kind==='Withdrawal'?' · Net '+cash(r.amount-r.fee):''))+'</div></div>'+(s.user.admin?states.map(v=>btn(({Listed:'Publish',Sold:'Buy',Rejected:'Reject',Approved:'Approve'})[v],"review("+i+",'"+v+"')",v==='Rejected'?'':'dark')).join(''):'')+'</div>'
}
function admin(){s.user?studio():login()}
function studio(){
 if(!s.user)return join();
 pop(s.user.admin?'Admin review':'Artist studio','<h3>'+esc(s.user.name)+'</h3>'+(s.user.admin?'':balance()+btn('List artwork','listing()'))+btn(s.user.admin?'Manage wallets & fees':'Wallet · Add test funds','wallet()','')+'<h3>Artwork</h3>'+(s.items.map((r,i)=>r.kind==='Art'?row(r,i):'').join('')||sub('No submissions yet.'))+btn('Refresh','reloadStudio()','')+btn('Sign out','logout()',''))
}
function reloadStudio(){refresh().then(studio).catch(error)}
function listing(){
 if(!s.user)return join();if(s.user.admin)return studio();
 pop('List artwork',balance()+field('Title','title')+file+amount('Asking price in test ETH')+'<p>Simulated minting gas · '+cash(s.cfg.gas)+' deducted on submission. No actual minting or refund on decline.</p><label><input required name=rights type=checkbox style="display:inline;width:auto"> I own this artwork and allow public display.</label>'+btn('Submit artwork'),d=>send('Art',{...d,quote:s.cfg.gas}))
}
function wallet(){
 if(!s.user)return join();
 pop(s.user.admin?'Wallet admin':'Test wallet',(s.user.admin?btn('Deposit label and fees','settings()')+btn('Adjust artist balance','adjust()',''):balance()+btn('Add test funds','deposit()')+btn('Withdraw test funds','withdraw()',''))+'<h3>Requests</h3>'+(s.items.map((r,i)=>r.kind!=='Art'?row(r,i):'').join('')||sub('No requests.'))+'<h3>Activity</h3>'+s.log.map(r=>line(esc(r.name)+sub(esc(r.note)),cash(r.amount))).join('')+btn('Refresh wallet','reloadWallet()','')+btn('Studio','studio()'))
}
function reloadWallet(){refresh().then(wallet).catch(error)}
function deposit(){pop('Test deposit','<p>Non-payable address<br>TEST-ETH-'+esc(s.cfg.label)+'-VOID</p><a href="/sample.jpg" download>Download sample receipt</a>'+amount('Test ETH')+file+btn('Submit mock receipt'),d=>send('Deposit',d,wallet))}
function withdraw(){
 pop('Test withdrawal',balance()+amount('Test ETH')+select('Fictional destination','title',['Test ETH wallet','Test bank · Nigeria','Test bank · Ghana'])+btn('Review'),d=>{
 const n=Math.round(d.amount*1e6),fee=s.cfg.mode==='Flat'?s.cfg.fee:Math.round(n*s.cfg.fee/10000);
 if(n>s.user.balance||fee>=n)return error(Error('Check balance and fee.'));
 pop('Confirm test withdrawal',line('Amount',cash(n))+line('Fee',cash(fee))+line('Net',cash(n-fee))+sub(esc(d.title))+btn('Submit request'),()=>send('Withdrawal',{...d,quote:fee},wallet))
 })
}
function settings(){
 const c=s.cfg;
 pop('Wallet settings',field('Test address label · A–Z and 0–9','label','pattern="[A-Z0-9]{2,16}" value="'+esc(c.label)+'"')+field('Listing gas in test ETH','gas','value='+c.gas/1e6)+select('Withdrawal fee','mode',[c.mode,c.mode==='Flat'?'Percent':'Flat'])+field('Percentage or flat test ETH','fee','value='+c.fee/(c.mode==='Flat'?1e6:100))+btn('Save'),d=>send('settings',d,wallet))
}
function adjust(){
 if(!s.artists.length)return pop('Accounts','<p>No artists yet.</p>');
 pop('Adjust balance','<label>Artist<select name=id>'+s.artists.map(a=>'<option value="'+a.id+'">'+esc(a.name+' · '+a.email+' · '+cash(a.balance))+'</option>').join('')+'</select></label>'+select('Action','direction',['Add','Remove'])+amount('Test ETH')+field('Reason','note')+btn('Apply adjustment'),d=>send('adjust',d,wallet))
}
s.works=samples.map(w=>({...w,address:'Sample artwork'}));render();refresh().catch(error)
