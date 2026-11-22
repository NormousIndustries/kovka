// Programme content transcribed from KOVKA v2.3, Complete Print Set, pp. 1–7.
// Numerical weights are kilograms. Bar weights include the bar; DB weights are per hand.
export const programmeVersion = '2.3';
export const mobilitySchedule = ['M1', 'M2', 'M1', 'M3', 'M2', 'M1', 'M3'];
export const programmeGuide = {
  A: 'Accumulation. Main lifts 70–80% and 2–3 RIR. Light exposures 55–70% and at least 4 RIR.',
  B: 'Intensification. Top sets 80–90% and 1–3 RIR. Back-offs 75–83% and 2–3 RIR. Speed first when ready.',
  C: 'Deload. Reduce volume and intensity to 60–75% and at least 4 RIR. Drop assistance as needed. No new reactive drills or hard speed work. Use the six-week checkpoint.',
  D: 'Assessment. Standardise surface, warm-up, equipment, technique and measurement method. Defer if fatigued, in pain or unstable. Optional tests may stay blank.',
  R: 'Flexible recovery. All training and nightly mobility are optional.',
  progression: 'Earn the smallest practical increase after two comparable clean exposures at the upper rep target and prescribed RIR. Fractional barbell increases are 1–2 kg. Progress calf, tibialis and Cossack work only with comfortable control.',
  readiness: 'Physio clearance for jumping, sprinting and cuts. Before advancing, record two clean symptom-free exposures including the next day. Keep the prior stage or omit the drill. Block 4 consolidates.',
  mobility: '8–10 minutes each evening. Use a comfortable range and mild tension. After two comfortable exposures, optionally add 5 seconds to a useful hold, up to 45 seconds. No mandatory weekly increases.',
  assessment: 'Baseline before Block 1, then weeks 25, 51, 77 and onwards. Strength rests 3–5 minutes. Power testing uses three attempts with 90–120 seconds rest, except the five-rebound protocol. Speed rest 2–3 minutes or longer. Leave RSI blank without valid contact and flight timing. No maximal unfamiliar tests.',
  cardio: 'Use safe stroller-free routes for hard efforts. Hard Friday field speed calls for an easy Saturday. Hill sprints replace Friday speed. Before a hard Saturday use easy sled or omit Friday speed and ease Thursday as needed. Keep Week C easy. In Week D and at baseline both rides and Monday are easy. Defer the hard Saturday test after Friday speed testing or when it conflicts with the fixed lake run.',
  garmin: 'Review seven-day resting HR, HRV trend, estimated VO₂ max and easy pace at comparable HR. Enter watch metrics manually.',
  movement: 'Squat, hinge, lunge, push, pull, rotate or resist rotation, locomotion, throw and carry.',
};
export const dayNotes = {
  A: {1:'Throws first. Pair band external rotations with rows or carries.',2:'Squat priority. Perform only the RDL assigned to this block week.',4:'Hinge priority. Secondary squat and presses stay easy and fast.'},
  B: {1:'Controlled top set, then back-offs. No maximal attempts.',2:'Top triple, then back-offs and assistance. No forced depth on Cossacks.',4:'Speed first. Heavy hinge only if recovered. Keep Saturday easy after field speed.'},
  C: {1:'Low fatigue. Leave at least four repetitions in reserve.',2:'Controlled landings and comfortable knee range only. If cleared, the checkpoint broad jump can replace the landing drill.',4:'Optional gentle planned cuts. No hard conditioning.'},
  D: {1:'Rotational throw first if cleared. Then bench, overhead press and strict pull-up or chin-up.',2:'Broad jump, countermovement jump and optional rebounds before squat.',4:'Optional 10/30 m acceleration or reactive Y-drill before trap bar. Defer if fatigued or short of time.'},
};
export const stageRules = {
  jump: ['Bilateral pogo jumps', 'Forward or lateral pogo jumps', 'Low hurdle hops'],
  cut: ['Planned Y-cut', 'Cue-based Y-cut', 'Reactive Y-cut'],
  speed: ['10–15 m at 70–80%', '20 m at 80–85%', '30 m at 85–90%; consolidate at 20–30 m in Block 4'],
};

