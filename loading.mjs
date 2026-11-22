// Each quantity counts PAIRS. Barbell loads are total kilograms; DB loads are per hand.
export const plateSizes = Object.freeze([25,20,15,10,5,2,1,0.5]);
export function defaultInventory() {
  return {
    pairs: Object.fromEntries(plateSizes.map(size => [size, 1])),
    dumbbells: [4, 32]
  };
}

function numeric(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

// Bounded fewest-plate solution. The key is total weight added by PAIRS in kg;
// processing larger plates first resolves equally short solutions consistently.
export function platePlan(totalKg, barKg, inventory = defaultInventory()) {
  if (![20, 27].includes(barKg) || numeric(totalKg) === null) return null;
  const required = Number(totalKg) - barKg;
  if (!Number.isSafeInteger(required) || required < 0 || required > 5000) return null;
  const best = new Map([[0, []]]);
  for (const size of plateSizes) {
    const supplied = numeric(inventory?.pairs?.[size] ?? 0);
    if (!Number.isSafeInteger(supplied) || supplied < 0) return null;
    const pair = size * 2;
    const count = Math.min(supplied, Math.floor(required / pair));
    for (let i = 0; i < count; i++) {
      for (const [weight, used] of Array.from(best.entries())) {
        const sum = weight + pair;
        if (sum > required || (best.has(sum) && best.get(sum).length <= used.length + 1)) continue;
        best.set(sum, [...used, size]);
      }
    }
  }
  return best.get(required) ?? null;
}

export function canLoad(row, kg, inventory) {
  const weight = numeric(kg);
  if (weight === null || weight < 0) return false;
  if (row.equipment === 'bar' || row.equipment === 'trap') {
    return platePlan(weight, row.equipment === 'trap' ? 27 : 20, inventory) !== null;
  }
  if (row.equipment === 'db') return !!inventory?.dumbbells?.includes(weight) || (weight === 0 && /BW|body.?weight/i.test(row.loadText));
  if (row.equipment === 'added') return weight === 0;
  return false;
}

export function nextLoad(row, kg, inventory) {
  const weight = numeric(kg);
  if (weight === null || weight < 0 || row.role === 'skill') return null;
  if (row.equipment === 'bar' || row.equipment === 'trap') {
    if (!canLoad(row,weight,inventory)) return null;
    for (const jump of [1,2]) {
      if (canLoad(row, weight + jump, inventory)) return weight + jump;
    }
  }
  if (row.equipment === 'db' && canLoad(row, weight, inventory)) {
    const options = [...new Set(inventory.dumbbells)].filter(v => Number.isFinite(v) && v >= 4 && v <= 32).sort((a,b)=>a-b);
    // Endpoints alone describe a range, not a verified progression ladder.
    if (options.length === 2 && options[0] === 4 && options[1] === 32) return null;
    return options.find(v=>v > weight) ?? null;
  }
  return null;
}

// Keep original print identity, exposure role, set structure and per-side basis.
export function exposureKey(type,row) {
  return JSON.stringify([type,row.id,row.role,row.equipment,row.sets,row.dose,!!row.unilateral]);
}

function requiredRir(type,role) {
  if (role === 'light') return [4,10];
  if (role === 'top') return [1,3];
  if (role === 'backoff') return [2,3];
  if (type === 'B' && role === 'primary') return [1,3];
  return [2,3];
}

export function recentExposures(sessions,type,row,limit=12) {
  const key = exposureKey(type,row);
  const history = [];
  const seen = new Set();
  for (const session of sessions) {
    if (session.status !== 'done' || seen.has(session.id)) continue;
    if (session.snapshot?.type !== type) continue;
    const original = session.snapshot.rows?.find(r => exposureKey(type,r) === key);
    if (!original) continue;
    const actual = session.actual?.[original.id];
    if (!actual || actual.skip || actual.sub) continue;
    const recorded = (actual.sets || []).filter(s=>s.done === true);
    if (!recorded.length) continue;
    seen.add(session.id);
    const kg = numeric(recorded[0].kg);
    const finalRir = numeric(recorded.at(-1).rir);
    const [minRir,maxRir] = requiredRir(type,original.role);
    const upper = numeric(original.target);
    const atTarget = upper !== null && upper > 0 && recorded.every(set => {
      const reps = original.unilateral ? [set.left,set.right] : [set.reps];
      return numeric(set.kg) === kg && reps.every(value=>numeric(value) === upper);
    });
    const qualified = ['A','B'].includes(type) && original.role !== 'skill' &&
      actual.clean === true && actual.symptoms === false && !session.symptoms &&
      recorded.length === original.sets && recorded.length === actual.sets.length &&
      kg !== null && atTarget && finalRir !== null && finalRir >= minRir && finalRir <= maxRir;
    history.push({id:session.id,date:session.date,kg,qualified,sets:recorded,finalRir});
  }
  return history.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,limit);
}

export function progression(sessions,type,row,kg,inventory,decisions=[]) {
  const from = numeric(kg);
  if (!['A','B'].includes(type) || from === null) return null;
  const to = nextLoad(row,from,inventory);
  if (to === null) return null;
  const history = recentExposures(sessions,type,row,Infinity);
  const first = history[0];
  const second = first && history.find(item=>item.date !== first.date);
  if (![first,second].every(e=>e?.qualified && e.kg === from)) return null;
  // A repeat cannot erase a failed exposure on either qualifying date.
  if (history.some(e=>(e.date===first.date || e.date===second.date) && (!e.qualified || e.kg !== from))) return null;
  const key = exposureKey(type,row);
  const evidence = [second.id,first.id];
  const token = JSON.stringify([key,from,to,...evidence]);
  if (decisions.some(d=>d.token === token)) return null;
  return {key,from,to,evidence,token};
}

export function decide(recommendation,action,date=new Date().toISOString()) {
  if (!recommendation || !['accept','defer','decline'].includes(action)) throw new Error('Invalid progression decision.');
  return {...recommendation,evidence:[...recommendation.evidence],action,date};
}

export function acceptedLoad(type,row,decisions=[]) {
  const key = exposureKey(type,row);
  return decisions.findLast(d=>d.key === key && d.action === 'accept')?.to ?? row.load;
}

// Epley estimates are descriptive and deliberately do not change reference 1RMs.
export function estimatedMax(kg,reps) {
  const load = numeric(kg), count = numeric(reps);
  if (load === null || load <= 0 || !Number.isInteger(count) || count < 1 || count > 10) return null;
  return count === 1 ? load : Math.round(load*(1+count/30)*10)/10;
}
