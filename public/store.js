import {supabaseUrl,publishableKey} from './config.js';
export const cities=['Singapore','Taiwan','Seoul'];
export const currencies=['SGD','TWD','KRW'];
export const sampleMode=!supabaseUrl&&!publishableKey;
export const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const plus=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
export const date=s=>new Date(s+'T00:00:00');
const key='fieldtrip-journal-v1';
export let db,user,state,ready=false,recover=false;
let notify,channel,generation=0;
const examples=[
 ['activity','Singapore','Walk the Supertree Grove',{area:'Gardens by the Bay',cost:0}],
 ['food','Taiwan','Try xiao long bao',{area:'Taipei'}],['day','Seoul','Explore Gyeongbokgung Palace',{day:1}],
 ['expense','Singapore','Hawker centre lunch',{amount:12,currency:'SGD'}],
 ['task',null,'Check passport expiry',{}],['packing',null,'Pack a travel adapter',{}]
];
export function sampleItems(email,id){return examples.map(([kind,city,name,more])=>({kind,city,data:{name,sample:true,...more,...(kind==='expense'?{payer:email}:{})}}))}
function demo(){
 const start=plus(new Date(),42), me='traveller@example.com';
 user={id:'demo',email:me};
 return {trip:{owner_id:'demo',start_date:iso(start),end_date:iso(plus(start,15)),route:cities.map((city,i)=>({city,nights:4+i})),rates:{SGD:1.15,TWD:0.047,KRW:0.0011},currency:'AUD',companions:''},members:[{email:me,user_id:'demo'}],items:sampleItems(me).map(r=>({...r,id:crypto.randomUUID(),author:me,created_by:'demo'})),tastes:[]}
}
function check(r){if(r.error)throw Error(r.error.message);return r.data}
export async function refresh(){
 const g=++generation;
 if(!user){state=null;notify();return}
 const [trip,members,items,tastes]=await Promise.all([db.from('trip').select().maybeSingle(),db.from('members').select(),db.from('items').select().order('created_at'),db.from('tastes').select()]).then(r=>r.map(check));
 if(g===generation){state=trip?{trip,members,items,tastes}:null;notify()}
}
export async function init(onChange,onError){
 notify=onChange;
 if(sampleMode){const initial=demo();state=JSON.parse(localStorage.getItem(key)||'null')||initial;localStorage.setItem(key,JSON.stringify(state));ready=true;notify();window.addEventListener('storage',e=>{if(e.key===key&&e.newValue){state=JSON.parse(e.newValue);notify()}});return}
 const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.8/+esm');
 db=createClient(supabaseUrl,publishableKey);
 let sessionVersion=0;
 db.auth.onAuthStateChange((event,session)=>{
 if(event==='PASSWORD_RECOVERY')recover=true;
 const previous=user?.id;user=session?.user;
 if(ready&&user?.id===previous&&event!=='PASSWORD_RECOVERY')return;
 const version=++sessionVersion;++generation;state=null;ready=false;notify();
 setTimeout(async()=>{try{
 if(version!==sessionVersion)return;
 if(channel){db.removeChannel(channel);channel=null}
 if(user){check(await db.rpc('accept_invite'));if(version!==sessionVersion)return;
 channel=db.channel('journal-'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'updates',filter:'user_id=eq.'+user.id},()=>refresh().catch(onError)).subscribe(status=>{if(status==='SUBSCRIBED')refresh().catch(onError)});
 }
 await refresh();if(version===sessionVersion){ready=true;notify()}
 }catch(e){onError(e)}},0)
 });
 setInterval(()=>{if(user&&document.visibilityState==='visible')refresh().catch(onError)},20000)
}
export function recovered(){recover=false;notify()}
export async function save(table,op,values,id){
 if(sampleMode){
 state=JSON.parse(localStorage.getItem(key));
 if(table==='trip')Object.assign(state.trip,values);
 if(table==='members'){if(op==='delete')state.members=state.members.filter(m=>m.email!==id);else if(!state.members.some(m=>m.email===values.email))state.members.push(values)}
 if(table==='items'){if(op==='insert')state.items.push({...values,id:crypto.randomUUID(),author:user.email,created_by:user.id});if(op==='update')Object.assign(state.items.find(x=>x.id===id),values);if(op==='delete'){state.items=state.items.filter(x=>x.id!==id);state.tastes=state.tastes.filter(t=>t.item_id!==id)}}
 if(table==='tastes'){const t=state.tastes.find(x=>x.item_id===id);if(t)Object.assign(t,values);else state.tastes.push({item_id:id,...values})}
 localStorage.setItem(key,JSON.stringify(state));notify();return
 }
 let q=db.from(table);
 if(table==='tastes'){const existing=state.tastes.some(t=>t.item_id===id);q=existing?q.update(values).eq('item_id',id).eq('user_id',user.id):q.insert({item_id:id,...values})}
 else if(op==='insert')q=q.insert(values);
 else q=(op==='delete'?q.delete():q.update(values)).eq(table==='members'?'email':'id',table==='trip'?1:id);
 check(await q.select().single());await refresh()
}
