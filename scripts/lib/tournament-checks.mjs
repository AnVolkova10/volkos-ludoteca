// The checks of a release that try the tournament on a real web app: reads, refusals and real saves, on rows made
// up for this and removed afterwards. No row of Ángela's is touched: the ones added here carry a token that starts
// with CHECK_TOKEN, and only those are removed, one by one, wherever they are by then. A tab is never emptied and
// put back: someone may be loading a play meanwhile.
import { randomBytes } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { TOURNAMENT_TABS } from './tabs.mjs';

export const CHECK_TOKEN = 'zzcheck';
const TABS = Object.keys(TOURNAMENT_TABS);
const newToken = () => `${CHECK_TOKEN}${randomBytes(9).toString('hex')}`;

/** The rows of the tournament's tabs these checks added, as [{ title, rowNumber }], from the last one up. */
export function throwawayRows(tabs) {
  return TABS.flatMap(title => {
    const rows = tabs[title] ?? [];
    const at = (rows[0] ?? []).indexOf('token');
    return at === -1 ? [] : rows.flatMap((row, index) => (index > 0 && String(row[at] ?? '').startsWith(CHECK_TOKEN) ? [{ title, rowNumber: index + 1 }] : []));
  }).sort((a, b) => b.rowNumber - a.rowNumber);
}

async function removeThrowaway(openSheet) {
  const sheet = await openSheet({ write: true });
  const rows = throwawayRows(sheet.tabs);
  // From the last row up, so removing one does not move the ones still to remove.
  for (const { title, rowNumber } of rows) await sheet.api.deleteRows(sheet.sheets.find(tab => tab.title === title).sheetId, rowNumber);
  return rows.length;
}

/**
 * `ask(url, body)` asks the web app; `expect(what, ok, detail)` records a check; `openSheet` opens the spreadsheet
 * directly; `firstGame` is the number of a real game, which is only named, never changed.
 */
