import * as S from './store.js';
import {I} from './icons.js';
import {webLink,thumbnailSource,makeThumbnail} from './itinerary.js';
const $=s=>document.querySelector(s), app=$('#app'), modal=$('#modal'),dlg=$('#dialog');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const navs=['overview','destinations','budget','checklists'], title=x=>x[0].toUpperCase()+x.slice(1);
const desc=['Garden city & hawker eats','Lanterns & night markets','Palaces & city lights'];
const codes=['SIN','TPE','ICN'], cls=c=>'c'+S.cities.indexOf(c);
const fmt=(s,opt={day:'numeric',month:'short'})=>s?S.date(s).toLocaleDateString('en-GB',opt):'Dates to set';
const money=(n,c)=>new Intl.NumberFormat('en-AU',{style:'currency',currency:c,currencyDisplay:'code',maximumFractionDigits:c==='KRW'?0:2}).format(n);
const action=(text,a,icon='',className='btn')=>'<button class="'+className+'" data-action="'+esc(a)+'">'+(icon?I(icon):'')+esc(text)+'</button>';
const link=(text,href,icon)=>'<a class="btn" href="#'+href+'">'+esc(text)+I(icon)+'</a>';
const small=(text,a,icon)=>'<button class="iconbtn" aria-label="'+esc(text)+'" title="'+esc(text)+'" data-action="'+esc(a)+'">'+I(icon,16)+'</button>';
const owner=()=>S.state?.trip.owner_id===S.user?.id;
const labels={activity:'Things to do',food:'Food to try',day:'Itinerary',stay:'Accommodation',flight:'Flights',expense:'Expenses',task:'Pre-trip checklist',packing:'My packing list'};
const singular={activity:'activity',food:'food spot',day:'itinerary entry',stay:'stay',flight:'flight',expense:'expense',task:'task',packing:'packing item'};
let authMode='login',toastTimer;
function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4500)}
function show(html){modal.innerHTML=html;if(!dlg.open)dlg.showModal()}
function box(heading,body){return '<div class="modalhead"><h2>'+heading+'</h2>'+small('Close','close','close')+'</div>'+body}
const form=(id,body,submit)=>'<form data-form="'+esc(id)+'">'+body+'<p class="error" role="alert"></p><button class="primary">'+esc(submit)+'</button></form>';
function field(label,key,value='',type='text',extra=''){return '<label>'+label+'<input name="'+key+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>'}
function select(label,key,values,current){return '<label>'+label+'<select name="'+key+'">'+values.map(v=>'<option '+(v===current?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>'}
function route(){return location.hash.replace(/^#/,'').split('/')}
function cityDates(city){const t=S.state.trip;if(!t.start_date)return [];let d=S.date(t.start_date);for(const stop of t.route){const end=S.plus(d,stop.nights);if(stop.city===city)return [S.iso(d),S.iso(end)];d=end}return []}
function art(city){const [s,e]=cityDates(city);return 'art/'+city+(city==='Seoul'&&s&&Array.from({length:Math.min(366,Math.max(1,Math.round((S.date(e)-S.date(s))/86400000)))},(_,i)=>S.plus(S.date(s),i).getMonth()).some(m=>m>=8&&m<=10)?'-autumn':'')+'.svg'}
function renderNav(page){$('#nav').innerHTML=navs.map(n=>'<a href="#'+n+'" '+(page===n?'aria-current="page"':'')+'>'+title(n)+'</a>').join('');$('#account').innerHTML='<span>Trip crew</span>'+I('down',12)}
function auth(){
 if(S.recover)authMode='recover';
 const h={login:'Welcome back',signup:'Create your account',reset:'Reset your password',recover:'Choose a new password'}[authMode];
 return '<section class="auth panel"><h1>'+h+'</h1>'+form('auth', (authMode==='recover'?'':field('Email address','email','','email','required autocomplete="email"'))+(authMode==='reset'?'':field('Password','password','','password','required minlength="6" autocomplete="'+(authMode==='login'?'current-password':'new-password')+'"')),authMode==='login'?'Log in':authMode==='reset'?'Send reset email':authMode==='recover'?'Save password':'Sign up')+'<div class="actions">'+(authMode==='login'?action('Create account','auth:signup')+action('Forgot password?','auth:reset'):action('Back to login','auth:login'))+'</div></section>'
}
function cards(){return '<div class="cards">'+S.state.trip.route.map(({city,nights},i)=>{const j=S.cities.indexOf(city),ds=cityDates(city);return '<a class="citycard '+cls(city)+'" href="#destinations/'+city+'"><div class="scene"><img src="'+art(city)+'" alt="'+['Marina Bay Sands and Supertrees','Taipei 101 with floating lanterns','N Seoul Tower and a palace gate'][j]+'"><span class="stop">STOP '+String(i+1).padStart(2,'0')+'</span><span class="code">'+codes[j]+'</span></div><div class="cardbody"><div class="cardtitle"><h3>'+city+'</h3><span class="roundarrow">'+I('arrow',18)+'</span></div><p>'+desc[j]+'</p><div class="cardmeta"><span>'+I('moon',14)+nights+' nights</span><span>'+I('calendar',14)+(ds.length?fmt(ds[0])+' – '+fmt(ds[1]):'Dates to set')+'</span></div></div></a>'}).join('')+'</div>'}
function overview(){
 const t=S.state.trip,total=t.route.reduce((a,s)=>a+s.nights,0), days=t.start_date?Math.round((S.date(t.start_date)-S.date(S.iso(new Date())))/86400000):null;
 const tripTitle=t.companions.trim().toLowerCase()==='solo'?'My graduation trip':'Graduation trip';
 const departure=days===null?'Choose a departure date':days>0?days+' '+(days===1?'day':'days')+' until departure':days===0?'Leaving today':t.end_date&&S.iso(new Date())>t.end_date?'Trip completed':'On the trip';
 const dates=t.start_date?fmt(t.start_date)+' – '+fmt(t.end_date,{day:'numeric',month:'short',year:'numeric'}):'Dates to set';
 return '<section class="journal-intro"><div class="journal-heading"><h1>'+tripTitle+'</h1>'+(owner()?action('Trip settings','settings','settings'):'')+'</div>'+
 '<div class="journal-route" aria-label="Trip route">'+t.route.map(r=>'<a href="#destinations/'+r.city+'">'+r.city+'</a>').join('<span class="route-leg" aria-hidden="true">'+I('plane',13)+'</span>')+'</div>'+
 '<div class="journal-details"><span>'+I('calendar',16)+dates+'</span><span>'+I('moon',15)+total+' nights</span><strong>'+departure+'</strong></div></section>'+
 '<section><div class="sectionhead"><h2>Destinations</h2></div>'+cards()+'</section>'+
 '<section><div class="sectionhead"><h2>Budget &amp; checklists</h2></div><div class="essentials">'+[
 ['budget','budget','Trip budget',money(totalSpent(),t.currency)+' spent across the trip'],
 ['checklists','list','Pre-trip checklist',progress('task')+' tasks completed'],
 ['checklists/packing','bag','My packing list',progress('packing')+' items packed']].map(([url,icon,name,sub],i)=>'<a href="#'+url+'" class="essential"><span class="tileicon tile'+i+'">'+I(icon,22)+'</span><div><strong>'+name+'</strong><small>'+sub+'</small></div>'+I('chev',17)+'</a>').join('')+'</div></section>'
}
const items=k=>S.state.items.filter(x=>x.kind===k);
function progress(k){let a=items(k);return a.filter(x=>x.data.done).length+' of '+a.length}
function totalSpent(){return items('expense').reduce((a,x)=>a+Number(x.data.amount)*S.state.trip.rates[x.data.currency],0)}
function tabs(list,active,prefix){return '<div class="tabs">'+list.map(([k,l])=>'<a href="#'+prefix+k+'" '+(active===k?'aria-current="page"':'')+'>'+l+'</a>').join('')+'</div>'}
function dest(city,k){
 if(!S.cities.includes(city))return '<div class="pagehead"><h1>Destinations</h1></div>'+cards();
 if(!['activity','food','day','stay','flight'].includes(k))k='day';
 return '<a class="back" href="#destinations">← All destinations</a><div class="desthero '+cls(city)+'"><div><div class="kicker">'+codes[S.cities.indexOf(city)]+' / DESTINATION JOURNAL</div><h1>'+city+'</h1><p>'+desc[S.cities.indexOf(city)]+'</p></div><img src="'+art(city)+'" alt=""></div>'+tabs(['day','activity','food','stay','flight'].map(v=>[v,labels[v]]),k,'destinations/'+city+'/')+(k==='day'?itinerary(city):list(k,city));
}
function itinerary(city){
 const start=cityDates(city)[0];
 const nights=S.state.trip.route.find(stop=>stop.city===city).nights;
 const days=new Map(Array.from({length:nights+1},(_,i)=>[i+1,[]]));
 for(const entry of items('day').filter(entry=>entry.city===city)){
  const n=Number(entry.data.day)||1;
  if(!days.has(n))days.set(n,[]);
  days.get(n).push(entry);
 }
 return '<div class="daybook">'+[...days].sort(([a],[b])=>a-b).map(([n,entries])=>{
  const when=start?fmt(S.iso(S.plus(S.date(start),n-1)),{weekday:'short',month:'short',day:'numeric'}):'';
  entries.sort((a,b)=>(a.data.time||'24:00').localeCompare(b.data.time||'24:00'));
  return '<section class="daysection"><div class="dayhead"><div><h2>Day '+esc(n)+'</h2><span>'+when+'</span></div>'+action('Add entry','add:day:'+city+':'+n,'plus')+'</div>'+
   (entries.length?entries.map(dayEntry).join(''):'<p class="unplanned">No plans yet.</p>')+'</section>';
 }).join('')+'</div>';
}
function dayEntry(r){
 const d=r.data,photo=thumbnailSource(d.photo);
 const links=(d.links||[]).map(webLink).filter(Boolean);
 return '<article class="dayentry"><time>'+esc(d.time||'Any time')+'</time>'+
 '<div class="entrytext"><strong>'+esc(d.name)+'</strong> '+(d.sample?'<small class="sample">Sample</small>':'')+
 (d.notes?'<p>'+esc(d.notes)+'</p>':'')+
 '<div class="entrytags">'+(d.tags||[]).map(tag=>'<span>'+esc(tag)+'</span>').join('')+'</div>'+
 '<div class="entrylinks">'+links.map(url=>'<a href="'+esc(url.href)+'" target="_blank" rel="noopener noreferrer">'+esc(url.hostname+((url.pathname==='/'?'':url.pathname)))+' ↗</a>').join('')+'</div>'+
 '<small>Added by '+esc(r.author)+'</small></div>'+
 (photo?'<img class="entryphoto" src="'+photo+'" alt="'+esc(d.name)+'" loading="lazy">':'')+
 '<div class="entryactions">'+small('Edit '+d.name,'edit:'+r.id,'edit')+small('Delete '+d.name,'delete:'+r.id,'trash')+'</div></article>';
}
function list(k,city){
 const rows=items(k).filter(r=>!city||r.city===city);
 return '<div class="listpanel panel"><div class="listhead"><h2>'+labels[k]+'</h2>'+action('Add '+singular[k],'add:'+k+':'+(city||''),'plus','primary')+'</div>'+(rows.length?rows.map(row).join(''):'<p class="empty">Your '+labels[k].toLowerCase()+' will appear here.</p>')+'</div>'
}
function row(r){
 const d=r.data,k=r.kind,t=S.state.tastes.find(x=>x.item_id===r.id)||{},check=['activity','packing','task','food'].includes(k),done=k==='food'?t.tried:d.done;
 const details=[k==='day'?'Day '+d.day:'',d.time,d.area,d.date?fmt(d.date,{day:'numeric',month:'short',year:'numeric'}):'',d.end?'Until '+fmt(d.end):'',d.cost!==undefined&&d.cost!==''?money(d.cost,S.currencies[S.cities.indexOf(r.city)]):'',k==='expense'?money(d.amount,d.currency)+' · Paid by '+d.payer:'',d.reference,d.notes].filter(Boolean);
 return '<article class="item">'+(check?'<label class="tick"><input aria-label="'+esc((k==='food'?'Tried ':'Completed ')+d.name)+'" type="checkbox" data-toggle="'+r.id+'" '+(done?'checked':'')+'></label>':'')+'<div class="itemcontent"><strong>'+esc(d.name)+'</strong> '+(d.sample?'<small class="sample">Sample</small>':'')+(done?'<small class="stamp">'+(k==='food'?'TRIED':k==='packing'?'PACKED':'DONE')+'</small>':'')+'<p>'+details.map(esc).join(' · ')+'</p><small>Added by '+esc(r.author)+'</small>'+(k==='food'?'<label class="rating">My rating <select data-rating="'+r.id+'">'+[0,1,2,3,4,5].map(n=>'<option value="'+n+'" '+(n===(t.rating||0)?'selected':'')+'>'+(n?n+' / 5':'Unrated')+'</option>').join('')+'</select></label>':'')+'</div>'+small('Edit '+d.name,'edit:'+r.id,'edit')+small('Delete '+d.name,'delete:'+r.id,'trash')+'</article>'
}
function budget(){const t=S.state.trip;return '<div class="pagehead"><h1>Trip budget</h1>'+(owner()?action('Exchange rates','rates','settings'):'')+'</div><div class="summary"><div class="eyebrow">TOTAL SPENT</div><h2>'+money(totalSpent(),t.currency)+'</h2><p>'+S.currencies.map(c=>money(items('expense').filter(x=>x.data.currency===c).reduce((a,r)=>a+Number(r.data.amount),0),c)).join('　·　')+'</p></div>'+list('expense')}
function render(){
 let [p,c,k]=route();if(!navs.includes(p))p='overview';renderNav(p);
 if(!S.ready){app.innerHTML='<p>Opening your journal…</p>';return}
 if(!S.user||S.recover){app.innerHTML=auth();return}
 if(!S.state){if(dlg.open)dlg.close();app.innerHTML='<section class="auth panel"><h1>Invitation needed</h1><p>Ask the trip owner to invite '+esc(S.user.email)+'.</p>'+action('Check invitation','accept')+action('Log out','logout')+'</section>';return}
 const packing=c==='packing';
 app.innerHTML=(p==='overview'?overview():p==='destinations'?dest(c,k):p==='budget'?budget():'<div class="pagehead"><h1>Checklists</h1></div>'+tabs([['task','Shared pre-trip'],['packing','Personal packing']],packing?'packing':'task','checklists/')+list(packing?'packing':'task'))+'<footer><span>'+(S.sampleMode?'Sample trip · Saved on this device':'Shared trip · '+esc(S.user.email))+'</span></footer>'
}
function itemEditor(k,city,r,day=1){
 const d=r?.data||{},num='min="0" step="any"',local=S.currencies[S.cities.indexOf(city)];
 let f=field(({food:'Dish or restaurant',stay:'Accommodation name',flight:'Flight and route',expense:'Expense name'}[k]||'Name'),'name',d.name||'','text','required maxlength="180"');
 if(['activity','food','stay'].includes(k))f+=field('Area','area',d.area);
 if(k==='day'){
  const lastDay=Math.max(Number(d.day)||1,S.state.trip.route.find(stop=>stop.city===city).nights+1);
  f+='<div class="twocol">'+field('Day of this stop','day',d.day||day,'number','min="1" max="'+lastDay+'" required')+field('Time','time',d.time,'time')+'</div>'+
   field('Tags (comma separated)','tags',(d.tags||[]).join(', '),'text','placeholder="Food, museum, outdoors"')+
   '<label>Links (one per line)<textarea name="links" rows="2" placeholder="https://…">'+esc((d.links||[]).join('\n'))+'</textarea></label>'+
   '<label>Photo<input name="photoFile" type="file" accept="image/jpeg,image/png,image/webp"></label>'+
   (thumbnailSource(d.photo)?'<div class="currentphoto"><img src="'+d.photo+'" alt="Current entry photo"><label><input type="checkbox" name="removePhoto"> Remove photo</label></div>':'');
 }
 if(['activity','flight','stay','expense'].includes(k))f+=field(k==='stay'?'Check-in':k==='flight'?'Departure date':'Date','date',d.date,'date');
 if(k==='stay')f+=field('Check-out','end',d.end,'date');
 if(k==='flight')f+=field('Departure time','time',d.time,'time');
 if(['stay','flight'].includes(k))f+=field('Booking reference','reference',d.reference);
 if(k==='activity')f+=field('Cost ('+local+')','cost',d.cost,'number',num);
 if(k==='expense')f+=field('Amount','amount',d.amount,'number',num+' required')+select('Currency','currency',S.currencies,d.currency||'SGD')+select('Paid by','payer',[...new Set([S.user.email,...S.state.members.filter(m=>m.user_id).map(m=>m.email),...(d.payer?[d.payer]:[])])],d.payer||S.user.email);
 f+='<label>Notes<textarea name="notes" rows="3">'+esc(d.notes)+'</textarea></label>';
 show(box((r?'Edit ':'Add ')+singular[k],form('item:'+k+':'+(city||'')+':'+(r?.id||''),f,'Save '+singular[k])))
}
function settings(){
 const t=S.state.trip;
 const f=field('Departure date','start_date',t.start_date,'date','required')+field('Return date','end_date',t.end_date,'date','required')+field('Travelling with','companions',t.companions,'text','placeholder="Solo or names of friends"')+field('Home currency','currency',t.currency,'text','required pattern="[A-Za-z]{3}" maxlength="3"')+t.route.map((r,i)=>'<div class="twocol">'+select('Stop '+(i+1),'city'+i,S.cities,r.city)+field('Nights','nights'+i,r.nights,'number','min="1" max="365" required')+'</div>').join('')+ratesFields();
 show(box('Trip settings',form('settings',f,'Save trip')))
}
function ratesFields(){return '<p>Enter the value of one unit of each currency in your home currency.</p>'+S.currencies.map(c=>field('1 '+c,'rate'+c,S.state.trip.rates[c],'number','min="0.00000001" step="any" required')).join('')}
function crew(){
 const t=S.state.trip;
 show(box('Trip crew','<p>'+esc(t.companions||'Your travelling party')+'</p>'+S.state.members.map(m=>'<div class="member"><span>'+esc(m.email)+'<small>'+(m.user_id===t.owner_id?'Owner':m.user_id?'Member':'Invited')+'</small></span>'+(!m.user_id&&owner()?'<a class="btn" href="mailto:'+esc(encodeURIComponent(m.email))+'?subject=Join%20our%20graduation%20trip&amp;body='+encodeURIComponent('Join our graduation trip journal at '+location.origin+location.pathname+' and sign up with this email address.')+'">Email link</a>':'')+(owner()&&m.user_id!==t.owner_id?small('Remove invitation or member','remove:'+m.email,'trash'):'')+'</div>').join('')+(owner()?form('invite',field('Invite by email','email','','email','required'),'Add invitation'):'')+(owner()&&!S.sampleMode&&!S.state.items.length?action('Add sample entries','samples','plus'):'')+(S.sampleMode?'<p class="hint">Sample trip on this device. Connect Supabase using the setup guide to share it.</p>':action('Log out','logout'))))
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-action],#account');if(!b)return;
 const [a,k,c,day]=String(b.dataset.action||'crew').split(':');
 try{
 if(a==='close'){dlg.close();return}
 if(a==='auth'){authMode=k;render();return}
 if(a==='logout'){const r=await S.db.auth.signOut();if(r.error)throw r.error;dlg.close();return}
 if(a==='accept'){const r=await S.db.rpc('accept_invite');if(r.error)throw r.error;await S.refresh();return}
 if(!S.state)return;
 const r=S.state.items.find(x=>x.id===k);
 if(a==='settings')settings();if(a==='rates')show(box('Exchange rates',form('rates',ratesFields(),'Save rates')));
 if(a==='crew')crew();if(a==='add')itemEditor(k,c,null,day);if(a==='edit'&&r)itemEditor(r.kind,r.city,r);
 if(a==='delete'&&r)show(box('Delete '+singular[r.kind]+'?','<p>'+esc(r.data.name)+'</p>'+action('Delete item','confirm:'+k,'trash','danger')+action('Cancel','close')));
 if(a==='confirm'){await S.save('items','delete',null,k);dlg.close();toast('Item deleted')}
 if(a==='remove')show(box('Remove trip access?','<p>'+esc(k)+'</p>'+action('Remove','revoke:'+k,'trash','danger')+action('Cancel','close')));
 if(a==='revoke'){await S.save('members','delete',null,k);crew()}
 if(a==='samples'){for(const x of S.sampleItems(S.user.email))await S.save('items','insert',x);dlg.close();toast('Samples added')}
 }catch(err){toast(err.message)}
});
document.addEventListener('change',async e=>{
 const b=e.target,id=b.dataset.toggle||b.dataset.rating;if(!id)return;
 const r=S.state.items.find(x=>x.id===id);if(!r)return;
 try{if(r.kind==='food')await S.save('tastes','save',b.dataset.rating?{rating:Number(b.value)}:{tried:b.checked},id);
 else await S.save('items','update',{data:{...r.data,done:b.checked}},id);
 }catch(err){render();toast(err.message)}
});
document.addEventListener('submit',async e=>{
 const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();
 const [a,k,c,id]=f.dataset.form.split(':'),d=Object.fromEntries(new FormData(f)),submit=f.querySelector('button');submit.disabled=true;
 try{
 if(a==='auth'){
 const auth=S.db.auth,url=location.origin+location.pathname;
 const r=authMode==='login'?await auth.signInWithPassword(d):authMode==='signup'?await auth.signUp({...d,options:{emailRedirectTo:url}}):authMode==='reset'?await auth.resetPasswordForEmail(d.email,{redirectTo:url}):await auth.updateUser({password:d.password});
 if(r.error)throw r.error;
 if(authMode==='recover'){authMode='login';S.recovered();toast('Password updated')}
 else if(authMode!=='login'){toast('Check your email for the link');authMode='login';render()}return
 }
 if(a==='item'){const prev=S.state.items.find(x=>x.id===id);if(id&&!prev)throw Error('This item was deleted.');
 if(d.end&&d.date&&d.end<d.date)throw Error('Check-out must follow check-in.');
 if(k==='day'){
  d.day=Number(d.day);
  d.tags=[...new Set(d.tags.split(',').map(tag=>tag.trim()).filter(Boolean))];
  d.links=[...new Set(d.links.split(/\n/).map(link=>link.trim()).filter(Boolean))];
  if(d.links.some(link=>!webLink(link)))throw Error('Use a full http or https address for each link.');
  if(d.photoFile.size)d.photo=await makeThumbnail(d.photoFile);
  else if(d.removePhoto)d.photo='';
  delete d.photoFile;
  delete d.removePhoto;
 }
 const data={...prev?.data,...d};await S.save('items',id?'update':'insert',id?{data}:{kind:k,city:c||null,data},id);dlg.close();toast('Saved to journal')}
 if(a==='rates'||a==='settings'){const changes={rates:Object.fromEntries(S.currencies.map(c=>[c,Number(d['rate'+c])]))};
 if(a==='settings'){if(d.end_date<d.start_date)throw Error('Return date must follow departure.');
 const route=S.cities.map((_,i)=>({city:d['city'+i],nights:Number(d['nights'+i])}));if(new Set(route.map(r=>r.city)).size!==3)throw Error('Choose each destination once.');
 const end=S.iso(S.plus(S.date(d.start_date),route.reduce((n,r)=>n+r.nights,0)));if(end!==d.end_date)throw Error('For these nights the return date is '+fmt(end)+'. Adjust the return date or nights.');
 Object.assign(changes,{route,currency:d.currency.toUpperCase(),start_date:d.start_date,end_date:d.end_date,companions:d.companions.trim()})}
 await S.save('trip','update',changes);dlg.close();toast('Trip updated')}
 if(a==='invite'){const email=d.email.toLowerCase().trim();if(S.state.members.some(m=>m.email===email))throw Error('This email is already on the crew list.');
 await S.save('members','insert',{email});crew();toast('Invitation saved. Share the site link with your traveller.')}
 }catch(err){f.querySelector('.error').textContent=err.message}finally{submit.disabled=false}
});
window.addEventListener('hashchange',()=>{if(dlg.open)dlg.close();render();scrollTo(0,0)});
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
S.init(render,e=>toast(e.message)).catch(e=>{app.innerHTML='<div class="panel"><h2>Couldn’t open the journal</h2><p>'+esc(e.message)+'</p></div>'});
