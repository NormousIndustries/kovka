// v1 stores one coherent programme ledger. A transaction commits both the ledger and its revision.
const DB_NAME = 'kovka-training';
const DB_VERSION = 1;
const CURRENT = 'current';
const OBJECT_STORE = 'ledger';
const PROGRAMME = '2.3';
const BACKUP_FORMAT = 'kovka.encrypted-backup';
const ITERATIONS = 600_000;
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const tag = encoder.encode(BACKUP_FORMAT + '/1');

function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}
function check(condition, message) {
  if (!condition) throw new Error(message);
}
function validDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const ms = Date.parse(s + 'T00:00:00Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === s;
}
function safeTree(value) {
  if (value === null || ['string','boolean'].includes(typeof value)) return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(safeTree);
  return record(value) && Object.entries(value).every(([key, child]) =>
    !['__proto__','constructor','prototype'].includes(key) && safeTree(child));
}

export function validateState(state) {
  check(record(state) && state.schema === 1 && state.programme === PROGRAMME,
    'This file uses an unsupported KOVKA data or programme version.');
  check(Number.isSafeInteger(state.rev) && state.rev >= 0, 'Invalid data revision.');
  const p = state.prefs;
  check(record(p) && validDate(p.start) && validDate(p.anchor), 'Invalid programme dates.');
  check(record(p.plates) && Object.entries(p.plates).every(([size, qty]) =>
    [0.5,1,2,5,10,15,20,25].includes(Number(size)) && Number.isSafeInteger(qty) && qty >= 0),
    'Invalid plate inventory.');
  check(Array.isArray(p.db) && p.db.every(kg => Number.isFinite(kg) && kg >= 4 && kg <= 32),
    'Invalid selectable dumbbell weights.');
  check(record(p.refs) && ['bench','press','squat','trap'].every(id =>
    p.refs[id] === null || Number.isFinite(p.refs[id]) && p.refs[id] > 0), 'Invalid reference lifts.');
  for (const k of ['sessions','moves','stages','assess']) check(record(state[k]), 'Invalid ' + k + ' records.');
  for (const k of ['decisions','body']) check(Array.isArray(state[k]), 'Invalid ' + k + ' records.');
  for (const [id, s] of Object.entries(state.sessions)) {
    check(record(s) && id === s.id && validDate(s.date)
      && ['active','paused','done','skipped'].includes(s.status)
      && record(s.snapshot) && typeof s.snapshot.kind === 'string'
      && Array.isArray(s.snapshot.rows) && record(s.actual), 'Invalid workout record.');
    check(s.snapshot.rows.every(r => record(r) && typeof r.id === 'string' && typeof r.name === 'string'),
      'Invalid exercise prescription.');
    check(Object.values(s.actual).every(a => record(a) && (!('sets' in a) ||
      (Array.isArray(a.sets) && a.sets.every(set => record(set) && typeof set.done === 'boolean')))),
      'Invalid exercise log.');
  }
  check(state.decisions.every(record) && state.body.every(record), 'Invalid progression or body record.');
  for(const move of Object.values(state.moves)){
    check(record(move)&&validDate(move.date)&&record(move.snapshot)&&validDate(move.snapshot.origin)
      &&Array.isArray(move.snapshot.rows),'Invalid rescheduled session.');
  }
  for(const e of state.body){
    check(validDate(e.date)&&['kg','waist','fat'].every(k=>e[k]==null||Number.isFinite(e[k])),'Invalid body measurement.');
  }
  for(const a of Object.values(state.assess)){
    check(record(a)&&validDate(a.date)&&record(a.plan)&&record(a.results)&&['baseline','assessment','checkpoint'].includes(a.mode),'Invalid assessment.');
    check(Object.values(a.results).every(v=>record(v)&&record(v.values)),'Invalid assessment result.');
  }
  for(const stage of Object.values(state.stages)){
    check(record(stage)&&[1,2,3].includes(stage.level),'Invalid athletic stage.');
  }
  check(safeTree(state), 'The records contain invalid data.');
  return state;
}

