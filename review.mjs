import { assessments, checkpoints, cardioOptions } from './programme.mjs';
import { addDays, dateKey, dayIndex, monday, plan } from './schedule.mjs';
import { estimatedMax, exposureKey, recentExposures } from './loading.mjs';

const liftNames = {bench: 'Bench press', press: 'Strict overhead press', squat: 'Back squat', trap: 'Trap-bar deadlift'};
const batteryNames = {assessment: 'Week D assessment', checkpoint: 'Six-week checkpoint', baseline: 'Baseline assessment'};
const roleNames = {primary: 'main', top: 'top set', backoff: 'back-off', light: 'light', assistance: 'assistance'};
const dateText = d => new Date(d + 'T12:00:00').toLocaleDateString('en-AU', {day:'numeric', month:'short', year:'numeric'});
const fmt = (n, digits = 1) => Number(n).toLocaleString('en-AU', {maximumFractionDigits:digits});
const num = v => v === null || v === undefined || String(v).trim() === '' || !Number.isFinite(Number(v)) ? null : Number(v);
const units = (kg, prefs) => kg == null ? '—' : fmt(kg) + ' kg' + (['imperial','both','dual','lb','lb/kg'].includes(prefs.units) ? ' / ' + fmt(kg * 2.20462262) + ' lb' : '');
const sorted = (items, by = 'date') => [...items].sort((a,b) => String(b[by]).localeCompare(String(a[by])));
const allSessions = state => sorted(Object.values(state.sessions));
const validDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d+'T12:00:00Z')) && new Date(d+'T12:00:00Z').toISOString().slice(0,10) === d;
const title = text => '<header class="page-head"><h1>' + text + '</h1></header>';
const section = (name, content, action = '') => '<section class="card"><div class="section-head"><h2>' + name + '</h2>' + action + '</div>' + content + '</section>';
const empty = text => '<p class="muted">' + text + '</p>';
const table = (head, rows) => '<div style="overflow-x:auto"><table><thead><tr>' + head.map(h=>'<th scope="col">'+h+'</th>').join('') + '</tr></thead><tbody>' + rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('') + '</tbody></table></div>';
const attr = (c, key, value) => ' data-' + key + '="' + c.esc(String(value)) + '"';
const btn = (c, action, label, attrs = '', cls = 'secondary') => c.act('rev-'+action,label,attrs,cls);
const metric = (label,value,detail='') => '<div class="metric"><span class="eyebrow">'+label+'</span><strong>'+value+'</strong>'+(detail?'<small>'+detail+'</small>':'')+'</div>';
const closeButton = c => btn(c,'close','Close','','quiet');
const field = (c,id,label,value='',unit='',extra='') => '<label>'+c.esc(label)+(unit?' ('+c.esc(unit)+')':'')+'<input id="'+id+'" value="'+c.esc(String(value??''))+'" '+extra+'></label>';
const notesField = (c,id,label,value='') => '<label>'+c.esc(label)+'<textarea id="'+id+'" rows="2" maxlength="3000">'+c.esc(value??'')+'</textarea></label>';
const pace = (km, min) => {
  if (!(num(km)>0 && num(min)>0)) return '—';
  const seconds = Math.round(60*min/km);
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' /km';
};
function spark(values) {
  if (values.length < 2) return '';
  const subset=values.slice(-12), low=Math.min(...subset), range=Math.max(...subset)-low;
  const points=subset.map((v,i)=>[4+i*132/(subset.length-1),range?34-(v-low)*27:20].join(',')).join(' ');
  return '<svg aria-hidden="true" viewBox="0 0 140 40" style="width:140px;max-width:100%;height:40px;color:var(--accent,#b1de75)"><polyline points="'+points+'" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

export function bodySummary(records, through) {
  const entries=sorted(records.filter(e=>e.date<=through));
  const wholeDays = (from,to) => {
    const onDay=new Map();
    for(const e of entries) if(e.date>=from && e.date<=to && num(e.kg)>0 && !onDay.has(e.date)) onDay.set(e.date,Number(e.kg));
    return onDay.size ? {mean:[...onDay.values()].reduce((a,b)=>a+b)/onDay.size,count:onDay.size} : {mean:null,count:0};
  };
  const current=wholeDays(addDays(through,-6),through), previous=wholeDays(addDays(through,-13),addDays(through,-7));
  const both=entries.find(e=>num(e.kg)>0 && num(e.fat)>0 && num(e.fat)<100);
  return {entries,current,previous,change:current.count&&previous.count?current.mean-previous.mean:null,
    estimate:both?{date:both.date,fat:both.kg*both.fat/100,lean:both.kg*(1-both.fat/100)}:null};
}

function baseLift(row) {
  if (!['primary','top','backoff'].includes(row.role)) return null;
  const name=row.name.toLowerCase();
  if (name.includes('incline') || name.includes('light') || name.includes('romanian')) return null;
  if (/bench/.test(name)) return 'bench';
  if (/overhead|strict press/.test(name)) return 'press';
  if (/squat/.test(name)) return 'squat';
  if (/trap.bar|trap bar/.test(name)) return 'trap';
  return null;
}
export function strengthSeries(sessions) {
  const lifts={bench:[],press:[],squat:[],trap:[]};
  for(const s of sorted(sessions).reverse()) {
    if(s.status!=='done' || !['A','B'].includes(s.snapshot.type)) continue;
    for(const row of s.snapshot.rows??[]) {
      const key=baseLift(row), a=s.actual?.[row.id];
      if(!key || !a || a.skip || a.sub || row.role==='backoff') continue;
      const sets=(a.sets??[]).filter(t=>t.done && num(t.kg)>0 && num(t.reps)>0);
      if(!sets.length) continue;
      const best=[...sets].sort((x,y)=>Number(y.kg)-Number(x.kg)||Number(y.reps)-Number(x.reps))[0];
      const estimate=a.clean===true && a.symptoms===false && !s.symptoms ? estimatedMax(best.kg,best.reps):null;
      lifts[key].push({date:s.date,id:s.id,kg:Number(best.kg),reps:Number(best.reps),rir:num(best.rir),estimate,type:s.snapshot.type,role:row.role,key:exposureKey(s.snapshot.type,row)});
    }
  }
  return lifts;
}

function exposurePicker(c, sessions) {
  const available=new Map();
  for(const s of sessions) if(s.status==='done') for(const r of s.snapshot.rows??[]) {
    if(r.role==='skill' || !s.actual?.[r.id]?.sets?.some(t=>t.done && num(t.kg)!==null) || s.actual[r.id].sub || s.actual[r.id].skip) continue;
    const key=exposureKey(s.snapshot.type,r);
    if(!available.has(key)) available.set(key,{row:r,type:s.snapshot.type});
  }
  return [...available.values()];
}
function strengthCard(c, sessions, series) {
  const rows=Object.entries(liftNames).map(([id,label])=>{
    const values=series[id], last=values.at(-1), same=values.filter(v=>v.key===last?.key);
    return ['<strong>'+label+'</strong><br><small>Reference '+units(c.state.prefs.refs[id],c.state.prefs)+'</small>',
      last?units(last.kg,c.state.prefs)+' × '+last.reps+'<br><small>'+c.esc(last.type+' · '+(roleNames[last.role]??last.role))+' · '+dateText(last.date)+'</small>':'—',
      last?.estimate!=null?units(last.estimate,c.state.prefs)+spark(same.map(v=>v.estimate).filter(v=>v!=null)):'—'];
  });
  return section('Principal lifts',table(['Lift','Latest working set','Estimated 1RM'],rows)+empty('Epley estimates use a clean recorded set of up to 10 reps. Each line compares the same week type and lift role. Reference values change only when you update them.')+
    (exposurePicker(c,sessions).length?btn(c,'exposures','Review exercise exposures'):''));
}

function bodyCard(c) {
  const b=bodySummary(c.state.body,c.day), published=b.entries.find(e=>num(e.kg)>0), waist=b.entries.find(e=>num(e.waist)>0);
  const weight=published?units(published.kg,c.state.prefs):'—';
  const range=b.current.mean;
  const {goalMin,goalMax}=c.state.prefs; const gap=!(goalMin>0 && goalMax>=goalMin)?'Set your target weight range in Settings.':range==null?'Target '+fmt(goalMin)+' to '+fmt(goalMax)+' kg':range>goalMax?fmt(range-goalMax)+' kg above target range':range<goalMin?fmt(goalMin-range)+' kg below target range':'Within target range';
  const trend=b.change===null?'':(b.change>=0?'+':'')+fmt(b.change)+' kg vs previous 7 days';
  let contents='<div class="metrics">'+metric('Latest weight',weight,published?dateText(published.date):'No measurement yet')+
    metric('7-day average',b.current.count?units(range,c.state.prefs):'—',b.current.count?b.current.count+' measured day'+(b.current.count>1?'s':''):'')+
    metric('Waist',waist?fmt(waist.waist)+' cm':'—',waist?dateText(waist.date):'')+'</div><p>'+gap+(trend?' · '+trend:'')+'</p>';
  if(b.entries.length>1) contents+=spark([...b.entries].reverse().filter(e=>num(e.kg)>0).map(e=>+e.kg));
  if(b.estimate) contents+='<p class="muted">From the body-fat estimate on '+dateText(b.estimate.date)+': '+fmt(b.estimate.fat)+' kg fat mass and '+fmt(b.estimate.lean)+' kg fat-free mass.</p>';
  if(b.entries.length) contents+='<details><summary>Measurements</summary>'+table(['Date','Weight','Waist','Est. fat',''],b.entries.slice(0,30).map(e=>[dateText(e.date),units(e.kg,c.state.prefs),e.waist==null?'—':fmt(e.waist)+' cm',e.fat==null?'—':fmt(e.fat)+'%',btn(c,'body','Edit',attr(c,'date',e.date),'quiet')]))+'</details>';
  return section('Body composition',contents,btn(c,'body','Log measurement',attr(c,'date',c.day)));
}

function cardioCard(c,sessions) {
  const items=sessions.filter(s=>s.status==='done' && s.snapshot.kind==='cardio' && num(s.cardio?.distance)>0 && num(s.cardio?.minutes)>0);
  const mode=s=>/ride|cycl/i.test([s.cardio?.option,s.snapshot.option,s.snapshot.slot,s.snapshot.title].join(' '))?'Ride':'Run';
  if(!items.length) return section('Running & cycling',empty('Record distance and duration in a cardio session to see running pace and riding speed.'));
  const rows=items.slice(0,8).map(s=>[dateText(s.date),c.esc(s.cardio?.name||cardioOptions[s.cardio?.option]?.name||s.snapshot.title),fmt(s.cardio.distance)+' km',fmt(s.cardio.minutes)+' min',mode(s)==='Ride'?fmt(s.cardio.distance*60/s.cardio.minutes)+' km/h':pace(s.cardio.distance,s.cardio.minutes),num(s.cardio.hr)>0?fmt(s.cardio.hr)+' bpm':'—']);
  const trends=['Run','Ride'].map(m=>{
    const subset=items.filter(s=>mode(s)===m).reverse(), last=subset.at(-1);
    if(!last) return '';
    const option=s=>s.cardio?.option||s.snapshot.option||s.snapshot.title;
    const peers=subset.filter(s=>option(s)===option(last));
    const vals=peers.map(s=>m==='Ride'?s.cardio.distance*60/s.cardio.minutes:s.cardio.minutes/s.cardio.distance);
    return '<div class="metric"><span class="eyebrow">'+m+' · '+c.esc(String(option(last)))+'</span><strong>'+(m==='Ride'?fmt(vals.at(-1))+' km/h':pace(last.cardio.distance,last.cardio.minutes))+'</strong>'+spark(vals)+'</div>';
  }).join('');
  return section('Running & cycling','<div class="metrics">'+trends+'</div>'+table(['Date','Session','Distance','Time','Pace / speed','Avg HR'],rows));
}

function recordKey(state,day,mode) {
  if(mode==='baseline') {
    const existing=Object.entries(state.assess).find(([,r])=>r.mode==='baseline' && (r.anchor===state.prefs.start || (!r.anchor&&r.date===day)));
    if(existing) return existing[0];
    return 'baseline:'+day;
  }
  return mode+':'+monday(day);
}
const defsFor = mode => mode==='checkpoint'?checkpoints:assessments;
const hasResult = r => !!r && Object.values(r.values||{}).some(v=>String(v).trim()!=='');
const recorded = r => !!(r?.deferred || hasResult(r));
export function assessmentStatus(state,date,mode) {
  const rec=state.assess[recordKey(state,date,mode)];
  if(!rec) return 'Start';
  const testDay=dayIndex(date);
  const dayTests=defsFor(mode).filter(t=>Number(t.day)===testDay);
  const refs=dayTests.length?dayTests:defsFor(mode);
  if(refs.every(t=>recorded(rec.results[t.id]))) return 'Review';
  return refs.some(t=>recorded(rec.results[t.id])) || rec.notes ? 'Resume':'Start';
}
function assessmentLabel(rec) {
  return batteryNames[rec.mode]+(rec.mode==='baseline'?'':' · Week '+rec.plan.week);
}
function recAttrs(c,r) {return attr(c,'mode',r.mode)+attr(c,'date',r.date)+attr(c,'key',r.key);}
function newAssessment(c,el) {
  const mode=el.dataset.mode, date=el.dataset.date||c.day;
  if(!Object.hasOwn(batteryNames,mode)||!validDate(date)) throw new Error('Choose a valid assessment date.');
  const key=el.dataset.key||recordKey(c.state,date,mode);
  const stored=c.state.assess[key], p=plan(date,c.state.prefs.start);
  return stored?{...stored,key}:{key,date:mode==='baseline'?date:monday(date),mode,anchor:c.state.prefs.start,plan:{week:p.week,cycle:p.cycle,block:p.block},results:{},notes:''};
}
function batteryCard(c) {
  const p=plan(c.day,c.state.prefs.start), previous=sorted(Object.entries(c.state.assess).map(([key,r])=>({...r,key})));
  const links=[btn(c,'assess','Baseline',attr(c,'mode','baseline')+attr(c,'date',c.day), 'secondary')];
  if(p.type==='C'||p.type==='D') {
    const mode=p.type==='C'?'checkpoint':'assessment';
    links.unshift(btn(c,'assess',batteryNames[mode],attr(c,'mode',mode)+attr(c,'date',c.day),'primary'));
  }
  const prior=previous.map(r=>[c.esc(assessmentLabel(r)),dateText(r.date),Object.values(r.results).filter(recorded).length+' / '+defsFor(r.mode).length,btn(c,'assess','Review',recAttrs(c,r),'quiet')]);
  return section('Assessments','<div class="actions">'+links.join('')+'</div>'+ (prior.length?table(['Record','Week of','Logged or deferred',''],prior):empty('The programme opens a checkpoint in each Week C and a full battery in Week D. You can record a baseline before Week 1.')));
}
function progressScreen(c) {
  const sessions=allSessions(c.state).filter(s=>s.date<=c.day), done=sessions.filter(s=>s.status==='done'), period=done.filter(s=>s.date>=addDays(c.day,-27));
  const days=new Set(period.map(s=>s.date)).size, p=plan(c.day,c.state.prefs.start);
  const completed=done.filter(s=>s.snapshot.cycle===p.cycle);
  return title('Progress')+'<div class="stack">'+section('Training consistency','<div class="metrics">'+metric('Last 28 days',String(days)+' days','With a completed session')+
    metric('Sessions',String(period.length),'Completed in 28 days')+metric('Macrocycle '+(p.cycle||'—'),p.week?'Week '+p.cycleWeek+' / 26':'Pre-programme',completed.length+' recorded sessions')+'</div>')+
    strengthCard(c,sessions,strengthSeries(sessions))+cardioCard(c,sessions)+bodyCard(c)+batteryCard(c)+'</div>';
}
let historySlice=24, historyCycle='all';
function historyScreen(c) {
  const sessions=allSessions(c.state), cycles=[...new Set(sessions.map(s=>s.snapshot.cycle).filter(n=>Number.isInteger(n)&&n>0))].sort((a,b)=>b-a);
  if(historyCycle!=='all' && !cycles.includes(Number(historyCycle))) historyCycle='all';
  const showing=sessions.filter(s=>historyCycle==='all'||String(s.snapshot.cycle)===historyCycle);
  const filters=cycles.length>1?'<div class="actions">'+btn(c,'cycle','All cycles',attr(c,'cycle','all'),historyCycle==='all'?'primary':'quiet')+cycles.map(i=>btn(c,'cycle','Cycle '+i,attr(c,'cycle',i),historyCycle===String(i)?'primary':'quiet')).join('')+'</div>':'';
  const rows=showing.slice(0,historySlice).map(s=>[dateText(s.date),'<strong>'+c.esc(cardioOptions[s.cardio?.option]?.name||s.snapshot.title)+'</strong><br><small>'+c.esc(s.snapshot.kind)+(s.snapshot.week?' · Week '+Number(s.snapshot.week):'')+'</small>',c.esc(({done:'Completed',skipped:'Skipped',active:'In progress',paused:'Paused'})[s.status]??s.status),btn(c,'session','View',attr(c,'id',s.id),'quiet')]);
  return title('History')+section('Session records',filters+(rows.length?table(['Date','Session','Status',''],rows):empty('Your saved workouts, skipped sessions and interrupted sessions will appear here.'))+(showing.length>historySlice?btn(c,'more','Show earlier sessions'):''));
}
export function renderReview(c,page) {return page==='history'?historyScreen(c):progressScreen(c);}

function showExposures(c) {
  const sessions=allSessions(c.state).filter(s=>s.date<=c.day), choices=exposurePicker(c,sessions);
  const select='<label>Exercise and prescription<select id="rev-exposure">'+choices.map(({row,type},i)=>'<option value="'+i+'">'+c.esc(row.name+' · '+type+' · '+(roleNames[row.role]||row.role)+' · '+row.sets+' × '+row.dose)+'</option>').join('')+'</select></label><div id="rev-exposure-data"></div>';
  c.show('Recent weight exposures',select+closeButton(c));
  const input=document.getElementById('rev-exposure');
  const update=()=>{
    const choice=choices[Number(input.value)];
    if(!choice) return;
    const rows=recentExposures(sessions,choice.type,choice.row,12).map(e=>[dateText(e.date),c.esc(e.sets.map(s=>((num(s.kg)===null?'—':fmt(s.kg))+' kg × '+ (choice.row.unilateral?((s.left??'—')+'/'+(s.right??'—')):(s.reps??'—')))).join(' · ')),e.finalRir==null?'—':fmt(e.finalRir),e.qualified?'Yes':'—']);
    document.getElementById('rev-exposure-data').innerHTML=table(['Date','Actual sets','Final RIR','Qualified'],rows);
  };
  input.addEventListener('change',update); update();
}
function showSession(c,id) {
  const s=c.state.sessions[id];
  if(!s) return;
  const rows=(s.snapshot.rows??[]).map(r=>{
    const a=s.actual?.[r.id], sets=(a?.sets??[]).filter(t=>t.done);
    const values=sets.map(t=>[num(t.kg)!==null?fmt(t.kg)+' kg':'',r.unilateral?'L '+(t.left??'—')+' / R '+(t.right??'—'):String(t.reps??'—'),r.unit||'',num(t.rir)!=null?fmt(t.rir)+' RIR':''].filter(Boolean).map(c.esc).join(' · ')).join('<br>');
    return [c.esc(r.name),c.esc(r.sets+' × '+r.dose+(r.loadText?' · '+r.loadText:'')),a?.skip?'Skipped · '+c.esc(a.skip): (a?.sub?'Substitution · '+c.esc(a.sub)+'<br>':'')+(values||'—')+(a?.notes?'<br>'+c.esc(a.notes):'')];
  });
  let detail=rows.length?table(['Exercise','Prescription','Actual'],rows):'';
  if(s.snapshot.kind==='cardio'&&s.cardio) detail+=table(['Metric','Recorded'],Object.entries(s.cardio).filter(([,v])=>v!==''&&v!=null&&typeof v!=='object').map(([k,v])=>[c.esc(({distance:'Distance (km)',minutes:'Duration (min)',hr:'Average HR (bpm)',rpe:'RPE /10'})[k]||k),c.esc(String(v))]));
  const origin=s.origin&&s.origin!==s.date?' · Originally '+dateText(s.origin):'';
  const summary='<p>'+dateText(s.date)+origin+' · '+c.esc(({done:'Completed',skipped:'Skipped',active:'In progress',paused:'Paused'})[s.status]||s.status)+'</p>';
  c.show(s.snapshot.title,summary+detail+(s.notes?'<p><strong>Session notes</strong><br>'+c.esc(s.notes)+'</p>':'')+'<div class="actions">'+btn(c,'session-edit',s.status==='done'||s.status==='skipped'?'Correct record':'Resume',attr(c,'id',s.id))+closeButton(c)+'</div>');
}
function showBody(c,date) {
  const e=c.state.body.find(r=>r.date===date)||{};
  c.show(e.id?'Edit measurement':'Body measurement','<form id="rev-body-form" class="stack">'+field(c,'rev-body-date','Measurement date',date,'','type="date" required'+(e.id?' readonly':''))+
    '<div class="fields">'+field(c,'rev-kg','Body weight',e.kg,'kg','type="number" min="0.1" max="1000" step="any" inputmode="decimal"')+
    field(c,'rev-waist','Waist',e.waist,'cm','type="number" min="0.1" max="500" step="any" inputmode="decimal"')+
    field(c,'rev-fat','Estimated body fat',e.fat,'%','type="number" min="0.1" max="99.9" step="any" inputmode="decimal"')+'</div><p class="muted">Leave unmeasured values blank. Each date has one measurement record.</p><div class="actions">'+
    btn(c,'body-save','Save measurement','','primary')+closeButton(c)+'</div></form>');
}
function resultText(c,t,r) {
  if(!r) return '—';
  if(r.deferred) return 'Deferred';
  const values=t.fields.filter(f=>String(r.values?.[f.id]??'').trim()).map(f=>c.esc((t.fields.length>1?f.label+' ':'')+r.values[f.id]+(f.unit?' '+f.unit:'')));
  return values.join('<br>') || '—';
}
function assessmentPeers(c,r) {
  const prior=sorted(Object.entries(c.state.assess).filter(([key,other])=>key!==r.key&&other.date<=r.date&&other.mode===r.mode).map(([,other])=>other))[0];
  const baseline=sorted(Object.values(c.state.assess).filter(other=>other.mode==='baseline'&&other.date<=r.date))[0];
  return {prior,baseline};
}
function showAssessment(c,r) {
  const tests=defsFor(r.mode), {prior,baseline}=assessmentPeers(c,r), attrs=recAttrs(c,r);
  const rows=tests.map(t=>['<strong>'+c.esc(t.name)+'</strong>',...(r.mode==='assessment'?[resultText(c,t,baseline?.results[t.id])]:[]),
    ...(r.mode!=='baseline'?[resultText(c,t,prior?.results[t.id])]:[]),resultText(c,t,r.results[t.id]),btn(c,'test',r.results[t.id]?'Edit':'Log',attrs+attr(c,'test',t.id),'quiet')]);
  const headings=['Test',...(r.mode==='assessment'?['Baseline']:[]),...(r.mode!=='baseline'?['Previous']:[]),'Current',''];
  const guides=r.mode==='checkpoint'?'Review recent B strength, easy-run pace at comparable HR, knee-to-wall range, fatigue and adherence. Keep testing low-fatigue. If cleared, the broad jump replaces the landing drill.':
    'Tuesday: throw before upper strength. Wednesday: jumps before squat. Friday: speed or Y-drill before trap bar. Standardise surface, warm-up, equipment and technique. Rest 3–5 min for strength, 90–120 sec for power, and 2–3 min or longer for speed. Defer if fatigued, painful or unstable. Use a solo 5 km or the standard easy run.';
  let strength='';
  if(r.mode==='checkpoint') {
    const sessions=allSessions(c.state).filter(s=>s.date<=addDays(r.date,6)&&s.snapshot.type==='B'), series=strengthSeries(sessions);
    strength='<details><summary>Latest Week B strength estimates</summary>'+table(['Lift','Last set','Estimated 1RM'],Object.entries(liftNames).map(([id,name])=>{const l=series[id].at(-1);return [name,l?fmt(l.kg)+' kg × '+l.reps+' · '+dateText(l.date):'—',units(l?.estimate,c.state.prefs)];}))+'</details>';
  }
  c.show(assessmentLabel(r),'<p class="eyebrow">'+dateText(r.date)+'</p><p>'+guides+'</p>'+strength+table(headings,rows)+
    '<p class="muted">'+(prior?'Previous record: '+dateText(prior.date)+'. ':'')+'A blank result remains unmeasured. Deferred tests stay available.</p>'+
    (r.notes?'<p><strong>Recovery notes</strong><br>'+c.esc(r.notes)+'</p>':'')+
    '<div class="actions">'+btn(c,'assessment-note','Recovery notes',attrs)+(r.mode!=='checkpoint'&&Object.values(r.results).some(hasResult)?btn(c,'refs','Review lift references',attrs):'')+closeButton(c)+'</div>');
}
function numericField(f) {
  if(f.type==='text'||f.kind==='text') return false;
  return !!f.unit && !/notes?|method|description|review|text|mm:ss|min\/km|m:ss/i.test(f.unit);
}
function requiresGate(mode,t) {
  return /(throw|jump|bound|accelerat|y.drill|broad)/i.test(t.name);
}
function showTest(c,r,t) {
  const item=r.results[t.id]||{}, attrs=recAttrs(c,r)+attr(c,'test',t.id);
  const controls=t.fields.map((f,i)=>field(c,'rev-test-'+i,f.label,item.values?.[f.id],f.unit,numericField(f)?'type="number" step="any" min="0" inputmode="decimal"':'type="text" maxlength="160"')).join('');
  const gate=requiresGate(r.mode,t)?'<label><input type="checkbox" id="rev-cleared" '+(item.cleared?'checked':'')+'> I have the required clearance and demonstrated tolerance for this test.</label>':'';
  c.show(t.name,'<p>'+c.esc(t.protocol)+'</p><form id="rev-test-form" class="stack"><div class="fields">'+controls+'</div>'+gate+notesField(c,'rev-test-note','Conditions, method or reason to defer',item.notes)+
    '<div class="actions">'+btn(c,'test-save','Save result',attrs,'primary')+btn(c,'test-defer','Defer test',attrs)+btn(c,'assess','Back',attrs,'quiet')+'</div></form>');
}
function persistRec(c,r) {
  const {key,...entry}=r;
  c.state.assess[key]={...entry,updated:new Date().toISOString()};
}

export async function handleReview(c,action,el) {
  if(!action.startsWith('rev-')) return false;
  const a=action.slice(4);
  if(a==='close') c.close();
  else if(a==='more') {historySlice+=24;c.render();}
  else if(a==='cycle') {historyCycle=el.dataset.cycle;historySlice=24;c.render();}
  else if(a==='exposures') showExposures(c);
  else if(a==='session') showSession(c,el.dataset.id);
  else if(a==='session-edit') {c.close();await c.openSession(el.dataset.id,true);}
  else if(a==='body') showBody(c,el.dataset.date||c.day);
  else if(a==='body-save') {
    if(!document.getElementById('rev-body-form').reportValidity()) return true;
    const date=document.getElementById('rev-body-date').value;
    if(!validDate(date)) throw new Error('Choose a valid date.');
    const read=id=>num(document.getElementById(id).value);
    const values={kg:read('rev-kg'),waist:read('rev-waist'),fat:read('rev-fat')};
    if(Object.values(values).every(v=>v==null)) {c.notify('Enter at least one measurement.');return true;}
    const existing=c.state.body.find(e=>e.date===date);
    if(existing) Object.assign(existing,values); else c.state.body.push({id:crypto.randomUUID(),date,...values});
    await c.save();c.close();c.render();c.notify('Measurement saved.');
  } else {
    const r=newAssessment(c,el), t=defsFor(r.mode).find(t=>t.id===el.dataset.test), attrs=recAttrs(c,r);
    if(a==='assess') showAssessment(c,r);
    else if(a==='test' && t) showTest(c,r,t);
    else if((a==='test-save'||a==='test-defer') && t) {
      const deferred=a==='test-defer', cleared=document.getElementById('rev-cleared');
      if(!deferred&&!document.getElementById('rev-test-form').reportValidity()) return true;
      const values=Object.fromEntries(t.fields.map((f,i)=>[f.id,document.getElementById('rev-test-'+i).value.trim()]));
      if(!deferred) {
        if(!Object.values(values).some(Boolean)) {c.notify('Enter a result or defer this test.');return true;}
        if(cleared&&!cleared.checked) {c.notify('Confirm clearance and demonstrated tolerance, or defer the test.');return true;}
      }
      const result={values:deferred?{}:values,notes:document.getElementById('rev-test-note').value.trim(),deferred,cleared:!!cleared?.checked};
      r.results={...r.results,[t.id]:result};persistRec(c,r);await c.save();c.render();showAssessment(c,r);
    } else if(a==='assessment-note') {
      c.show('Assessment recovery notes',notesField(c,'rev-assess-note','Fatigue, recovery and test conditions',r.notes)+'<div class="actions">'+btn(c,'note-save','Save notes',attrs,'primary')+btn(c,'assess','Back',attrs,'quiet')+'</div>');
    } else if(a==='note-save') {
      r.notes=document.getElementById('rev-assess-note').value.trim();persistRec(c,r);await c.save();c.render();showAssessment(c,r);
    } else if(a==='refs') {
      c.show('Review lift references','<p>Only enter a new reference when your comparable assessment results support it. The change applies to your reference record.</p><form id="rev-refs-form"><div class="fields">'+Object.entries(liftNames).map(([id,label])=>field(c,'rev-ref-'+id,label,c.state.prefs.refs[id],'kg','type="number" min="1" max="1000" required step="any"')).join('')+'</div><div class="actions">'+btn(c,'refs-confirm','Confirm reference values',attrs,'primary')+btn(c,'assess','Cancel',attrs,'quiet')+'</div></form>');
    } else if(a==='refs-confirm') {
      if(!document.getElementById('rev-refs-form').reportValidity()) return true;
      const refs=Object.fromEntries(Object.keys(liftNames).map(id=>[id,Number(document.getElementById('rev-ref-'+id).value)]));
      r.referenceReview={previous:{...c.state.prefs.refs},updated:{...refs},date:dateKey()};c.state.prefs.refs=refs;persistRec(c,r);await c.save();c.render();showAssessment(c,r);c.notify('Reference values saved.');
    } else return false;
  }
  return true;
}