export async function checkTournament({ ask, url, key, expect, openSheet, firstGame }) {
  const codesOf = result => (result.answer?.errors ?? []).map(issue => issue.code).join(', ') || (result.page ? `HTTP ${result.page}, not JSON` : 'none');
  const read = async () => (await ask(`${url}?action=getTournament`)).answer;

  const first = await ask(`${url}?action=getTournament`);
  expect('reading the tournament needs no key', first.answer?.ok === true, `${first.answer?.data?.plays?.length ?? 0} plays in ${first.took} ms`);
  if (first.answer?.ok !== true) return;
  if (first.answer.data.ready !== true) { console.log('  ---- the sheet has no tournament tabs: saving to the tournament was NOT tried.'); return; }

  for (const [what, action] of [['a person', 'savePerson'], ['an edition', 'saveEvent'], ['a play', 'savePlay']]) {
    const result = await ask(url, { action, payload: { token: newToken() } });
    expect(`${what} without the key is refused`, result.answer?.ok === false && result.answer.errors?.[0]?.code === 'unauthorized', codesOf(result));
  }

  const left = await removeThrowaway(openSheet);
  if (left > 0) console.log(`  ---- ${left} row(s) of a check that did not finish were removed first.`);
  const before = (await read()).data;

  try {
    const tag = randomBytes(2).toString('hex');
    const people = [];
    for (const [name, color, color2] of [[`zz check ${tag} a`, 'red', 'black'], [`zz check ${tag} b`, 'white', '']]) {
      const saved = await ask(url, { action: 'savePerson', payload: { name, color, color2, token: newToken() }, key });
      expect(`a person is added (${color}${color2 ? `, and ${color2} as a second colour` : ''})`, saved.answer?.ok === true && /^P\d+$/.test(saved.answer.data?.person?.id ?? '') && saved.answer.data.person.name === name && saved.answer.data.person.color2 === color2, `${codesOf(saved)}, ${saved.took} ms`);
      people.push(saved.answer?.data?.person);
    }
    if (people.some(person => !person)) return;
    const [a, b] = people.map(person => person.id);
    const renamed = await ask(url, { action: 'savePerson', payload: { id: b, name: `zz check ${tag} B`, color: 'blue' }, key });
    expect('a name is corrected and the id stays', renamed.answer?.data?.person?.id === b && renamed.answer.data.person.color === 'blue', codesOf(renamed));
    const kept = await ask(url, { action: 'savePerson', payload: { id: a, name: people[0].name, color: 'red' }, key });
    expect('a save that says nothing of the second colour keeps it', kept.answer?.data?.person?.color2 === 'black', codesOf(kept));
    expect('a colour that is not of the list is refused (teal)', (await ask(url, { action: 'savePerson', payload: { id: b, name: `zz check ${tag} B`, color: 'teal' }, key })).answer?.errors?.[0]?.code === 'invalid_value');
    expect('a name someone else has is refused', (await ask(url, { action: 'savePerson', payload: { id: b, name: people[0].name, color: 'blue' }, key })).answer?.errors?.[0]?.code === 'name_taken');

    const seats = [{ person: a, color: 'red' }, { person: b, color: 'blue' }];
    const event = await ask(url, { action: 'saveEvent', payload: { name: `zz check ${tag}`, date: '2026-12-20', seats, games: [{ gameId: firstGame, discipline: 'risk' }], token: newToken() }, key });
    const eventId = event.answer?.data?.event?.id;
    expect('an edition is added, with who plays and its games', event.answer?.ok === true && isDeepStrictEqual(event.answer.data.event.seats, seats) && event.answer.data.event.date === '2026-12-20', `${codesOf(event)}, ${event.took} ms`);
    if (!eventId) return;
    expect('an edition is T and its number', /^T[1-9]\d*$/.test(eventId), eventId);
    // The number it is asked to have: the one after, which nobody has. And one that is taken is refused.
    const asked = Number(eventId.slice(1)) + 1;
    const second = await ask(url, { action: 'saveEvent', payload: { name: `zz check ${tag} 2`, number: asked, date: '2026-12-20', seats, games: [], token: newToken() }, key });
    expect('an edition takes the number it is asked to have', second.answer?.data?.event?.id === `T${asked}`, codesOf(second));
    const taken = await ask(url, { action: 'saveEvent', payload: { name: `zz check ${tag} 3`, number: asked, date: '2026-12-20', seats, games: [], token: newToken() }, key });
    expect('a number an edition already has is refused', taken.answer?.ok === false && taken.answer.errors?.[0]?.code === 'id_taken', codesOf(taken));

    const results = [{ person: a, score: 40, place: 1, points: 1.5 }, { person: b, score: null, place: 1, points: 1.5 }];
    const playToken = newToken();
    const sheet = JSON.stringify({ lines: [{ label: 'Ronda 1', values: { [a]: 40 } }] });
    const play = await ask(url, { action: 'savePlay', payload: { gameId: firstGame, date: '2026-12-20', eventId, results, note: '12/3', sheet, token: playToken }, key });
    expect('a play is added: a score, a score not noted, half points and its detail', play.answer?.ok === true && isDeepStrictEqual(play.answer.data.play.results, results) && play.answer.data.play.sheet === sheet, `${codesOf(play)}, ${play.took} ms`);
    const playId = play.answer?.data?.play?.id;
    const twice = await ask(url, { action: 'savePlay', payload: { gameId: firstGame, date: '2026-12-20', eventId, results, note: '12/3', sheet, token: playToken }, key });
    expect('the same play sent again is the same play', twice.answer?.ok === true && twice.answer.data?.play?.id === playId, codesOf(twice));

    // The sheet itself, read without the backend: the cells hold text, and one row per save.
    const tabs = (await openSheet()).tabs;
    const rowOf = (title, id) => { const header = tabs[title][0]; const row = tabs[title].find(cells => cells[0] === id) ?? []; return Object.fromEntries(header.map((column, index) => [column, row[index] ?? ''])); };
    const raw = rowOf('Plays', playId);
    expect('in the sheet the day and the note stay text («2026-12-20», «12/3»)', raw.date === '2026-12-20' && raw.note === '12/3' && rowOf('Events', eventId).date === '2026-12-20', JSON.stringify([raw.date, raw.note]));
    expect('the results are one cell, and the checks keep their type', raw.results === `${a}:40:1:1.5 | ${b}::1:1.5` && raw.active === true && raw.gameId === firstGame, JSON.stringify([raw.results, raw.active, raw.gameId]));
    expect('the play was added once', tabs.Plays.filter(cells => cells[tabs.Plays[0].indexOf('token')] === playToken).length === 1);

    const fresh = (await read()).data;
    expect('a fresh read gives what was saved', fresh.plays.some(one => one.id === playId && isDeepStrictEqual(one, twice.answer?.data?.play)) && fresh.events.some(one => one.id === eventId) && fresh.people.some(one => one.id === b && one.color === 'blue'));
    expect('a read never answers a token', !JSON.stringify(fresh).includes(CHECK_TOKEN));

    const corrected = await ask(url, { action: 'savePlay', payload: { id: playId, gameId: firstGame, date: '2026-12-21', eventId, results: [{ person: b, score: 41, place: 1, points: 2 }, { person: a, score: 40, place: 2, points: 1 }] }, key });
    expect('a play is corrected in its own row, and keeps the note and the detail it says nothing about', corrected.answer?.data?.play?.id === playId && corrected.answer.data.play.date === '2026-12-21' && corrected.answer.data.play.results[0].person === b && corrected.answer.data.play.note === '12/3' && corrected.answer.data.play.sheet === sheet, codesOf(corrected));
    for (const [what, payload, code] of [
      ['a play for a game that does not exist is refused', { gameId: 987654, date: '2026-12-20', eventId, results }, 'game_not_found'],
      ['a play with nobody first is refused', { gameId: firstGame, date: '2026-12-20', eventId, results: results.map(result => ({ ...result, place: 2 })) }, 'invalid_value'],
      ['a play outside an edition with tournament points is refused', { gameId: firstGame, date: '2026-12-20', eventId: '', results }, 'invalid_value'],
      ['a play on a day that is not one is refused', { gameId: firstGame, date: '20/12', eventId, results }, 'invalid_value'],
    ]) {
      const result = await ask(url, { action: 'savePlay', payload: { ...payload, token: newToken() }, key });
      expect(what, result.answer?.ok === false && result.answer.errors?.[0]?.code === code, codesOf(result));
    }
    const voided = await ask(url, { action: 'savePlay', payload: { ...corrected.answer?.data?.play, active: false }, key });
    expect('a play is voided, and keeps its row', voided.answer?.data?.play?.active === false && voided.answer.data.play.id === playId, codesOf(voided));
    expect('a refused save writes nothing', (await read()).data.plays.length === before.plays.length + 1);
  } finally {
    const removed = await removeThrowaway(openSheet);
    const after = (await read()).data;
    // Whatever was there before is still there, as it was. What someone loaded meanwhile is theirs, and it stays.
    const kept = list => before[list].every(row => after[list].some(other => isDeepStrictEqual(other, row)));
    const mine = JSON.stringify(after).includes('zz check');
    expect(`the ${removed} throwaway rows of the tournament are gone, and what was there is as it was`, !mine && kept('people') && kept('events') && kept('plays'));
    if (TABS.some(list => after[list.toLowerCase()]?.length > before[list.toLowerCase()]?.length)) console.log('  ---- the tournament has more rows than before: someone is loading meanwhile. These checks did not touch them.');
  }
}