// Each entry creates/migrates exactly one IndexedDB version inside the upgrade transaction.
const migrations = [
  db => db.createObjectStore(OBJECT_STORE),
];
function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error('Local storage is unavailable in this browser.'));
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    let blocked = false;
    request.onupgradeneeded = e => {
      for (let i = e.oldVersion; i < e.newVersion; i++) migrations[i](request.result, request.transaction);
    };
    request.onblocked = () => {
      blocked = true;
      reject(new Error('Close the other KOVKA tabs and reopen to finish updating local storage.'));
    };
    request.onerror = () => reject(request.error || new Error('Could not open local storage.'));
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) { db.close(); return; }
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

export class RevisionConflict extends Error {
  constructor() {
    super('A newer edit was saved in another tab. Reload KOVKA before making further edits.');
    this.name = 'RevisionConflict';
  }
}
export function nextRevision(candidate, stored) {
  if (candidate.rev !== (stored?.rev ?? 0)) throw new RevisionConflict();
  return { ...candidate, rev: candidate.rev + 1 };
}
async function transact(write, candidate) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(OBJECT_STORE, write ? 'readwrite' : 'readonly');
      const store = tx.objectStore(OBJECT_STORE);
      const read = store.get(CURRENT);
      let result = null;
      let failure;
      tx.onabort = () => reject(failure || tx.error || new Error('Could not save local data. Check the available device storage.'));
      tx.oncomplete = () => resolve(result);
      read.onsuccess = () => {
        try {
          result = read.result ?? null;
          if (write) {
            result = nextRevision(candidate, result);
            store.put(result, CURRENT);
          } else if (result) validateState(result);
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
    });
  } finally {
    db.close();
  }
}
export function loadState() { return transact(false); }
export async function saveState(state) {
  // Freeze the user's intended edit before yielding to another user event.
  const snapshot = structuredClone(validateState(state));
  return transact(true, snapshot);
}

function base64(bytes) {
  let str = '';
  for (let i = 0; i < bytes.length; i += 0x4000) {
    str += String.fromCharCode(...bytes.subarray(i, i + 0x4000));
  }
  return btoa(str);
}
function bytes(value, size) {
  check(typeof value === 'string' && value.length > 0 && value.length % 4 === 0,
    'Invalid backup encoding.');
  if (size) check(value.length === Math.ceil(size / 3) * 4, 'Invalid backup header.');
  let decoded;
  try { decoded = Uint8Array.from(atob(value), c => c.charCodeAt(0)); }
  catch { throw new Error('Invalid backup encoding.'); }
  check(base64(decoded) === value && (!size || decoded.length === size), 'Invalid backup encoding.');
  return decoded;
}
async function derive(password, salt) {
  check(typeof password === 'string' && password.length > 0, 'Enter a backup passphrase.');
  check(globalThis.crypto?.subtle, 'Encrypted backups need HTTPS or localhost and a browser with Web Crypto.');
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name:'PBKDF2', salt, iterations:ITERATIONS, hash:'SHA-256' }, material,
    { name:'AES-GCM', length:256 }, false, ['encrypt','decrypt']);
}
export async function encryptBackup(state, password) {
  const plaintext = encoder.encode(JSON.stringify(validateState(state)));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await derive(password, salt);
  const encrypted = await crypto.subtle.encrypt({ name:'AES-GCM', iv, additionalData:tag, tagLength:128 }, key, plaintext);
  return {format:BACKUP_FORMAT,version:1,cipher:'AES-256-GCM',kdf:'PBKDF2-SHA256',
    iterations:ITERATIONS,salt:base64(salt),iv:base64(iv),ciphertext:base64(new Uint8Array(encrypted))};
}
export async function decryptBackup(envelope, password) {
  check(record(envelope) && envelope.format === BACKUP_FORMAT && envelope.version === 1
    && envelope.cipher === 'AES-256-GCM' && envelope.kdf === 'PBKDF2-SHA256'
    && envelope.iterations === ITERATIONS, 'This file is not a supported encrypted KOVKA backup.');
  const salt = bytes(envelope.salt, 16);
  const iv = bytes(envelope.iv, 12);
  const ciphertext = bytes(envelope.ciphertext);
  check(ciphertext.length > 16, 'The encrypted backup is incomplete.');
  const key = await derive(password, salt);
  let decrypted;
  try {
    decrypted = await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:tag,tagLength:128}, key, ciphertext);
  } catch {
    throw new Error('The backup could not be unlocked. Check the passphrase and the original file.');
  }
  let state;
  try { state = JSON.parse(decoder.decode(decrypted)); }
  catch { throw new Error('The backup does not contain readable KOVKA records.'); }
  return validateState(state);
}