const exercise = {
  throw: ['Rotational medicine-ball throw', 'other', 'skill'],
  slam: ['12 kg slam-ball slam', 'other', 'skill'],
  bench: ['Flat barbell bench press', 'bar', 'primary'],
  press: ['Strict overhead press', 'bar', 'primary'],
  pullup: ['Pull-up', 'added', 'assistance'],
  chinup: ['Chin-up', 'added', 'assistance'],
  row: ['One-arm DB row', 'db', 'assistance'],
  farmer: ['Farmer carry', 'db', 'assistance'],
  hipDrive: ['MonkeyFeet hip-flexor drive', 'db', 'assistance'],
  external: ['Band shoulder external rotation', 'other', 'skill'],
  squat: ['Back squat', 'bar', 'primary'],
  trap: ['Trap-bar deadlift', 'trap', 'primary'],
  rdl: ['Barbell Romanian deadlift', 'bar', 'assistance'],
  singleRdl: ['Single-leg DB RDL', 'db', 'assistance'],
  reverseLunge: ['DB reverse lunge', 'db', 'assistance'],
  cossack: ['Cossack lunge / supported', 'other', 'assistance'],
  calfBent: ['Seated bent-knee calf raise', 'db', 'assistance'],
  copenhagen: ['Short-lever Copenhagen', 'other', 'skill'],
  tib: ['Tib-bar raise', 'other', 'assistance'],
  chestRow: ['Chest-supported DB row', 'db', 'assistance'],
  hamCurl: ['MonkeyFeet hamstring curl', 'db', 'assistance'],
  pallof: ['Band Pallof press', 'other', 'skill'],
  raise: ['DB lateral raise', 'db', 'assistance'],
  pallofHold: ['Band Pallof hold', 'other', 'skill'],
  woodchop: ['Band woodchop (optional)', 'other', 'skill'],
  cmj: ['Countermovement jump', 'other', 'skill'],
  stepUp: ['DB step-up', 'db', 'assistance'],
  calfStraight: ['Single-leg straight-knee calf raise', 'added', 'assistance'],
  incline: ['Barbell incline bench press', 'bar', 'assistance'],
  rearRow: ['DB rear-delt row', 'db', 'assistance'],
  suitcase: ['Suitcase carry', 'db', 'assistance'],
  stepOff: ['Low box step-off and stick', 'other', 'skill'],
  dbIncline: ['DB incline bench press', 'db', 'assistance'],
  brake: ['Planned 45° cut / brake', 'other', 'skill'],
  box: ['Box jump', 'other', 'skill'],
  broad: ['Broad jump', 'other', 'skill'],
  pogo: ['Bilateral pogo jumps', 'other', 'skill'],
  movingPogo: ['Forward or lateral pogo jumps', 'other', 'skill'],
  hurdle: ['Low hurdle hops', 'other', 'skill'],
  plannedCut: ['Planned Y-cut', 'other', 'skill'],
  cueCut: ['Cue-based Y-cut', 'other', 'skill'],
  reactiveCut: ['Reactive Y-cut', 'other', 'skill'],
  acceleration: ['Field acceleration', 'other', 'skill'],
  sled: ['Easy sled', 'other', 'skill'],
};
const none = '—';
const provisional = 'Provisional starting load. Secure the attachment and use comfortable control.';
// A dose always refers to one set; a one-sided prescription retains its side label.
function row(id, sets, dose, loadText, warmup, rest, extra = {}) {
  const [name, equipment, role] = exercise[id] || [extra.name, 'other', 'skill'];
  const loadMatch = /^(\d+(?:\.\d+)?) kg/.exec(loadText);
  const restMatch = /^(\d+)(?:–\d+)?\s*(s|m)$/.exec(rest);
  const targets = dose.match(/\d+(?:\.\d+)?/g);
  const unit = /sec/.test(dose) ? 'sec' : /\d\s*m\b/.test(dose) ? 'm' : /effort/.test(dose) ? 'efforts' : 'reps';
  const exposureRole = extra.role || role;
  const variant = ['light','top','backoff'].includes(exposureRole) ? exposureRole : '';
  const variantLabel = {top:'top set', backoff:'back-offs', light:'light exposure'}[variant];
  const lift = ['bench','press','squat','trap'].includes(id) ? id : null;
  return {
    id:variant ? `${id}-${variant}` : id, lift,
    name:variant ? `${name} / ${variantLabel}` : name,
    sets, dose, unit, target: targets ? Number(targets.at(-1)) : null,
    load: loadMatch ? Number(loadMatch[1]) : null, loadText, equipment, role:exposureRole, warmup, rest,
    restSec: restMatch ? Number(restMatch[1]) * (restMatch[2] === 'm' ? 60 : 1) : 0,
    note: '', unilateral: /\/(arm|leg|side|direction)/.test(dose), stageFamily: null, stage: null,
    ...extra,
  };
}
const aUpper = [
  row('throw',3,'3/side','3 kg ball','Light reps','90s',{note:'Use a safe wall or field and take light practice throws. Alternative: 12 kg slam ball, 3 × 4.',alternative:row('slam',3,'4','12 kg ball',none,'90s')}),
  row('bench',3,'5–7','60 kg','20×8 · 40×3','3–4m'),
  row('press',2,'5–7','40 kg','20×6 · 30×2','2–3m'),
  row('pullup',3,'5–7','0 kg added',none,'2m'),
  row('row',2,'8–10/arm','24 kg DB',none,'90s'),
  row('farmer',2,'30 m','24 kg each',none,'90s'),
  row('hipDrive',2,'8/leg','4 kg DB',none,'60s',{note:provisional}),
  row('external',2,'12–15/side','Light band',none,'60s'),
];
const aLower = [
  row('squat',3,'4–5','94 kg','20×6 · 60×3','3–4m'),
  row('trap',2,'3','117 kg','27×6 · 77×3','2m',{role:'light'}),
  row('rdl',2,'6–8','74 kg','20×8 · 50×3','2m'),
  row('reverseLunge',2,'6/leg','12 kg each',none,'90s'),
  row('cossack',2,'5/side','BW initially',none,'60s',{note:'Use support and a comfortable range. Add load only with comfortable control.'}),
  row('calfBent',2,'12–15/leg','12 kg DB',none,'60s',{note:provisional}),
  row('copenhagen',2,'15 sec/side',none,none,'60s'),
  row('tib',2,'12','Lightest safe load',none,'60s',{note:'Choose a comfortable controlled load.'}),
];
const aFull = [
  row('trap',2,'4–5','137 kg','27×6 · 97×3 · 117×1','3–4m'),
  row('squat',2,'3','74 kg','20×6 · 50×3','2m',{role:'light'}),
  row('bench',2,'5','50 kg','20×6 · 34×3','2m',{role:'light'}),
  row('press',2,'5','30 kg','20×5','90s',{role:'light'}),
  row('chestRow',2,'8–10','20 kg each',none,'90s'),
  row('hamCurl',2,'8/leg','4 kg DB',none,'90s'),
  row('pallof',2,'10/side',none,none,'60s'),
];
const bUpper = [
  row('slam',3,'4','12 kg ball',none,'75s'),
  row('bench',1,'2','70 kg','20×8 · 50×3','4m',{role:'top'}),
  row('bench',2,'5–7','64 kg',none,'3m',{role:'backoff'}),
  row('press',3,'3–4','44 kg','20×6 · 34×2','3m'),
  row('chinup',3,'5–7','0 kg added',none,'2m'),
  row('row',3,'6–8/arm','24 kg DB',none,'90s'),
  row('raise',2,'10–15','6 kg each',none,'75s'),
  row('pallofHold',2,'20 sec/side',none,none,'60s'),
  row('woodchop',2,'8/side',none,none,'60s',{optional:true}),
];
const bLower = [
  row('cmj',3,'3',none,none,'90s',{stageFamily:'jump',stage:1,clearanceRequired:true}),
  row('squat',1,'3','104 kg','20×6 · 64×3 · 94×1','4m',{role:'top'}),
  row('squat',2,'4–5','100 kg',none,'3–4m',{role:'backoff'}),
  row('rdl',2,'5–6','90 kg','20×8 · 60×3','2–3m'),
  row('stepUp',2,'6/leg','12 kg each',none,'90s'),
  row('cossack',1,'5/side','BW',none,'60s',{role:'skill',note:'Do not force depth.'}),
  row('copenhagen',2,'20 sec/side',none,none,'60s'),
  row('calfStraight',2,'10/leg','0 kg added',none,'75s'),
  row('calfBent',2,'12/leg','12 kg DB',none,'60s',{note:provisional}),
];
const bFull = [
  row('trap',1,'2','157 kg','27×6 · 101×3 · 137×1','4m',{role:'top'}),
  row('trap',2,'4','147 kg',none,'3–4m',{role:'backoff'}),
  row('incline',3,'5–7','54 kg','20×6 · 40×3','2–3m'),
  row('pullup',3,'5–7','0 kg added',none,'2m'),
  row('rearRow',2,'10–12','12 kg each',none,'90s'),
  row('hamCurl',2,'8/leg','4 kg DB',none,'90s'),
  row('farmer',2,'25 m','24 kg each',none,'90s'),
  row('hipDrive',1,'8/leg','4 kg DB',none,'60s',{note:provisional}),
];
const cUpper = [
  row('slam',2,'4','12 kg ball',none,'75s'),
  row('bench',2,'5','54 kg','20×8 · 40×3','2–3m'),
  row('press',1,'5','34 kg','20×6','2m'),
  row('chinup',2,'5','0 kg added',none,'2m'),
  row('row',1,'10/arm','20 kg DB',none,'90s'),
  row('suitcase',1,'20 m/side','20 kg DB',none,'90s'),
  row('hipDrive',1,'8/leg','4 kg DB',none,'60s',{note:provisional}),
];
const cLower = [
  row('stepOff',2,'2/side',none,none,'75s',{stageFamily:'jump',stage:1,clearanceRequired:true,note:'Controlled landings. If cleared, the six-week checkpoint can replace this drill with the best of three broad jumps (90–120 s rest).'}),
  row('squat',2,'3','90 kg','20×6 · 60×3','3m'),
  row('rdl',1,'6','70 kg','20×8 · 50×3','2m'),
  row('reverseLunge',1,'6/leg','10 kg each',none,'90s'),
  row('cossack',1,'5/side','BW',none,'60s',{role:'skill'}),
  row('calfBent',1,'12/leg','12 kg DB',none,'60s',{note:provisional}),
  row('copenhagen',1,'15 sec/side',none,none,'60s'),
  row('tib',1,'12','Lightest safe load',none,'60s'),
];
const cFull = [
  row('brake',2,'2/direction',none,none,'90s',{stageFamily:'cut',stage:1,clearanceRequired:true,optional:true,note:'Optional gentle, planned cuts. Use a dynamic warm-up; skip if fatigued, painful or unstable.'}),
  row('trap',2,'3','127 kg','27×6 · 77×3 · 107×1','3m'),
  row('dbIncline',1,'8','20 kg each',none,'2m'),
  row('chestRow',1,'8','20 kg each',none,'90s'),
  row('hamCurl',1,'8/leg','4 kg DB',none,'90s'),
  row('pallof',1,'10/side',none,none,'60s'),
];

