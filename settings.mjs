import {esc, act, attr, field, fmtDate, input, opt, value} from './ui.mjs';
import {dateKey, dayIndex} from './schedule.mjs';
import {platePlan, plateSizes} from './loading.mjs';
import {encryptBackup, decryptBackup} from './storage.mjs';

const families = {jump:'Jumping',cut:'Direction changes',speed:'Acceleration'};
const stages = ['Foundation','Development','Expression'];
const lifts = {squat:'Back squat',bench:'Bench press',trap:'Trap-bar deadlift',press:'Strict overhead press'};
const checked = id => document.getElementById(id)?.checked === true;
let pendingRestore = null;

function cleanDates(state,family,stage,today = dateKey()) {
  const eligible = new Map();
  const invalid = new Set();
  for (const session of Object.values(state.sessions)) {
    if (session.status !== 'done' || session.date >= today || session.snapshot.kind !== 'gym' || session.snapshot.type === 'C') continue;
    for (const row of session.snapshot.rows) {
      if (row.stageFamily !== family || row.stage !== stage) continue;
      const actual = session.actual[row.id];
      if (!actual || actual.skip || actual.sub || !actual.sets?.some(s=>s.done)) continue;
      if (actual.clean !== true || actual.symptoms !== false || session.symptoms ||
        actual.sets.length !== row.sets || !actual.sets.every(s=>s.done === true)) {
        invalid.add(session.date);
        continue;
      }
      const token = JSON.stringify([session.id,row.id,session.date,stage]);
      const entries = eligible.get(session.date) ?? [];
      entries.push({token,name:row.name});
      eligible.set(session.date,entries);
    }
  }
  return [...eligible.entries()].filter(([date])=>!invalid.has(date)).sort((a,b)=>b[0].localeCompare(a[0]));
}
function evidence(state,family) {
  const current = state.stages[family] || {level:1};
  const dates = cleanDates(state,family,current.level);
  const confirmed = current.confirmed || {};
  const proven = dates.filter(([,entries])=>entries.every(e=>confirmed[e.token] === true));
  return {level:current.level,dates,confirmed,proven};
}
function readinessCard(state,family) {
  const {level,dates,confirmed,proven} = evidence(state,family);
  return `<section class="card stack"><div class="row"><h3>${families[family]}</h3><span class="pill">Stage ${level} · ${stages[level-1]}</span></div>
    ${level < 3 ? `<p>${proven.length} of 2 required dates confirmed. Review how you felt through the following day.</p>
    ${dates.map(([date,entries])=>`<div class="row"><span>${esc(fmtDate(date))} · ${esc(entries.map(e=>e.name).join(', '))}</span>
      ${entries.every(e=>confirmed[e.token])?'<span class="pill">Symptom-free confirmed</span>':act('pref-confirm-day','Confirm symptom-free',attr('family',family)+' '+attr('date',date))}</div>`).join('')}
    ${act('pref-advance','Approve stage '+(level+1),attr('family',family)+(state.prefs.clearance && proven.length>=2?'':' disabled'),'primary')}`:
    '<p>Continue at your demonstrated stage. Block 4 consolidates the same skills.</p>'}
    ${level>1?act('pref-revert','Return to stage '+(level-1),attr('family',family),'quiet'):''}</section>`;
}
function settingsView(ctx) {
  const {state}=ctx, p=state.prefs;
  return `<div class="page-head"><div><div class="eyebrow">KOVKA v1.1 · Programme v2.3</div><h1>Settings</h1></div></div>
  <section class="card stack"><h2>Programme settings</h2><div class="fields">${field('Programme start',input('pref-start',p.start,'date','required'))}
  ${field('Saturday A · stroller lake run',input('pref-anchor',p.anchor,'date','required'))}
  ${field('Load display',`<select id="pref-units">${opt('metric','Kilograms',p.units)}${opt('dual','Kilograms and pounds',p.units)}</select>`)}</div>
  <p class="muted">The start date falls in Week 1. Each new programme week begins on Monday. Select a Saturday for the fortnightly lake-run anchor.</p>
  <div class="fields">${field("Target weight minimum (kg)",input("pref-goal-min",p.goalMin,"number",'min="1" step="any"'))}${field("Target weight maximum (kg)",input("pref-goal-max",p.goalMax,"number",'min="1" step="any"'))}</div>
${act('pref-schedule','Save programme settings','','primary')}</section>
  <details class="card"><summary>Reference strength</summary><p>Current reference 1RMs in kilograms. Update these after a comparable assessment or to correct an entry.</p><div class="fields">
  ${Object.entries(lifts).map(([id,name])=>field(name,input('pref-ref-'+id,p.refs[id],'number','min="0.1" step="any" required'))).join('')}</div>
  ${act('pref-refs','Save reference lifts')}</details>
  <details class="card"><summary>Equipment and plate calculator</summary><p>Enter the number of matched plate pairs. Bar weights are 20 kg for the Olympic bar and 27 kg for the trap bar.</p>
  <div class="fields">${plateSizes.map(kg=>field(kg+' kg · pairs',input('pref-plate-'+kg,p.plates[kg]??0,'number','min="0" step="1" required'))).join('')}</div>
  ${field('Confirmed dumbbell settings per hand (kg)',input('pref-dumbbells',p.db.join(', '),'text','placeholder="4, 32"'))}
  <p class="muted">Separate settings with commas. Add intermediate settings only after checking your selectors.</p>
  ${act('pref-inventory','Save inventory')}
  <h3>Plate calculator</h3><div class="fields">${field('Bar',`<select id="pref-calc-bar">${opt('20','Olympic · 20 kg','20')}${opt('27','Trap · 27 kg','20')}</select>`)}
  ${field('Target total (kg)',input('pref-calc-kg',60,'number','min="0" step="any" required'))}</div>
  ${act('pref-calculate','Calculate plates')}<p id="pref-plan" role="status" aria-live="polite"></p></details>
  <details class="card"><summary>Athletic readiness and clearance</summary>
  <p>Keep to the previous stage or omit the drill if pain, instability or fatigue limits you. Each advance needs clinician clearance and two clean, comparable training dates, including the next day.</p>
  <label><input id="pref-clearance" type="checkbox" ${p.clearance?'checked':''}>I have clinician clearance for jumps, fast running and changes of direction.</label>
  ${act('pref-clearance','Save clearance')}
  <div class="stack">${Object.keys(families).map(f=>readinessCard(state,f)).join('')}</div></details>
  <section class="card stack"><h2>Backup and restore</h2><p>Save an encrypted copy of your records and settings before changing devices or clearing browser data. Keep its passphrase somewhere safe.</p>
  <div class="actions">${act('pref-backup','Export encrypted backup')}${act('pref-import','Restore backup')}</div></section>
  <details class="card"><summary>About KOVKA</summary><p>Personal training companion · App 1.0 · Programme 2.3 · Local data format 1.</p>
  <p>Your training records live in this browser’s IndexedDB. Anyone with access to this browser profile may be able to read them. Clearing the browser profile or site data can remove them. Exported backups use AES-256-GCM with a passphrase-derived key.</p>
  <p>Personal settings and training records are stored on this device.</p></details>`;
}
function requiredNumber(id,label,{min=0,integer=false}={}) {
  const raw=value(id).trim(), n=Number(raw);
  if(!raw || !Number.isFinite(n) || n<min || (integer&&!Number.isSafeInteger(n))) throw new Error(`Enter a valid ${label}.`);
  return n;
}
function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
}
async function commit(ctx,message) {
  await ctx.save();
  const open = [...document.querySelectorAll('#app details[open]')].map(d=>d.querySelector('summary')?.textContent);
  ctx.render();
  for(const d of document.querySelectorAll('#app details')) if(open.includes(d.querySelector('summary')?.textContent))d.open=true;
  ctx.notify(message);
}
async function handleSettings(ctx,action,el) {
  if(!action.startsWith('pref-')) return false;
  const {state}=ctx,p=state.prefs;
  try {
    if(action==='pref-schedule') {
      const start=value('pref-start'),anchor=value('pref-anchor');
      if(!validDate(start)||!validDate(anchor)||dayIndex(anchor)!==5) throw new Error('Enter a start date and choose a Saturday for the lake run.');
      const low=value("pref-goal-min"),high=value("pref-goal-max"); if((low || high) && !(Number(low)>0 && Number(high)>=Number(low)))throw Error("Enter a valid target weight range."); Object.assign(p,{goalMin:low?Number(low):null,goalMax:high?Number(high):null,start,anchor,units:value('pref-units')==='dual'?'dual':'metric'});
      await commit(ctx,'Programme settings saved.');
    } else if(action==='pref-refs') {
      p.refs=Object.fromEntries(Object.entries(lifts).map(([id,name])=>[id,requiredNumber('pref-ref-'+id,name+' reference load',{min:0.1})]));
      await commit(ctx,'Reference lifts saved.');
    } else if(action==='pref-inventory') {
      const pairs=Object.fromEntries(plateSizes.map(kg=>[kg,requiredNumber('pref-plate-'+kg,'number of plate pairs',{integer:true})]));
      const dbText=value('pref-dumbbells').trim();
      const db=dbText?dbText.split(/[,;\s]+/).map(Number):[];
      if(db.some(kg=>!Number.isFinite(kg)||kg<4||kg>32)) throw new Error('Enter confirmed dumbbell settings from 4 to 32 kg, separated by commas.');
      p.plates=pairs;p.db=[...new Set(db)].sort((a,b)=>a-b);
      await commit(ctx,'Equipment inventory saved.');
    } else if(action==='pref-calculate') {
      const bar=Number(value('pref-calc-bar')),total=requiredNumber('pref-calc-kg','total weight');
      const plan=platePlan(total,bar,{pairs:p.plates});
      const out=document.getElementById('pref-plan');
      if(plan===null) out.textContent='This total cannot be assembled with the saved plate pairs and selected bar.';
      else if(!plan.length) out.textContent=`Use the empty ${bar} kg bar.`;
      else {
        const grouped=plateSizes.map(kg=>[kg,plan.filter(x=>x===kg).length]).filter(([,n])=>n);
        out.textContent=`Each side: ${grouped.map(([kg,n])=>`${n} × ${kg} kg`).join(' + ')}. Total with bar: ${total} kg.`;
      }
    } else if(action==='pref-clearance') {
      p.clearance=checked('pref-clearance'); await commit(ctx,'Clearance preference saved.');
    } else if(['pref-confirm-day','pref-advance','pref-revert'].includes(action)) {
      const family=el.dataset.family;
      if(!Object.hasOwn(families,family)) throw new Error('Unknown drill family.');
      const current=state.stages[family]??={level:1};
      const e=evidence(state,family);
      if(action==='pref-revert') {
        if(e.level<=1) throw new Error('Already at the foundation stage.');
        current.level=e.level-1;
        current.confirmed={};
      } else if(action==='pref-confirm-day') {
        const date=el.dataset.date;
        const chosen=e.dates.find(([day])=>day===date);
        if(!chosen) throw new Error('This training date is ineligible for confirmation.');
        current.confirmed??={};
        for(const item of chosen[1]) current.confirmed[item.token]=true;
      } else {
        if(!p.clearance||e.level>=3||e.proven.length<2) throw new Error('Clearance and two confirmed dates at this stage are required.');
        current.level=e.level+1;
      }
      await commit(ctx,'Readiness record saved.');
    } else if(action==='pref-backup') {
      ctx.show('Export encrypted backup',`<div class="stack"><p>Choose a passphrase you can recover. You will need it to restore this file.</p>
      ${field('Backup passphrase',input('pref-pass','','password','autocomplete="new-password"'))}
      ${field('Repeat passphrase',input('pref-repeat','','password','autocomplete="new-password"'))}
      ${act('pref-download','Download backup','','primary')}<p id="pref-backup-status" role="alert"></p></div>`);
    } else if(action==='pref-download') {
      const pass=value('pref-pass');
      if(!pass || pass!==value('pref-repeat')) throw new Error('Enter the same passphrase in both fields.');
      el.disabled=true;
      const envelope=await encryptBackup(state,pass);
      const url=URL.createObjectURL(new Blob([JSON.stringify(envelope)],{type:'application/json'}));
      const a=document.createElement('a'); a.href=url; a.download='KOVKA-backup-'+dateKey()+'.json';
      document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),60000);
      ctx.close();ctx.notify('Encrypted backup download started.');
    } else if(action==='pref-import') {
      pendingRestore=null;
      ctx.show('Restore encrypted backup',`<div class="stack"><p>Choose a KOVKA backup and enter its passphrase to check the contents before restoring.</p>
      ${field('Backup file','<input id="pref-file" type="file" accept=".json,application/json">')}
      ${field('Backup passphrase',input('pref-pass','','password','autocomplete="off"'))}
      ${act('pref-check-file','Check backup','','primary')}<p id="pref-backup-status" role="alert"></p></div>`);
    } else if(action==='pref-check-file') {
      const file=document.getElementById('pref-file').files[0];
      if(!file) throw new Error('Choose your KOVKA backup file.');
      const pass=value('pref-pass'); if(!pass) throw new Error('Enter the backup passphrase.');
      el.disabled=true;
      let envelope;
      try { envelope=JSON.parse(await file.text()); } catch { throw new Error('The selected file could not be read as a KOVKA backup.'); }
      pendingRestore=await decryptBackup(envelope,pass);
      ctx.show('Replace local training records?',`<div class="stack"><p>This backup contains ${Object.keys(pendingRestore.sessions).length} training records and ${pendingRestore.body.length} body measurements. Restoring it replaces this device’s records, inventory and settings.</p>${act('pref-replace','Restore and replace records','','danger')}<p id="pref-backup-status" role="alert"></p></div>`);
    } else if(action==='pref-replace') {
      if(!pendingRestore) throw new Error('Select and validate a backup first.');
      el.disabled=true;
      await ctx.replace(pendingRestore);pendingRestore=null;ctx.close();ctx.render();ctx.notify('Training records restored.');
    }
  } catch(error) {
    if(el) el.disabled=false;
    const target=document.querySelector('#dialog[open] #pref-backup-status');
    if(target)target.textContent=error.message;else ctx.notify(error.message);
  }
  return true;
}

export {settingsView,handleSettings,cleanDates};

