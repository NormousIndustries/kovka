import {calendar,plan,addDays,monday,weekdays,phase,blocks,slots,dateKey} from './schedule.mjs';
import {act,esc,attr,fmtDate,input,field} from './ui.mjs';
import {makeSnapshot} from './workouts.mjs';
import {programmeGuide,cardioOptions,dayNotes} from './programme.mjs';
import {assessmentStatus} from './review.mjs';

const status = (slot,state) => ({active:'In progress',paused:'Paused',done:'Completed',skipped:'Skipped'})[state.sessions[slot.id]?.status]||'Scheduled';
const data = s => attr('id',s.id);
function description(slot,state) {
 const s=state.sessions[slot.id], snap=s?.snapshot||makeSnapshot(slot,state);
 if(slot.kind==='assessment')return dayNotes.D[slot.weekday];
 if(slot.kind==='cardio') return cardioOptions[s?.cardio.option||snap.option]?.protocol||snap.protocol;
 const r=snap.rows[s?.cursor||0];
 if(!r)return '';
 const extra=slot.kind==='gym'?snap.rows.find(x=>x.role==='primary'||x.role==='top'):null;
 return [`${r.name} · ${r.sets} × ${r.dose}`,extra&&extra!==r?`${extra.name} · ${extra.load??extra.loadText}${extra.load!=null?' kg':''}`:null].filter(Boolean).join('   /   ');
}
function launch(slot,state,primary=false){
 if(slot.kind==='assessment')return act('rev-assess',assessmentStatus(state,slot.origin,'assessment')+' assessment',attr('mode','assessment')+' '+attr('date',slot.origin),primary?'primary':'secondary');
 const st=state.sessions[slot.id]?.status;
 return act('launch',st==='done'||st==='skipped'?'View record':st?'Resume session':slot.kind==='mobility'?'Start mobility':'Start session',data(slot),primary?'primary':'secondary');
}
function card(slot,state){
 const st=status(slot,state);
 return `<article class="card"><span class="eyebrow">${esc(slot.tag)} · ${esc(slot.kind==='assessment'?assessmentStatus(state,slot.origin,'assessment'):st)}</span><h3>${esc(slot.title)}</h3><p>${esc(description(slot,state))}</p><div class="actions">${launch(slot,state)}${slot.kind!=='assessment'?act('slot-detail','Details',data(slot),'quiet'):''}</div></article>`;
}
const rail=(day,state)=>`<div class="week-rail">${weekdays.map((w,i)=>{const d=addDays(monday(day),i);return `<button class="day ${d===day?'selected':''}" data-action="day" data-date="${d}" aria-label="${esc(fmtDate(d))}" aria-pressed="${d===day}"><small>${w.slice(0,3)}</small><strong>${Number(d.slice(-2))}</strong></button>`}).join('')}</div>`;
function timeline(p){
 return `<section class="card"><div class="section-head"><div><span class="eyebrow">Macrocycle ${p.cycle||1}</span><h3>${esc(p.block?'Block '+p.block+' · '+blocks[p.block-1]:phase[p.type])}</h3></div><span class="pill">Week ${p.cycleWeek} / 26</span></div><progress aria-label="Macrocycle calendar progress" max="26" value="${p.cycleWeek}"></progress><p class="muted">${p.block?'Block week '+p.blockWeek+' of 6 · ':''}${esc(phase[p.type])}</p></section>`;
}
export function todayView(ctx){
 const {state,day}=ctx, p=plan(day,state.prefs.start), all=calendar(day,state);
 const main=all.find(s=>['active','paused'].includes(state.sessions[s.id]?.status))||all.find(s=>!s.optional&&!['done','skipped'].includes(state.sessions[s.id]?.status))||all[0];
 let next=null;
 for(let i=0;i<=14&&!next;i++){const d=addDays(day,i);next=calendar(d,state).find(s=>s.id!==main?.id&&s.kind!=='mobility'&&!['done','skipped'].includes(state.sessions[s.id]?.status))}
 return `<div class="page-head"><div><span class="eyebrow">Training journal</span><h1>${day===dateKey()?'Today':esc(fmtDate(day,{weekday:'long'}))}</h1></div><span class="muted">${esc(fmtDate(day,{day:'numeric',month:'long',year:'numeric'}))}</span></div>
 ${rail(day,state)}
 <section class="hero"><div class="hero-content"><span class="eyebrow">${esc(main?.tag||'Baseline')} · ${esc(phase[p.type])}</span><h2>${esc(main?.title||'Before Week 1')}</h2><p class="hero-meta">${esc(main?description(main,state):'Record baseline measurements or choose a programme start date in Settings.')}</p><div class="actions">${main?launch(main,state,true):act('rev-assess','Open baseline',attr('mode','baseline')+' '+attr('date',day),'primary')}${main&&main.kind!=='assessment'?act('slot-detail','Session details',data(main),'secondary'):''}</div></div></section>
 ${all.length>1?`<div class="section-head"><h2>Also scheduled</h2><span class="muted">${all.filter(s=>!s.optional&&!['done','skipped'].includes(state.sessions[s.id]?.status)).length} remaining</span></div><div class="grid">${all.filter(s=>s!==main).map(s=>card(s,state)).join('')}</div>`:''}
 <div class="grid two">${timeline(p)}<div class="card"><span class="eyebrow">Next scheduled</span><h3>${esc(next?.title||'Recovery')}</h3><p>${esc(next?fmtDate(next.date)+' · '+next.tag:'No other session in the next fortnight.')}</p>${next?act('day','View day',attr('date',next.date),'quiet'):''}</div></div>
 ${p.type==='C'?act('rev-assess','Open six-week checkpoint',attr('mode','checkpoint')+' '+attr('date',day)):''}`;
}
export function programmeView(ctx){
 const {state,day}=ctx,p=plan(day,state.prefs.start);
 return `<div class="page-head"><div><span class="eyebrow">KOVKA v2.3</span><h1>Programme</h1></div>${field('Go to date',input('browseDate',day,'date'))}</div>
 <div class="actions">${act('week-prev','Previous week')}${act('week-now','This week')}${act('week-next','Next week')}</div>${rail(day,state)}${timeline(p)}<div class="actions">${act('swap-open','Swap this date with…')}${Object.values(state.moves).some(m=>m.swapFrom===day||m.swapFrom&&m.date===day)?act('swap-undo','Reverse date swap'):''}</div>
 <div class="section-head"><h2>${esc(fmtDate(day))}</h2></div><div class="grid">${calendar(day,state).map(s=>card(s,state)).join('')||'<p>Baseline period. Scheduled training starts '+esc(state.prefs.start)+'.</p>'}</div>
 <details class="card"><summary>Annual structure and training rules</summary><div class="stack"><p>Two 26-week cycles per year. Each has four six-week blocks, assessment in week 25 and flexible recovery in week 26. Each block follows A · A · B · A · B · C.</p>${['A','B','C','D','R','progression','readiness','cardio','mobility','movement'].map(k=>`<p>${esc(programmeGuide[k])}</p>`).join('')}</div></details>
 <div class="actions">${act('rev-assess','Baseline assessment',attr('mode','baseline')+' '+attr('date',day))}${p.type==='C'?act('rev-assess','Six-week checkpoint',attr('mode','checkpoint')+' '+attr('date',day)):''}</div>`;
}
export function detailView(slot,ctx){
 const snap=makeSnapshot(slot,ctx.state);
 return `<span class="eyebrow">${esc(fmtDate(slot.origin))} · Week ${esc(snap.type)}</span><p>${esc(dayNotes[snap.type]?.[snap.weekday]||snap.protocol||'')}</p>
 <div class="stack">${snap.rows.map(r=>`<div class="row"><strong>${esc(r.name)}</strong><span>${r.sets} × ${esc(r.dose)} · ${esc(r.loadText)}</span></div>`).join('')}</div>
 <div class="actions">${launch(slot,ctx.state,true)}${!ctx.state.sessions[slot.id]?act('reschedule','Reschedule',data(slot))+act('skip-slot','Skip session',data(slot),'quiet'):''}</div>`;
}