function drill(family, block, blockWeek, maximum) {
  const stage = Math.max(1, Math.min(3, block, maximum ?? 3));
  const warmup = family === 'jump' ? 'Dynamic' : '10–15 min';
  const meta = {stageFamily:family, stage, clearanceRequired:true};
  if (family === 'speed') {
    const dose = stage === 1 ? '10–15 m' : stage === 2 ? '20 m' : block === 4 ? '20–30 m' : '30 m';
    const intensity = ['70–80%', '80–85%', '85–90%'][stage-1];
    return row('acceleration',4,dose,'BW',warmup,'2–3m',{...meta,
      note:`Four efforts at ${intensity} perceived speed if earned. Build gradually, allow full recovery and use a run-out. Choose one speed option. Sled 4 × 10 m if no field; use easy sled or omit before hard Saturday.`,
      alternative:row('sled',4,'10 m','Self-selected easy sled',warmup,'2–3m',{note:'Easy sled in place of field speed. No added sled load specified.'})});
  }
  if (blockWeek === 1) {
    return family === 'jump'
      ? row('box',3,'3','BW',warmup,'90s',{...meta,stage:1})
      : row('broad',3,'2','BW',warmup,'90s',{...meta,stageFamily:'jump',stage:1});
  }
  if (family === 'jump') {
    const ids = ['pogo','movingPogo','hurdle'];
    return row(ids[stage-1],2,['8–10','8','5–6'][stage-1],'BW',warmup,'90s',{...meta,note:'Warm up dynamically, allow full recovery. Optional ladder practice.'});
  }
  const id = ['plannedCut','cueCut','reactiveCut'][stage-1];
  const note = ['Planned 3–5 m approach, 45° cut.','Random left or right cue on approach.','React to the cue. Consolidate this stage in Block 4.'][stage-1];
  // The source prescribes 4 or 4–6 total reps with full recovery; log each effort separately.
  return row(id,4,'1','BW',warmup,'90s',{...meta,note,setsMax:stage === 3 ? 6 : 4,volume:stage === 3 ? '4–6 efforts' : '4 efforts'});
}

