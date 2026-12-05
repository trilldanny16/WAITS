const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');
const source = ts.transpileModule(fs.readFileSync('src/features/onboarding/draft.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
function setup({ existing = { onboarding_completed: false }, saveError = null, storageError = false } = {}) {
  const storage = new Map(); const writes = [];
  const store = { getItem: async key => storage.get(key) || null, setItem: async (key, value) => { storage.set(key, value) }, removeItem: async key => { if (storageError) throw Error('storage unavailable'); storage.delete(key) } };
  const supabase = { from: table => {
    assert.equal(table, 'profiles'); let write = null;
    const query = { select: () => query, eq: () => query, update: fields => { write = fields; writes.push(fields); return query }, insert: fields => { write = fields; writes.push(fields); return query }, maybeSingle: async () => write ? { data: saveError ? null : { id: 'member-a' }, error: saveError } : { data: existing, error: null } };
    return query;
  } };
  const exports = {};
  vm.runInNewContext(source, { exports, require: name => name.includes('async-storage') ? store : { supabase } });
  return { api: exports, storage, writes };
}
(async () => {
  const draft = { displayName: ' Jordan ', username: 'Jordan_7', hometown: 'Miami, Florida' };
  const { api, writes } = setup();
  assert.equal(api.validateOnboarding(draft), null);
  assert.match(api.validateOnboarding({ ...draft, username: 'bad.name' }), /username/);
  assert.match(api.validateOnboarding({ ...draft, hometown: '' }), /city/);
  await api.saveOnboardingDraft('member-a', draft);
  assert.equal((await api.loadOnboardingDraft('member-a')).displayName, ' Jordan ');
  assert.equal((await api.loadOnboardingDraft('member-b')).displayName, '');
  await api.completeOnboarding('member-a', draft);
  assert.equal(writes[0].username, 'jordan_7');
  assert.equal(writes[0].onboarding_completed, true);
  for (const key of ['bio', 'weekly_rhythm', 'favorite_split', 'is_pro']) assert.equal(key in writes[0], false);
  assert.equal((await api.loadOnboardingDraft('member-a')).displayName, '');
  const returning = setup({ existing: { onboarding_completed: true } });
  await returning.api.completeOnboarding('member-a', draft);
  assert.equal(returning.writes.length, 0);
  const failed = setup({ saveError: { code: '23505' } });
  await failed.api.saveOnboardingDraft('member-a', draft);
  await assert.rejects(failed.api.completeOnboarding('member-a', draft), error => error.code === '23505');
  assert.equal((await failed.api.loadOnboardingDraft('member-a')).username, 'Jordan_7');
  const cleanup = setup({ storageError: true });
  await cleanup.api.completeOnboarding('member-a', draft);
  const missing = setup({ existing: null });
  await missing.api.completeOnboarding('member-a', draft);
  assert.equal(missing.writes[0].id, 'member-a');
  console.log('PASS: setup without bio/schedule; username format and normalization; account-isolated drafts; optional data preserved; completed accounts untouched; failed saves retain input; missing profile insertion; local cleanup failure does not undo successful setup. Mocked persistence only; no live accounts changed.');
})().catch(error => { console.error(error); process.exitCode = 1 });

