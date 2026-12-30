import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startHarness, TOKEN } from './helpers/harness.js';

const BY_ID = 'Found matching series via grab history, but release was matched to series by ID. Automatic import is not possible. See the FAQ for details.';
const HOOK = `/${TOKEN}/hook/sonarr`;
const row = (episodeId, message = BY_ID, state = 'importBlocked') => ({ seriesId: 9, episodeId, downloadId: 'nzb 1', title: 'Der.Titel.S01', trackedDownloadState: state, statusMessages: [{ title: 'x', messages: [message] }] });
const file = (episodeId, more = {}) => ({ path: `/done/${episodeId}.mkv`, folderName: 'Der.Titel.S01', series: { id: 9 }, episodes: [{ id: episodeId }], quality: { quality: { id: 3 } }, languages: [{ id: 4 }], releaseGroup: 'G', indexerFlags: 0, releaseType: 'singleEpisode', rejections: [], ...more });
const imports = (h) => h.sonarr.calls.filter((c) => c.method === 'POST' && c.path === '/command' && c.body.name === 'ManualImport').map((c) => c.body);

function run(name, { queue, importable }, check) {
  test(name, async () => {
    const h = await startHarness({ radarr: false, sonarr: true });
    try {
      h.sonarr.state.queue = queue;
      h.sonarr.state.importable = importable;
      await check(h);
    } finally { await h.close(); }
  });
}
const press = async (h) => { assert.equal((await h.get(HOOK, { method: 'POST', body: '{"eventType":"Test"}' })).status, 200); await h.settled(); };

run('a season that was matched by id is imported once, with everything Sonarr knows about the files', { queue: [row(1), row(2)], importable: () => [file(1), file(2)] }, async (h) => {
  await press(h);
  const [first, ...more] = imports(h);
  assert.equal(more.length, 0);
  assert.equal(first.importMode, 'auto');
  assert.deepEqual(first.files[1], { path: '/done/2.mkv', folderName: 'Der.Titel.S01', seriesId: 9, episodeIds: [2], quality: { quality: { id: 3 } }, languages: [{ id: 4 }], releaseGroup: 'G', indexerFlags: 0, releaseType: 'singleEpisode', downloadId: 'nzb 1' });
});

run('downloads that wait for another reason, or do not wait, are left alone', { queue: [row(1, 'Not an upgrade for existing episode file(s)'), row(2, BY_ID, 'downloading')], importable: () => [file(1), file(2)] }, async (h) => {
  await press(h);
  assert.equal(imports(h).length, 0);
});

run('files with objections, of another series or of other episodes are not imported', { queue: [row(1), row(2)], importable: () => [file(1, { rejections: [{ reason: 'Sample' }] }), file(2, { series: { id: 8 } }), file(3), file(2, { episodes: [] }), file(2, { episodes: [{ id: 2 }, { id: 3 }] })] }, async (h) => {
  await press(h);
  assert.equal(imports(h).length, 0);
});

let looks = 0;
run('files that show up late are still imported', { queue: [row(1)], importable: () => (++looks < 4 ? [] : [file(1)]) }, async (h) => {
  await press(h);
  assert.equal(imports(h).length, 1);
});

run('two notices at the same time import only once', { queue: [row(1)], importable: () => [file(1)] }, async (h) => {
  await Promise.all([press(h), press(h)]);
  assert.equal(imports(h).length, 1);
});

run('only a POST with the token does anything', { queue: [row(1)], importable: () => [file(1)] }, async (h) => {
  assert.equal((await h.get(HOOK)).status, 404);
  assert.equal((await h.get('/wrong-token-0123456789/hook/sonarr', { method: 'POST' })).status, 404);
  await h.settled();
  assert.equal(imports(h).length, 0);
});
