import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {
  decryptBackup, encryptBackup, nextRevision, RevisionConflict, validateState,
} from '../storage.mjs';

function fixture() {
  return {
    schema:1, programme:'2.3', rev:0,
    prefs:{start:'2026-11-23',anchor:'2026-11-28',plates:{'0.5':1, '25':1},db:[4,32],
      refs:{bench:25,press:15,squat:30,trap:40},units:'metric'},
    sessions:{w1:{id:'w1',date:'2026-11-24',status:'paused',snapshot:{kind:'gym',type:'A',
      rows:[{id:'bench',name:'Bench press',load:60}]},actual:{bench:{
        sets:[{done:true,kg:60,reps:7,rir:2},{done:false}],notes:'Controlled'}}}},
    moves:{},decisions:[],stages:{},body:[],assess:{},
  };
}

test('an encrypted backup restores the entire draft, programme snapshot and configuration', async () => {
  const source = fixture();
  const encrypted = await encryptBackup(source, 'private test passphrase');
  assert.ok(!JSON.stringify(encrypted).includes('Bench press'));
  assert.deepEqual(await decryptBackup(encrypted, 'private test passphrase'), source);
  const second = await encryptBackup(source, 'private test passphrase');
  assert.notEqual(encrypted.salt, second.salt);
  assert.notEqual(encrypted.iv, second.iv);
  assert.notEqual(encrypted.ciphertext, second.ciphertext);
});

test('incorrect password, changed bytes, unknown versions and malicious work factors fail validation', async () => {
  const encrypted = await encryptBackup(fixture(), 'training records');
  const tampered = Buffer.from(encrypted.ciphertext,'base64');
  tampered[tampered.length-1] ^= 1;
  await assert.rejects(decryptBackup(encrypted, 'wrong'), /unlocked/);
  await assert.rejects(decryptBackup({...encrypted,ciphertext:tampered.toString('base64')}, 'training records'), /unlocked/);
  for (const change of [{iterations:1e12},{iterations:1},{version:0},{format:'other'},{salt:'AAAA'},{iv:'bad!'},{ciphertext:''}]) {
    await assert.rejects(decryptBackup({...encrypted,...change}, 'training records'));
  }
  await assert.rejects(encryptBackup(fixture(), ''), /passphrase/);
});

test('invalid dates, schema, inventory, lift data and nested sessions are rejected', () => {
  for (const corrupt of [
    s => s.schema++, s => s.prefs.start = '2026-02-30', s => s.prefs.plates['25'] = -1,
    s => s.prefs.db = [33], s => s.prefs.refs.bench = -1, s => s.sessions.w1.status = 'unknown',
    s => s.sessions.w1.id = 'w2', s => s.sessions.w1.actual.bench.sets = [null],
    s => s.sessions.w1.snapshot.rows = [42], s => s.assess = [], s => s.body = ['garbage'],
    s => s.sessions.w1.actual.bench.extra = JSON.parse('{"__proto__":{"bad":true}}'),
  ]) {
    const state = fixture();
    corrupt(state);
    assert.throws(() => validateState(state));
  }
});

test('revision checks reject stale writers, including stale snapshots after restoration', () => {
  const initial = fixture();
  const saved = nextRevision(initial,null);
  assert.equal(saved.rev,1);
  assert.equal(initial.rev,0);
  assert.throws(() => nextRevision(initial,saved),RevisionConflict);
  const next = nextRevision(saved,saved);
  assert.equal(next.rev,2);
  assert.throws(() => nextRevision(saved,next),RevisionConflict);
});

// Set KOVKA_TEST_BROWSER to a Chromium/Edge executable and install Playwright to include this check.
test('IndexedDB commits survive reload, reject a concurrent tab and retain the ledger after a failed import',
  {skip:!process.env.KOVKA_TEST_BROWSER}, async t => {
    const require = createRequire(import.meta.url);
    const playwright = process.env.KOVKA_PLAYWRIGHT || (process.env.NODE_REPL_NODE_MODULE_DIRS
      ? join(process.env.NODE_REPL_NODE_MODULE_DIRS,'playwright') : 'playwright');
    const {chromium} = require(playwright);
    const module = await readFile(new URL('../storage.mjs',import.meta.url));
    const server = createServer((req,res) => {
      if (req.url === '/storage.mjs') {
        res.writeHead(200,{'Content-Type':'text/javascript'}).end(module);
      } else {
        res.writeHead(200,{'Content-Type':'text/html'}).end('<title>KOVKA storage test</title>');
      }
    });
    await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
    t.after(() => new Promise(resolve => server.close(resolve)));
    const browser = await chromium.launch({executablePath:process.env.KOVKA_TEST_BROWSER,headless:true});
    t.after(() => browser.close());
    const context = await browser.newContext();
    const first = await context.newPage();
    const second = await context.newPage();
    const origin = 'http://127.0.0.1:' + server.address().port;
    await Promise.all([first.goto(origin), second.goto(origin)]);
    const initial = fixture();
    assert.equal(await first.evaluate(async () => (await import('/storage.mjs')).loadState()),null);
    const saved = await first.evaluate(async state => (await import('/storage.mjs')).saveState(state),initial);
    assert.equal(saved.rev,1);
    await first.reload();
    assert.deepEqual(await first.evaluate(async () => (await import('/storage.mjs')).loadState()),saved);
    const results = await Promise.all([first,second].map((page,i) => page.evaluate(async ({saved,i}) => {
      const store = await import('/storage.mjs');
      saved.sessions.w1.actual.bench.notes = 'write ' + i;
      try { await store.saveState(saved); return 'success'; }
      catch (e) { return e.name; }
    },{saved,i})));
    assert.deepEqual(results.sort(),['RevisionConflict','success']);
    const before = await first.evaluate(async () => (await import('/storage.mjs')).loadState());
    assert.equal(before.rev,2);
    const after = await first.evaluate(async () => {
      const store = await import('/storage.mjs');
      const current = await store.loadState();
      const backup = await store.encryptBackup(current,'correct');
      try { await store.saveState(await store.decryptBackup(backup,'wrong')); }
      catch {}
      return store.loadState();
    });
    assert.deepEqual(after,before);
    const clean = await browser.newContext();
    const empty = await clean.newPage();
    await empty.goto(origin);
    const envelope = await first.evaluate(async () => {
      const store = await import('/storage.mjs');
      return store.encryptBackup(await store.loadState(),'correct');
    });
    const restored = await empty.evaluate(async envelope => {
      const store = await import('/storage.mjs');
      const state = await store.decryptBackup(envelope,'correct');
      state.rev = 0;
      await store.saveState(state);
      return store.loadState();
    },envelope);
    assert.deepEqual(restored,{...before,rev:1});
  });

