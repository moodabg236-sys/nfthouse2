const Desk={
 paths:{
 Studio:'M3 10l9-7 9 7v11h-7v-7h-4v7H3z',
 Artworks:'M3 3h18v18H3z M3 17l6-6 5 5 3-3 4 4 M16 7h.5v.5H16z',
 Wallet:'M20 8V4L4 7v13h17V8H4 M21 12h-6v4h6',
 Activity:'M2 12h5l3-9 4 18 3-9h5',
 Inbox:'M2 14l4-10h12l4 10v6H2z M2 14h6l2 2h4l2-2h6',
 Deposits:'M12 3v13m-6-6 6 6 6-6M4 17v4h16v-4',
 Withdrawals:'M12 16V3m-6 6 6-6 6 6M4 17v4h16v-4',
 Artists:'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21a8 7 0 0 1 16 0M18 4q6 4 0 8M19 15q4 1 4 6',
 Ledger:'M5 3h14v18H5z M9 8h6m-6 4h6m-6 4h4',
 Audit:'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9M12 7v6l4 2',
 Settings:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
 Account:'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21a8 7 0 0 1 16 0',
 Profile:'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21a8 7 0 0 1 16 0'
 },
 nav(names,active,fn,label){
 const title=typeof label==='function'?label:n=>n
 return '<nav class=rail aria-label="'+(typeof t==='function'?t('dashboard'):'Dashboard')+'">'+names.map(n=>'<button class="'+(n===active?'chosen':'')+'" onclick="'+fn+'(\''+n+'\')"><svg viewBox="0 0 24 24" aria-hidden=true><path d="'+this.paths[n]+'"/></svg>'+title(n)+'</button>').join('')+'</nav>'
 },
 price(c,n=1){return (c.cents*n/100).toLocaleString('en-US',{style:'currency',currency:'USD'})},
 info(c){return '<div class=info>1 credit ≈ '+this.price(c)+'</div>'}
}
