const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createAutoBackup, fileName, KEEP } = require('../electron/auto-backup.cjs');

async function setup() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'drinker-auto-'));
  const folder = path.join(dir, 'backups');
  await fs.mkdir(folder);
  const auto = createAutoBackup({ settingsFile: path.join(dir, 'auto-backup.json') });
  return { dir, folder, auto };
}

test('nothing runs until a folder and schedule are chosen', async () => {
  const { folder, auto } = await setup();
  assert.equal(await auto.due(), false);
  assert.match((await auto.run('{}')).message, /Choose a folder/);
  await auto.setFolder(folder);
  assert.equal(await auto.due(), false, 'still off');
  await auto.setEvery('weekly');
  assert.equal(await auto.due(), true);
});

test('a daily backup runs once a day and keeps only the newest ten of its own files', async () => {
  const { dir, folder, auto } = await setup();
  await auto.setFolder(folder);
  await auto.setEvery('daily');
  await fs.writeFile(path.join(folder, 'my notes.json'), 'keep me');
  const start = new Date(2026, 11, 1, 9, 0);
  for (let day = 0; day < KEEP + 3; day++) {
    const now = new Date(start.getTime() + day * 24 * 60 * 60 * 1000);
    assert.equal((await auto.run(`{"day":${day}}`, { now })).ok, true);
    const soon = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    assert.equal((await auto.run('{}', { now: soon })).skipped, true, 'not due again yet');
  }
  const files = (await fs.readdir(folder)).sort();
  assert.equal(files.length, KEEP + 1);
  assert.ok(files.includes('my notes.json'), "other files aren't touched");
  assert.ok(!files.includes(fileName(start)), 'the oldest backups were removed');
  // Settings survive a restart.
  const again = createAutoBackup({ settingsFile: path.join(dir, 'auto-backup.json') });
  const state = await again.state();
  assert.equal(state.every, 'daily');
  assert.equal(state.folder, folder);
  assert.match(state.lastName, /auto-backup 2026-12-13 0900\.json$/);
});

test('a forced backup runs even when not due, and bad values are refused', async () => {
  const { folder, auto } = await setup();
  await auto.setFolder(folder);
  assert.equal((await auto.run('{}', { force: true })).ok, true);
  assert.equal((await auto.setFolder('relative/path')).folder, null);
  assert.equal((await auto.setEvery('hourly')).every, 'off');
});
