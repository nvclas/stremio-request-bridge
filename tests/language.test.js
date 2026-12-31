import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startHarness, TOKEN } from './helpers/harness.js';

const env = { WANTED_LANGUAGE: 'german', FOLLOW_UP: 'true', SEARCH_AGAIN_MINUTES: '1440' };
const names = (...list) => list.map((name) => ({ name }));
const searches = (mock) => mock.calls.filter((c) => c.method === 'POST' && c.path === '/command').map((c) => c.body);
const HOUR = 3_600_000;

function run(name, options, check) {
  test(name, async () => {
    const h = await startHarness(options);
    try { await check(h); } finally { await h.close(); }
  });
}

const movie = (h, languages, more = {}) => {
  const it = { id: 5, title: 'Film', imdbId: 'tt1', monitored: true, movieFile: { id: 50, languages: names(...languages) }, ...more };
  h.radarr.state.movies.set('tt1', it);
  return it;
};
// Three episodes with files; the languages are given per episode.
const season = async (h, ...languages) => {
  await h.get(`/${TOKEN}/do/season/tt10/1`);
  await h.settled();
  h.sonarr.state.files = languages.map((list, i) => ({ id: 100 + i, seasonNumber: 1, languages: names(...list) }));
  h.sonarr.state.episodes.forEach((e, i) => { if (languages[i]) Object.assign(e, { hasFile: true, episodeFileId: 100 + i }); });
  h.sonarr.calls.length = 0;
  h.advance(HOUR);
};

run('a movie in another language can be searched again after a pause', { env: { ...env, FOLLOW_UP: 'false' } }, async (h) => {
  const it = movie(h, ['English', 'Japanese']);
  const [offer] = await h.streams('movie', 'tt1');
  assert.match(offer.name, /Auf Deutsch suchen/);
  assert.match(offer.description, /Englisch und Japanisch/);
  await h.get(new URL(offer.url).pathname);
  assert.match((await h.streams('movie', 'tt1'))[0].name, /Angefordert/);
  await h.settled();
  assert.deepEqual(searches(h.radarr), [{ name: 'MoviesSearch', movieIds: [5] }]);

  it.lastSearchTime = new Date(1_000_000).toISOString();
  h.advance(HOUR);
  const [searched] = await h.streams('movie', 'tt1');
  assert.match(searched.name, /Noch nicht auf Deutsch/);
  assert.match(searched.url, /notice\/wait/);
  await h.get(new URL(offer.url).pathname); // the list on screen can be old
  assert.equal(searches(h.radarr).length, 1);

  h.advance(24 * HOUR);
  await h.get(new URL((await h.streams('movie', 'tt1'))[0].url).pathname);
  assert.equal(searches(h.radarr).length, 2);
});

run('the pause is 10 minutes by default', { env: { WANTED_LANGUAGE: 'German' } }, async (h) => {
  movie(h, ['English'], { lastSearchTime: new Date(1_000_000).toISOString() });
  h.advance(9 * 60_000);
  assert.match((await h.streams('movie', 'tt1'))[0].name, /Noch nicht auf Deutsch/);
  h.advance(2 * 60_000);
  assert.match((await h.streams('movie', 'tt1'))[0].name, /Auf Deutsch suchen/);
});

run('without a pause the search is always offered', { env: { WANTED_LANGUAGE: 'German', SEARCH_AGAIN_MINUTES: '0' } }, async (h) => {
  movie(h, ['English'], { lastSearchTime: new Date(1_000_000).toISOString() });
  assert.match((await h.streams('movie', 'tt1'))[0].name, /Auf Deutsch suchen/);
});

run('a better version on its way is shown as a download', { env }, async (h) => {
  movie(h, ['English']);
  h.radarr.state.queue.push({ movieId: 5, size: 100, sizeleft: 50 });
  assert.match((await h.streams('movie', 'tt1'))[0].name, /50 %/);
});

run('the wanted language, or no known one, needs no search', { env }, async (h) => {
  for (const languages of [['English', 'German'], ['Unknown'], []]) {
    movie(h, languages);
    assert.deepEqual(await h.streams('movie', 'tt1'), []);
  }
});

run('without WANTED_LANGUAGE nothing changes', {}, async (h) => {
  movie(h, ['English']);
  assert.deepEqual(await h.streams('movie', 'tt1'), []);
});

run('the delete entries stay next to it', { env: { ...env, ALLOW_DELETE: 'true' } }, async (h) => {
  movie(h, ['English']);
  assert.equal((await h.streams('movie', 'tt1')).length, 3);
});

run('only episodes in another language are offered and searched', { radarr: false, sonarr: true, env }, async (h) => {
  await season(h, ['English'], ['German', 'English'], ['French']);
  assert.deepEqual(await h.streams('series', 'tt10:1:2'), []);
  const [offer] = await h.streams('series', 'tt10:1:1');
  assert.match(offer.name, /Auf Deutsch suchen/);
  assert.match(offer.description, /Staffel 1/);
  await h.get(new URL(offer.url).pathname);
  await h.settled();
  assert.deepEqual(searches(h.sonarr), [{ name: 'SeasonSearch', seriesId: 1, seasonNumber: 1 }, { name: 'EpisodeSearch', episodeIds: [1, 3] }]);
});

run('a season pauses after a search, unless an episode is missing', { radarr: false, sonarr: true, env }, async (h) => {
  await season(h, ['English'], ['English'], ['English']);
  const [first, , third] = h.sonarr.state.episodes;
  first.lastSearchTime = new Date(1_000_000).toISOString();
  assert.match((await h.streams('series', 'tt10:1:2'))[0].name, /Noch nicht auf Deutsch/);
  await h.get(`/${TOKEN}/do/season/tt10/1`);
  assert.equal(searches(h.sonarr).length, 0);
  h.advance(HOUR);
  Object.assign(third, { hasFile: false, airDateUtc: '2999-01-01T00:00:00Z' }); // not aired yet
  await h.get(`/${TOKEN}/do/season/tt10/1`);
  assert.equal(searches(h.sonarr).length, 0);
  h.advance(HOUR);
  third.airDateUtc = '1960-01-01T00:00:00Z';
  await h.get(`/${TOKEN}/do/season/tt10/1`);
  await h.settled();
  assert.equal(searches(h.sonarr)[0].name, 'SeasonSearch');
});
