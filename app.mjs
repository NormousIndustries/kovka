import {loadState,saveState} from './storage.mjs';
import {dateKey,monday,addDays,plan,calendar,swapDays,reverseSwap} from './schedule.mjs';
import {defaultInventory,progression,decide,canLoad} from './loading.mjs';
import {todayView,programmeView,detailView} from './calendar-view.mjs';
import {settingsView,handleSettings} from './settings.mjs';
import {renderReview,handleReview} from './review.mjs';
import {workoutView,makeSnapshot,newSession,actualRow,pause,elapsed,counts,inventory,isGate,pace} from './workouts.mjs';
import {esc,act,attr,show,close,notify,value,input,field,opt,duration} from './ui.mjs';
import {cardioOptions,dayNotes} from './programme.mjs';
let state, page='today', day=dateKey(), sessionId=null, edit=false, busy=false, failure=null;
const inv=defaultInventory();
const initial=()=>({schema:1,programme:'2.3',rev:0,prefs:{start:monday(dateKey()),anchor:addDays(monday(dateKey()),5),plates:inv.pairs,db:inv.dumbbells,refs:{bench:null,press:null,squat:null,trap:null},units:'metric',clearance:false},sessions:{},moves:{},decisions:[],stages:{},body:[],assess:{}});
let writing=Promise.resolve();
async function save(){
 const owner=state, candidate=structuredClone(owner);
 const write=writing.then(async()=>{
  candidate.rev=owner.rev;
  const saved=await saveState(candidate);
  owner.rev=saved.rev;
 });
 writing=write.catch(()=>{});
 return write;
}
async function replace(restored){restored.rev=state.rev;state=await saveState(restored);}
const ctx=()=>({state,day,esc,act,show,close,notify,save,render,go,openSession,replace,plan,edit});
function go(dest){page=dest;sessionId=null;edit=false;render();}
async function openSession(id,editing=false){if(!state.sessions[id])throw Error('Session unavailable.');sessionId=id;edit=editing&&['done','skipped'].includes(state.sessions[id].status);page='workout';render();}
function render(){
 document.querySelector('#headerDate').textContent=dateKey();
 document.querySelectorAll('[data-nav]').forEach(n=>n.setAttribute('aria-current',n.dataset.nav===page?'page':'false'));
 document.querySelector('#app').innerHTML=page==='today'?todayView(ctx()):page==='programme'?programmeView(ctx()):page==='settings'?settingsView(ctx()):page==='workout'?workoutView(state.sessions[sessionId],ctx()):renderReview(ctx(),page);
}
function slot(id){return calendar(day,state).find(s=>s.id===id);}
async function launch(id){close();if(state.sessions[id])return openSession(id);const selected=slot(id);if(!selected)throw Error('Choose the scheduled day again.');const snap=makeSnapshot(selected,state);snap.note=snap.kind==='gym'?(dayNotes[snap.type]?.[snap.weekday]||''):'';state.sessions[id]=newSession(snap,selected.date);await save();await openSession(id);}
function row(){const s=state.sessions[sessionId];return s.snapshot.rows[s.cursor];}
function changed(el){
 const s=state.sessions[sessionId],key=el.dataset.bind;if(!s||!key)return;
 if(['done','skipped'].includes(s.status)&&!edit)return;
 if(key==='notes'){s.notes=el.value;return}
 if(key.startsWith('cardio-')){const k=key.slice(7);if(k==='option')s.cardio.name=cardioOptions[el.value]?.name||el.value;s.cardio[k]=k==='option'?el.value:el.value===''?null:Number(el.value);return}
 const a=actualRow(s,row());
 if(key==='clean'||key==='symptoms')a[key]=el.checked;
 else {const set=a.sets[Number(el.dataset.index)];if(set)set[key]=el.value===''?null:Number(el.value);}
}
async function finish(s){
 if(s.status==='done')return;
 const n=counts(s);
 if(s.snapshot.kind==='cardio'&&s.cardio.option!=='rest'&&!(s.cardio.distance>0||s.cardio.minutes>0))throw Error('Record a distance or duration, or choose rest.');
 if(s.snapshot.kind!=='cardio'&&n.done===0)throw Error('Log a set before finishing, or skip the session.');
 show('Finish session',`<p>${n.total?n.done+' of '+n.total+' sets logged. Unlogged sets stay incomplete.':'Save the recorded cardio session.'}</p><div class="actions">${act('confirm-finish','Save session','','primary')}${act('close','Keep training','','quiet')}</div>`);
}
async function actions(action,el){
 if(await handleSettings(ctx(),action,el))return;
 if(await handleReview(ctx(),action,el))return;
 const s=state.sessions[sessionId];
 if(action==='close'){close();return}
 if(action==='day'){day=el.dataset.date;go('today');return}
 if(action==='week-prev'||action==='week-next'){day=addDays(day,action==='week-prev'?-7:7);render();return}
 if(action==='week-now'){day=dateKey();render();return}
 if(action==='launch'){await launch(el.dataset.id);return}
 if(action==='slot-detail'){const x=slot(el.dataset.id);show(x.title,detailView(x,ctx()));return}
 if(action==='swap-open'){show('Swap scheduled days',field('Swap '+day+' with',input('swapDate','','date'))+'<p>Exchange all sessions, including evening mobility, on these two dates.</p>'+act('swap-save','Swap these days','','primary'));return}
 if(action==='swap-save'||action==='swap-undo'){
  const draft=structuredClone(state);
  if(action==='swap-save')swapDays(draft,day,value('swapDate'),makeSnapshot);
  else reverseSwap(draft,day);
  await replace(draft);close();render();return;
 }
 if(action==='move-save'&&(state.moves[el.dataset.id]?.swapFrom||Object.values(state.moves).some(m=>m.swapFrom===value('moveValue'))))throw Error('Reverse the date swap before moving a single session.');
 if(action==='reschedule'||action==='skip-slot'){
  show(action==='reschedule'?'Reschedule session':'Skip session',field(action==='reschedule'?'New date':'Reason',input('moveValue',action==='reschedule'?day:'',action==='reschedule'?'date':'text'))+act(action==='reschedule'?'move-save':'skip-save','Save',attr('id',el.dataset.id),'primary'));return;
 }
 if(action==='move-save'||action==='skip-save'){
  const x=slot(el.dataset.id),v=value('moveValue');if(!v)throw Error('Enter a date or reason.');
  const snap=makeSnapshot(x,state);
  if(action==='move-save')state.moves[x.id]={date:v,snapshot:snap};
  else {const n=newSession(snap,day);n.status='skipped';n.since=null;n.notes=v;state.sessions[x.id]=n;}
  await save();close();render();return;
 }
 if(action==='back-today'||action==='go-history'){go(action==='back-today'?'today':'history');return}
 if(!s)return;
 if(action==='explicit-edit'){edit=true;render();return}
 if(action==='save-correction'){s.correctedAt=Date.now();await save();edit=false;render();notify('Correction saved.');return}
 if(action==='repeat'){const id=crypto.randomUUID();state.sessions[id]=newSession(s.snapshot,day,id);await save();await openSession(id);return}
 if(['done','skipped'].includes(s.status)&&!edit)return;
 if(action==='pause'){if(s.status==='active')pause(s);else{s.status='active';s.since=Date.now()}await save();render();return}
 if(action==='prev-row'||action==='next-row'||action==='goto-row'){s.cursor=action==='goto-row'?Number(el.dataset.index):s.cursor+(action==='prev-row'?-1:1);await save();render();return}
 if(action==='timer'){s.timer=Date.now()+Number(el.dataset.seconds)*1000;await save();render();return}
 if(action==='stop-timer'){s.timer=0;await save();render();return}
 if(action==='row-change'){
  const r=row();show('Change exercise',field('Action',`<select id="changeKind">${opt('skip','Skip exercise','skip')}${opt('sub','Substitute exercise','skip')}</select>`)+field('Replacement exercise (for substitution)',input('replacement'))+field('Reason',input('reason'))+(r.alternative?`<p>Programme alternative · ${esc(r.alternative.name)} · ${r.alternative.sets} × ${esc(r.alternative.dose)}</p>${act('alternative','Use programme alternative')}`:'')+act('row-change-save','Save change','','primary'));return;
 }
 if(action==='extra-effort'){const r=row(),a=actualRow(s,r);if(a.sets.length<r.setsMax)a.sets.push({done:false});await save();render();return}
 if(action==='alternative'){const r=row(),a=actualRow(s,r);if(a.sets.some(x=>x.done))throw Error('Clear logged sets before changing the prescription.');s.snapshot.originalRows??=structuredClone(s.snapshot.rows);s.snapshot.rows[s.cursor]={...r.alternative,printedLoad:r.alternative.load,note:r.alternative.note+' Programme alternative to '+r.name+'.'};await save();close();render();return}
 if(action==='row-change-save'){const a=actualRow(s,row());if(!value('reason'))throw Error('Enter a reason.');if(value('changeKind')==='sub'&&!value('replacement'))throw Error('Name the substitute exercise.');a.skip=value('changeKind')==='skip'?value('reason'):'';a.sub=value('changeKind')==='sub'?value('replacement'):'';a.reason=value('reason');await save();close();render();return}
 if(action==='undo-change'){Object.assign(actualRow(s,row()),{skip:'',sub:'',reason:''});await save();render();return}
 if(action==='set'){
  const r=row(),a=actualRow(s,r),i=Number(el.dataset.index),set=a.sets[i];
  if(set.done){set.done=false;await save();render();return}
  if(isGate(r)&&!state.prefs.clearance&&!a.sub)throw Error('Record clearance or skip this drill.');
  document.querySelectorAll('[data-bind][data-index="'+i+'"]').forEach(changed);
  if(s.snapshot.kind==='mobility'){set.reps=r.target;set.left=r.unilateral?r.target:null;set.right=r.unilateral?r.target:null;}
  else {
   const nums=r.unilateral?[set.left,set.right]:[set.reps];if(nums.some(n=>n==null||!Number.isFinite(n)||n<0))throw Error('Enter valid repetitions, time or distance.');
   if(['bar','trap','db','added'].includes(r.equipment)&&!canLoad(r,set.kg,inventory(state.prefs)))throw Error('Confirm the equipment setting in Settings or enter an achievable load.');
   if(set.rir!=null&&(set.rir<0||set.rir>10))throw Error('Enter RIR from 0 to 10.');
  }
  set.done=true;if(r.restSec)s.timer=Date.now()+r.restSec*1000;
  await save();render();return;
 }
 if(action==='finish'){await finish(s);return}
 if(action==='confirm-finish'){
  pause(s);s.status=s.cardio.option==='rest'?'skipped':'done';s.finished=Date.now();s.timer=0;await save();close();render();
  const recs=(s.snapshot.optional?[]:s.snapshot.rows).map(r=>({r,rec:progression(Object.values(state.sessions),s.snapshot.type,r,r.load,inventory(state.prefs),state.decisions)})).filter(x=>x.rec);
  if(recs.length){window.kovkaRecommendations=recs;show('Earned progression',recs.map(({r,rec},i)=>`<div class="card"><h3>${esc(r.name)}</h3><p>Two clean comparable exposures. ${rec.from} kg to ${rec.to} kg.</p><div class="actions">${['accept','defer','decline'].map(a=>act('decision',a,attr('index',i)+' '+attr('choice',a))).join('')}</div></div>`).join(''));}
  return;
 }
}
document.addEventListener('click',async e=>{
 const nav=e.target.closest('[data-nav]'),b=e.target.closest('[data-action]');
 if(!nav&&!b)return;if(busy)return;busy=true;
 try{await queue;if(failure)throw failure;if(nav){close();go(nav.dataset.nav)}
 else if(b.dataset.action==='decision'){const item=window.kovkaRecommendations?.[Number(b.dataset.index)];if(item){state.decisions.push(decide(item.rec,b.dataset.choice));await save();b.closest('.card').remove();if(!document.querySelector('#dialog .card'))close();}}
 else await actions(b.dataset.action,b);
 }catch(err){notify(err.message);console.error(err)}finally{busy=false}
});
let queue=Promise.resolve();
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='browseDate'){day=el.value;render();return}
 if(!el.dataset.bind)return;
 queue=queue.then(async()=>{changed(el);await save();if(el.dataset.bind==='cardio-option')render();else if(el.dataset.bind.startsWith('cardio-')){const p=document.querySelector('#pace');if(p)p.textContent=pace(state.sessions[sessionId].cardio)}}).catch(err=>{failure=err;notify('Changes could not be saved. '+err.message)});
});
setInterval(()=>{const s=state?.sessions[sessionId];if(!s)return;const t=document.querySelector('#elapsed');if(t)t.textContent=duration(elapsed(s));const r=document.querySelector('#resttime');if(r)r.textContent=s.timer>Date.now()?duration(s.timer-Date.now()):'Rest complete';},500);
try{state=await loadState();if(!state){state=initial();await save();}render();
 if(location.protocol==='file:')document.querySelector('#offlineStatus').textContent='Portable offline edition'; else if('serviceWorker' in navigator){const reg=await navigator.serviceWorker.register('./sw.js');navigator.serviceWorker.ready.then(()=>document.querySelector('#offlineStatus').textContent='Offline ready');reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',()=>{if(reg.waiting)notify('Update ready. Close all KOVKA windows to apply.')}));}
}catch(err){document.querySelector('#app').innerHTML='<h1>Unable to open KOVKA</h1><p>'+esc(err.message)+'</p>';console.error(err);}

