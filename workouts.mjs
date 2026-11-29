import {gym,mobility,cardioOptions} from './programme.mjs';
import {platePlan,acceptedLoad,recentExposures} from './loading.mjs';
import {esc,act,attr,field,opt,duration} from './ui.mjs';
import {difference} from './schedule.mjs';

export const inventory = prefs => ({pairs:prefs.plates,dumbbells:prefs.db});
export const level = (state,family) => state.stages[family]?.level||1;
export function makeSnapshot(slot,state) {
  if(slot.rows) return structuredClone(slot);
  const stages=Object.fromEntries(['jump','cut','speed'].map(k=>[k,level(state,k)]));
  const rows=slot.kind==='arms'?[
    ['arms-db-curl','Standing supinating dumbbell curl'],
    ['arms-db-extension','Lying dumbbell triceps extension'],
    ['arms-db-hammer','Dumbbell hammer curl'],
    ['arms-db-kickback','Supported dumbbell triceps kickback'],
  ].map(([id,name])=>({id,name,sets:2,dose:'12–15',unit:'reps',target:15,equipment:'db',load:null,loadText:'Choose a moderate dumbbell per hand',role:'assistance',warmup:'Practise the movement with light dumbbells first.',rest:'75–90 s',restSec:90,unilateral:id==='arms-db-kickback',note:'Keep the upper arm still and lower under control. Leave 3–4 reps in reserve. Skip when recovery is poor.'})):slot.kind==='gym'?gym(slot.type,slot.weekday,slot.block,slot.blockWeek,stages):slot.kind==='mobility'?mobility(slot.routine):[];
  return {...slot,programme:'2.3',rows:rows.map(row=>({...row,printedLoad:row.load,load:acceptedLoad(slot.type,row,state.decisions)??row.load})),protocol:cardioOptions[slot.option]?.protocol||''};
}
export function newSession(snapshot,day,id=snapshot.id) {
  return {id,origin:snapshot.origin,date:day,status:'active',snapshot:structuredClone(snapshot),actual:{},cursor:0,started:Date.now(),since:Date.now(),elapsed:0,timer:0,notes:'',cardio:{option:snapshot.option||''}};
}
export const elapsed = s => s.elapsed+(s.status==='active'&&s.since?Math.max(0,Date.now()-s.since):0);
export function pause(s) {s.elapsed=elapsed(s);s.since=null;s.status='paused'}
export function actualRow(session,row) {
  return session.actual[row.id]??=( {sets:Array.from({length:row.sets},()=>({done:false})),clean:false,symptoms:false,skip:'',sub:''});
}
export const counts = (s) => {
  const rows=s.snapshot.rows;
  return {done:rows.reduce((n,r)=>n+(s.actual[r.id]?.sets.filter(x=>x.done).length||0),0),total:rows.reduce((n,r)=>n+(s.actual[r.id]?.sets.length||r.sets),0)};
};
export const isGate = r => !!(r.stageFamily||r.clearanceRequired||r.requiresClearance||/countermovement jump|low box step-off|planned 45° cut/i.test(r.name));
export function plateInfo(row,kg,prefs) {
  if(kg==null) return '';
  if(['bar','trap'].includes(row.equipment)) {
    const base=row.equipment==='trap'?27:20,plates=platePlan(kg,base,inventory(prefs));
    return plates===null?'Unavailable with recorded plates. Adjust the actual load or inventory.':plates.length?`Load each side · ${plates.join(' + ')} kg on the ${base} kg bar.`:`Use the empty ${base} kg bar.`;
  }
  if(row.equipment==='db' && !prefs.db.includes(kg)) return 'Printed dumbbell setting unconfirmed. Check the selector and enter its actual setting in Settings.';
  return '';
}
const bound = (key,type,index,value,extra='')=>`<input type="${type}" data-bind="${key}" data-index="${index}" value="${esc(value??'')}" ${extra}>`;
const number=(key,i,v,step='1')=>bound(key,'number',i,v,`inputmode="decimal" min="0" step="${step}"`);
export function rirText(p,row) {
 if(p.kind!=='gym'||row.role==='skill') return '';
 if(p.type==='C'||row.role==='light')return '4+ RIR';
 if(row.role==='top')return '1–3 RIR';
 if(row.role==='backoff'||p.type==='A'&&row.role==='primary')return '2–3 RIR';
 return p.type==='B'&&row.role==='primary'?'1–3 RIR':'';
}
function cardio(s,ctx,locked) {
  const snap=s.snapshot, c=s.cardio, optKey=c.option||snap.option;
  let options=snap.slot==='sat'?['lake','hills','intervals','family','solo','threshold','benchmark','easyBenchmark','rest']:snap.slot==='run'?['mon','rest']:['rideEasy','rideHard','rest'];

  const otherRide=Object.values(ctx.state.sessions).find(x=>x.id!==s.id&&x.origin===s.origin&&x.snapshot.kind==='cardio'&&x.cardio?.option==='rideHard'&&x.status!=='skipped');
  const previousSpeed=Object.values(ctx.state.sessions).some(x=>x.status==='done'&&difference(s.date,x.date)===1&&x.snapshot.rows.some(r=>r.stageFamily==='speed'&&x.actual[r.id]?.sets.some(set=>set.done)&&!x.actual[r.id]?.sub));
  return `<section class="card stack"><h2>Session prescription</h2>${field('Session type',`<select data-bind="cardio-option">${options.map(k=>opt(k,cardioOptions[k]?.name||k,optKey)).join('')}</select>`)}<p>${esc(cardioOptions[optKey]?.protocol||snap.protocol)}</p>
  ${snap.slot==='sat'||snap.weekday===3?`<p class="muted">${esc(previousSpeed?'Field speed logged yesterday. Choose an easy session or rest today.':otherRide?'A harder ride is already logged today. Keep this ride easy.':snap.type==='C'?'Deload week. Reduce intensity.':snap.type==='D'?'Assessment week. Both rides easy. Defer hard testing after Friday speed or a fixed lake run.':snap.weekday===3?'One ride easy. Ease both rides if lower-body recovery is poor.':'After hard Friday speed, keep Saturday easy. Hill sprints replace Friday speed. Hard efforts are stroller-free.')}</p>`:''}
  <div class="fields">${[['distance','Distance (km)'],['minutes','Duration (min)'],['hr','Average HR (bpm)'],['rpe','Effort (RPE /10)']].map(([k,l])=>field(l,number('cardio-'+k,0,c[k],'any'))).join('')}</div>
  <p class="muted" id="pace">${pace(c)}</p></section>`;
}
export function pace(c) {if(!(c.distance>0&&c.minutes>0))return ''; const sp=Math.round(c.minutes*60/c.distance);return `Pace · ${Math.floor(sp/60)}:${String(sp%60).padStart(2,'0')} min/km · ${(c.distance*60/c.minutes).toFixed(1)} km/h`;}
function rowPanel(s,ctx) {
 const p=s.snapshot, r=p.rows[s.cursor]; if(!r) return '';
 const a=actualRow(s,r), mob=p.kind==='mobility', gate=isGate(r), cleared=!!ctx.state.prefs.clearance;
 const verified=!plateInfo(r,r.load,ctx.state.prefs).match(/unconfirmed|Unavailable/);
 const note=plateInfo(r,r.load,ctx.state.prefs);
 const previous=recentExposures(Object.values(ctx.state.sessions).filter(x=>x.id!==s.id),p.type,r,12);
 const last=previous[0];
 const repUnit=r.unit==='sec'?'seconds':r.unit==='m'?'metres':r.unit==='efforts'?'efforts':'reps';
 const setFields=a.sets.map((set,i)=>{
   const kg=set.kg??(verified?r.load:null);
   const amount=set.reps??(r.dose?.match(/^\d+/)?.[0]??r.target??'');
   return `<div class="set-row ${set.done?'logged':''}"><div class="set-label">Set ${i+1}</div><div class="fields">
   ${mob?'':r.unilateral?field('Left ('+repUnit+')',number('left',i,set.left??amount,'any'))+field('Right ('+repUnit+')',number('right',i,set.right??amount,'any')):field(repUnit,number('reps',i,amount,'any'))}
   ${!mob&&(r.load!=null||['bar','trap','db','added'].includes(r.equipment)||r.role==='assistance')?field(r.equipment==='db'?'kg / DB':r.equipment==='added'?'kg added':'kg',number('kg',i,kg,'any')):''}
   ${!mob&&r.role!=='skill'?field('RIR',number('rir',i,set.rir,'1')):''}
   </div>${act('set',set.done?'✓ Logged':'Log set',attr('index',i)+(gate&&!cleared&&!a.sub?' disabled':''),set.done?'secondary':'primary')}</div>`;
 }).join('');
 return `<div class="section-head"><span class="eyebrow">Exercise ${s.cursor+1} / ${p.rows.length}</span><div class="actions">${act('prev-row','Previous',s.cursor===0?'disabled':'','quiet')}${act('next-row','Next',s.cursor===p.rows.length-1?'disabled':'','quiet')}</div></div>
 <section class="card stack"><div><h2>${esc(a.sub||r.name)}</h2>${a.sub?`<p>Substitution for ${esc(r.name)} · ${esc(a.reason)}</p>`:''}<p class="prescription"><strong>${r.sets} × ${esc(r.dose)}</strong> · ${esc(r.load!==r.printedLoad?r.load+' kg':r.loadText||'Bodyweight')} ${ctx.state.prefs.units==='dual'&&r.load!=null?' · '+(r.load*2.20462).toFixed(1)+' lb':''}</p></div>
 <div class="actions">${rirText(p,r)?`<span class="pill">${rirText(p,r)}</span>`:''}${r.rest&&!['—','-'].includes(r.rest)?`<span class="pill">Rest ${esc(r.rest)}</span>`:''}</div>
 ${r.warmup&&!['—','-'].includes(r.warmup)?`<div class="inset"><strong>Warm-up</strong><p>${esc(r.warmup)}</p></div>`:''}
 ${r.note?`<p>${esc(r.note)}</p>`:''}${note?`<p class="muted">${esc(note)}</p>`:''}
 ${last?`<p class="muted">Previous comparable exposure · ${esc(last.date)} · ${esc(last.kg??'—')} kg${last.finalRir!=null?' · '+esc(last.finalRir)+' RIR':''}</p>`:''}
 ${gate?`<p class="inset">${cleared?'Clearance recorded. Stay within demonstrated tolerance.':'Record clinician clearance in Settings before logging this drill. You can skip it or use an appropriate substitute.'}</p>`:''}
 ${a.skip?`<p class="inset">Skipped · ${esc(a.skip)}</p>`:setFields}
 <div class="actions">${act('row-change',a.skip?'Change skip':'Skip / substitute','','quiet')}${a.skip||a.sub?act('undo-change','Return to prescription','','quiet'):''}${!a.skip&&r.restSec?act('timer','Rest timer',attr('seconds',r.restSec),'secondary'):''}${mob&&r.unit==='sec'?act('timer','Hold timer',attr('seconds',r.target||30),'secondary'):''}</div>
 ${!mob&&!a.skip?`<label class="check"><input type="checkbox" data-bind="clean" ${a.clean?'checked':''}>Technically clean exposure</label><label class="check"><input type="checkbox" data-bind="symptoms" ${a.symptoms?'checked':''}>Pain, instability or symptoms</label>`:''}
 </section><details class="card"><summary>All exercises (${p.rows.length})</summary>${p.rows.map((x,i)=>`<div class="row"><span>${i+1}. ${esc(x.name)}</span>${act('goto-row',s.actual[x.id]?.skip?'Skipped':(s.actual[x.id]?.sets.filter(y=>y.done).length||0)+' / '+x.sets,attr('index',i),'quiet')}</div>`).join('')}</details>`;
}
export function workoutView(s,ctx){
 const p=s.snapshot, n=counts(s), readOnly=['done','skipped'].includes(s.status)&&!ctx.edit;
 if(readOnly) return `<div class="page-head"><span class="eyebrow">History · ${esc(s.date)}</span><h1>${esc(p.title)}</h1><p>${s.status==='done'?'Completed':'Skipped'} · ${duration(s.elapsed||0)} · Week ${esc(p.type)}</p></div><div class="actions">${act('explicit-edit','Correct record','','secondary')}${act('repeat','Repeat on selected day')}${act('go-history','Back to history','','quiet')}</div><section class="card stack">${p.rows.map(r=>{const a=s.actual[r.id];return `<div><strong>${esc(r.name)}</strong><p class="muted">Prescribed · ${r.sets} × ${esc(r.dose)} · ${esc(r.loadText)}${r.load!==r.printedLoad?' · working '+esc(r.load)+' kg':''}</p><p>${a?.skip?'Skipped · '+esc(a.skip):(a?.sets||[]).filter(x=>x.done).map(x=>[r.unilateral&&x.left!=null?'L '+x.left+' / R '+x.right:x.reps,x.kg!=null?x.kg+' kg':'',x.rir!=null?x.rir+' RIR':''].filter(x=>x!==''&&x!=null).map(esc).join(' · ')).join('  /  ')||'No sets logged'}${a?.sub?' · '+esc(a.sub):''}</p></div>`}).join('')}${p.kind==='cardio'?`<h2>${esc(cardioOptions[s.cardio.option]?.name)}</h2><p>${esc(pace(s.cardio))} · ${esc(s.cardio.distance??'—')} km · ${esc(s.cardio.minutes??'—')} min · ${esc(s.cardio.hr??'—')} bpm · RPE ${esc(s.cardio.rpe??'—')}</p>`:''}<p>${esc(s.notes||'')}</p></section>`;
 return `<div class="page-head"><span class="eyebrow">${esc(p.tag)} · ${esc(s.date)} · Week ${esc(p.type)}</span><h1>${esc(p.title)}</h1><p>${ctx.edit?'Correcting saved record':s.status==='paused'?'Paused':'In progress'} · <span id="elapsed">${duration(elapsed(s))}</span>${n.total?' · '+n.done+' / '+n.total+' sets':''}</p></div>
 ${p.note?`<p class="inset">${esc(p.note)}</p>`:''}<div id="restbar" class="timer-bar" ${s.timer?'':'hidden'}><strong id="resttime"></strong> ${act('stop-timer','Clear timer','','quiet')}</div>
 ${p.kind==='cardio'?cardio(s,ctx):rowPanel(s,ctx)}
 <section class="card stack">${field('Session notes',`<textarea data-bind="notes" placeholder="Fatigue, recovery or changes">${esc(s.notes)}</textarea>`)}<div class="actions">${ctx.edit?act('save-correction','Save correction','','primary'):act('finish','Finish session','','primary')}${!ctx.edit?act('pause',s.status==='paused'?'Resume session':'Pause session'):''}${act('back-today','Today','','quiet')}</div></section>`;
}

