export const sequence = ['A','A','B','A','B','C'];
export const blocks = ['Foundation','Development','Expression','Consolidation'];
export const weekdays = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const nightly = ['M1','M2','M1','M3','M2','M1','M3'];
export const phase = {A:'Accumulation',B:'Intensification',C:'Deload',D:'Assessment',R:'Recovery',P:'Pre-programme'};
export const dateKey = (date=new Date()) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const stamp = key => Date.parse(key+'T12:00:00Z');
export const addDays = (key,days) => new Date(stamp(key)+days*86400000).toISOString().slice(0,10);
export const difference = (a,b) => Math.round((stamp(a)-stamp(b))/86400000);
export const dayIndex = key => (new Date(stamp(key)).getUTCDay()+6)%7;
export const monday = key => addDays(key,-dayIndex(key));
export function plan(day,start) {
  const weekday=dayIndex(day);
  const week=day<start?0:1+Math.floor(difference(day,monday(start))/7);
  const cycle=week?Math.floor((week-1)/26)+1:0;
  const cycleWeek=week?(week-1)%26+1:0;
  const block=cycleWeek<=24&&week?Math.ceil(cycleWeek/6):0;
  const blockWeek=block?(cycleWeek-1)%6+1:0;
  const type=week===0?'P':cycleWeek===26?'R':cycleWeek===25?'D':sequence[blockWeek-1];
  return {date:day,weekday,week,cycle,cycleWeek,block,blockWeek,type};
}
export const saturdayType = (date,anchor) => ((Math.floor(difference(monday(date),monday(anchor))/7)%2+2)%2===0?'A':'B');
export const titles={1:'Upper body',2:'Lower body',4:'Full body'};
export function slots(day,prefs) {
  const p=plan(day,prefs.start), result=[];
  const add=(slot,kind,title,tag,extra={})=>result.push({...p,id:day+'_'+slot,origin:day,slot,kind,title,tag,...extra});
  if(p.type==='P') return result;
  const optional=p.type==='R'?'Optional · ':'';
  if(p.weekday===0) add('run','cardio','Monday run',optional+'5:50 am',{option:'mon'});
  if(p.weekday===3) {
    add('am','cardio','Morning ride',optional+'6:00 am',{option:'rideEasy'});
    add('pm','cardio','Afternoon ride',optional+'4:00 pm',{option:'rideEasy'});
  }
  if(p.weekday===5) {
    const rotation=saturdayType(day,prefs.anchor);
    add('sat','cardio','Saturday cardio',optional+'Saturday '+rotation,{option:rotation==='A'?'lake':'solo',rotation});
  }
  if(titles[p.weekday]&&p.type!=='R') {
    if(p.type==='D') add('assessment','assessment',['','Upper + throw','Lower + jump','','Speed + hinge'][p.weekday],'Week D');
    else add('gym','gym',titles[p.weekday],'Strength & Athlete');
  }
  if(p.weekday===6) add('arms','arms','Biceps & triceps','Optional · 20–30 min',{optional:true});
  add('mobility','mobility',nightly[p.weekday]+' · '+({M1:'Ankles & hips',M2:'Thoracic & shoulders',M3:'Gentle range'})[nightly[p.weekday]],optional+'Evening',{routine:nightly[p.weekday]});
  return result;
}
export function calendar(day,state) {
  const byId=new Map(slots(day,state.prefs).map(s=>[s.id,s]));
  for(const [id,move] of Object.entries(state.moves)){
    byId.delete(id);
    if(move.date===day) byId.set(id,{...move.snapshot,id,date:day,origin:move.snapshot.origin});
  }
  for(const s of Object.values(state.sessions)){
    if(s.date===day) byId.set(s.id,{...s.snapshot,id:s.id,date:s.date,origin:s.origin});
    else byId.delete(s.id);
  }
  return [...byId.values()].sort((a,b)=>Number(a.kind==='mobility')-Number(b.kind==='mobility'));
}

function lockCheck(state,slot){
 const s=state.sessions[slot.id];
 if(s && ['done','skipped'].includes(s.status))throw Error('A session on these dates is already recorded.');
 if(slot.kind==='assessment' && Object.values(state.assess).some(a=>a.mode==='assessment'&&a.date===monday(slot.origin)))throw Error('This assessment already has a record.');
}
export function swapDays(state,a,b,snapshot){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(b)||a===b||b<state.prefs.start||a<state.prefs.start)throw Error('Choose two different programme dates.');
 if(Object.values(state.moves).some(m=>[a,b].includes(m.swapFrom)))throw Error('Reverse the existing swap first.');
 const entries=[...calendar(a,state),...calendar(b,state)];
 entries.forEach(slot=>lockCheck(state,slot));
 for(const slot of entries){
  const from=slot.date,to=from===a?b:a;
  state.moves[slot.id]={date:to,swapFrom:from,previous:state.moves[slot.id]||null,snapshot:snapshot(slot,state)};
  if(state.sessions[slot.id])state.sessions[slot.id].date=to;
 }
}
export function reverseSwap(state,day){
 const entries=Object.entries(state.moves).filter(([,m])=>m.swapFrom&&(m.swapFrom===day||m.date===day));
 if(!entries.length)throw Error('No swap on this date.');
 entries.forEach(([id,m])=>lockCheck(state,{...m.snapshot,id}));
 for(const [id,m] of entries){
  if(m.previous)state.moves[id]=m.previous;else delete state.moves[id];
  if(state.sessions[id])state.sessions[id].date=m.swapFrom;
 }
}