export function gym(weekType, weekday, block = 1, blockWeek = 1, stages = {}) {
  let rows = [];
  if (weekType === 'A' && weekday === 1) rows = aUpper;
  if (weekType === 'A' && weekday === 2) {
    const exercises = aLower.map(item => item.id === 'rdl' && blockWeek === 2
      ? row('singleRdl',2,'6–8/leg','BW or 4 kg DB',none,'90s',{note:provisional}) : item);
    rows = [drill('jump',block,blockWeek,stages.jump), ...exercises];
  }
  if (weekType === 'A' && weekday === 4) rows = [drill('cut',block,blockWeek,stages.cut), ...aFull];
  if (weekType === 'B' && weekday === 1) rows = bUpper;
  if (weekType === 'B' && weekday === 2) rows = bLower;
  if (weekType === 'B' && weekday === 4) rows = [drill('speed',block,blockWeek,stages.speed), ...bFull];
  if (weekType === 'C') rows = ({1:cUpper,2:cLower,4:cFull})[weekday] || [];
  return structuredClone(rows);
}

function mobilityRow(id, name, sets, dose, note) {
  return row(id,sets,dose,none,none,none,{name,note});
}
const routines = {
  M1: [
    mobilityRow('ankleWall','Standing ankle knee-over-toe rocks (wall support)',2,'6/side','Heel stays down. Controlled motion without forcing end range.'),
    mobilityRow('hipStretch','Standing hip-flexor lunge stretch',2,'30 sec/side','Gently tuck pelvis, keep torso upright and feel mild front-hip tension.'),
    mobilityRow('gluteStretch','Supine figure-four glute stretch',2,'30 sec/side','Breathe easily and avoid strain at the knee.'),
    mobilityRow('hipRock','Quadruped hip rock-back',2,'8','Keep a neutral spine and rock back within comfortable hip range.'),
  ],
  M2: [
    mobilityRow('openBook','Side-lying open-book rotation',2,'6/side','Keep pelvis quiet and rotate through the upper back without forcing.'),
    mobilityRow('wallSlides','Wall slides',2,'8','Keep ribs down and raise arms through a comfortable range.'),
    mobilityRow('shoulderStretch','Cross-body shoulder stretch',2,'30 sec/side','Gentle shoulder tension. Avoid joint pinching.'),
    mobilityRow('chestStretch','Doorway chest stretch',1,'30 sec/side','Use an easy, comfortable stretch without cranking the shoulder back.'),
  ],
  M3: [
    mobilityRow('catCow','Cat-cow spine movement',1,'8','Slow, smooth movement through a comfortable spinal range.'),
    mobilityRow('adductorRock','Quadruped adductor rock-back',2,'6/side','One leg comfortably out. Move hips gently backward.'),
    mobilityRow('ankleRock','Standing ankle rocks',1,'6/side','Keep the heel down and control the ankle movement.'),
    mobilityRow('hamStretch','Supine hamstring stretch, supporting thigh',2,'30 sec/side','Support behind the thigh and gently straighten the knee as tolerated. No bouncing.'),
    mobilityRow('openBook','Side-lying open-book rotation',1,'6/side','Use a small, easy upper-back rotation.'),
  ],
};
export const mobilityTitles = {M1:'Lower · Ankles and hips · 8 min',M2:'Upper · Thoracic and shoulders · 8 min',M3:'Full body · Gentle range · 9 min'};
export function mobility(routine) { return structuredClone(routines[routine] || []); }

export const cardioOptions = {
  mon:{name:'Monday run',protocol:'5:50 am. Run 5–10 km. Conversational, RPE 3–4 most weeks.'},
  rideEasy:{name:'Easy ride',protocol:'13 km at an easy effort. Thursday 6:00 am and 4:00 pm. Both rides easy in Week D.'},
  rideHard:{name:'Controlled harder ride',protocol:'13 km. One Thursday ride may include 3 × 4 min at RPE 7–8 with 3 min easy on a safe route. Keep the other ride easy. Reduce hard efforts with poor recovery.'},
  lake:{name:'Stroller lake run',protocol:'Fixed fortnightly 5 km. Easy conversational effort, RPE 3–4/10.'},
  hills:{name:'Hill sprints',protocol:'10–15 min easy. 4–6 × 8–12 sec controlled uphill with full walk-back recovery, then cool down. Replaces Friday speed. Clearance for higher-intensity running.',clearanceRequired:true},
  intervals:{name:'Norwegian 4 × 4',protocol:'10 min easy. 4 × 4 min hard controlled at RPE 8–9, 3 min easy between. Cool down 5–10 min. Aim for about monthly when recovered.'},
  family:{name:'Easy family run',protocol:'30–40 min conversational with family and stroller. Adapt to availability.'},
  solo:{name:'Easy solo run',protocol:'30–45 min conversational. Keep genuinely easy.'},
  threshold:{name:'Threshold run',protocol:'10 min easy. 2 × 10 min comfortably hard at RPE 7–8 with 3 min easy between, then 10 min cool-down. Start shorter if needed.'},
  benchmark:{name:'Solo 5 km benchmark',protocol:'Optional Week D or baseline. Same course and time of day, no stroller. Defer after a Friday speed test or if the fixed lake run conflicts.'},
  easyBenchmark:{name:'Standardised easy run',protocol:'Use the same route and record pace at a comparable heart rate. Week C checkpoint or Week D alternative to the solo 5 km.'},
  rest:{name:'Rest',protocol:'Rest or defer conditioning when recovery requires it.'},
};

const field = (id,label,unit='') => ({id,label,unit});
const measure = (id,name,protocol,day,fields,extra={}) => ({id,name,protocol,day,fields,...extra});
const liftFields = () => [field('kg','Load','kg'),field('reps','Repetitions','reps'),field('rir','Repetitions in reserve','RIR')];
const lr = unit => [field('left','Left',unit), field('right','Right',unit)];
export const assessments = [
  measure('throw','Rotational ball throw','If cleared, best of 3 each side. Same 3 kg ball, technique and surface. Rest 90–120 seconds.',1,lr('m'),{clearanceRequired:true}),
  measure('bench','Bench press','3–5 reps at about 2 RIR. Record kg, reps and RIR. Rest 3–5 minutes.',1,liftFields()),
  measure('press','Overhead press','3–5 reps at about 2 RIR. Record kg, reps and RIR. Rest 3–5 minutes.',1,liftFields()),
  measure('pull','Strict pull-up / chin-up','One set at about 1–2 RIR. Use the same grip each time.',1,[field('reps','Repetitions','reps')]),
  measure('broad','Standing broad jump','If cleared, best of 3. Same surface and technique. Rest 90–120 seconds.',2,[field('best','Best jump','cm')],{clearanceRequired:true}),
  measure('cmj','Countermovement jump','If cleared, best of 3. Same measurement method. Rest 90–120 seconds.',2,[field('best','Best jump','cm')],{clearanceRequired:true}),
  measure('rebound','Repeated rebound jumps','Optional. Five low rebounds. Record RSI only with valid contact and flight timing.',2,[field('rsi','Reactive strength index','m/s')],{optional:true,clearanceRequired:true}),
  measure('squat','Back squat','3–5 reps at about 2 RIR. Record kg, reps and RIR. Rest 3–5 minutes.',2,liftFields()),
  measure('acceleration','10 m / 30 m acceleration','Optional. Best of 2–3 with the same timing or video setup. Record both splits. Rest 2–3 minutes or longer. Choose acceleration or the Y-drill before trap bar.',4,[field('ten','10 m time','s'),field('thirty','30 m time','s')],{optional:true,clearanceRequired:true}),
  measure('yDrill','Reactive Y-drill','Optional alternative to acceleration. Four random cues at the same safe speed. Count correct clean cuts out of four.',4,[field('correct','Correct clean cuts','/4')],{optional:true,clearanceRequired:true}),
  measure('trap','Trap-bar deadlift','3–5 reps at about 2 RIR. Same handles and stance. Rest 3–5 minutes.',4,liftFields()),
  measure('mobility','Mobility / knee-to-wall','Measure both sides in centimetres. Optional shoulder flexion using a consistent measurement method.',null,[...lr('cm'),field('shoulder','Shoulder flexion (optional)','°')]),
  measure('fiveK','Solo 5 km','Optional Saturday. Same course/time, no stroller. Defer if Friday speed or the fixed lake run conflicts.',5,[field('seconds','5 km time','s')],{optional:true}),
  measure('easyRun','Standardised easy run','Alternative to the solo 5 km. Same route, pace at comparable heart rate.',5,[field('pace','Pace','s/km'),field('hr','Heart rate','bpm')],{optional:true}),
  measure('restHr','Garmin seven-day resting HR','Record the seven-day average under the same conditions.',null,[field('hr','Average resting HR','bpm')]),
  measure('vo2','Garmin estimated VO₂ max','Optional trend. Use the same device and activity type.',null,[field('estimate','Watch estimate','mL/kg/min')],{optional:true}),
];
export const checkpoints = [
  measure('strength','Recent Week B strength','Review recent B loads, reps, RIR and estimated strength trends for the four principal lifts. Use recent records; no extra maximal testing.',null,[field('bench','Bench estimate','kg'),field('press','Overhead press estimate','kg'),field('squat','Squat estimate','kg'),field('trap','Trap-bar estimate','kg')]),
  measure('broad','Standing broad jump','If cleared and recovered, replace the Wednesday landing drill with best of 3 broad jumps, 90–120 seconds rest.',2,[field('best','Best jump','cm')],{optional:true,clearanceRequired:true}),
  measure('easyRun','Easy pace at comparable HR','Use a regular easy run and compare pace at a similar heart rate.',0,[field('pace','Easy pace','s/km'),field('hr','Heart rate','bpm')]),
  measure('mobility','Knee-to-wall','Measure comfortable range on both sides and compare with the prior result.',null,lr('cm')),
  measure('recovery','Fatigue and adherence','Record fatigue, recovery and adherence. Keep testing low-fatigue and defer if not recovered.',null,[{...field('fatigue','Fatigue and recovery'),type:'text'},{...field('adherence','Training adherence'),type:'text'}]),
];
