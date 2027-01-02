import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eventExtras, eventFacts, inOrder, personCards, progress, scopes, story, totals, yearAwards } from '../src/domain/stats.ts';

// What is said of an edition and of all the tournaments together, worked out from the plays. Torneo I as it was
// played on 20/12/2026, and a second edition made up to have something to compare with.

const person = (id, name) => ({ id, name, color: 'red', color2: '', active: true });
const PEOPLE = [person('P1', 'Ant'), person('P2', 'Aylo'), person('P3', 'Yani'), person('P4', 'Aldi')];
const seats = ids => ids.map(id => ({ person: id, color: 'red' }));
const GAMES = [{ gameId: 10, discipline: 'strategy' }, { gameId: 20, discipline: 'dexterity' }, { gameId: 30, discipline: 'tactics' }, { gameId: 40, discipline: 'wit' }];
const T1 = { id: 'T1', name: 'Torneo I', date: '2026-12-20', seats: seats(['P1', 'P2', 'P3', 'P4']), games: GAMES, closed: true, active: true };
const T2 = { id: 'T2', name: 'Torneo II', date: '2027-01-02', seats: seats(['P1', 'P2', 'P3']), games: [GAMES[1], GAMES[0]], closed: false, active: true };
let number = 0;
const play = (eventId, gameId, date, rows, extra = {}) => ({ id: `M${number += 1}`, gameId, date, eventId, results: rows.map(([who, score, place, points]) => ({ person: who, score, place, points })), note: '', source: 'manual', sheet: '', active: true, addedAt: `${date}T20:${String(number).padStart(2, '0')}:00.000Z`, ...extra });
const FIRST = [
  play('T1', 10, '2026-12-20', [['P1', 80, 1, 4], ['P2', 75, 2, 3], ['P3', 70, 3, 2], ['P4', 60, 4, 1]]),
  play('T1', 20, '2026-12-20', [['P1', 240, 1, 4], ['P4', 180, 2, 3], ['P3', 160, 3, 2], ['P2', 90, 4, 1]]),
  play('T1', 30, '2026-12-20', [['P1', 40, 1, 3.5], ['P3', 40, 1, 3.5], ['P2', 37, 3, 2], ['P4', 32, 4, 1]]),
  play('T1', 40, '2026-12-20', [['P2', null, 1, 4], ['P1', null, 2, 3], ['P3', null, 3, 2], ['P4', null, 4, 1]]),
];
const SECOND = [
  play('T2', 20, '2027-01-02', [['P3', 300, 1, 3], ['P2', 150, 2, 2], ['P1', 100, 3, 1]]),
  play('T2', 10, '2027-01-02', [['P2', 70, 1, 3], ['P3', 66, 2, 2], ['P1', 50, 3, 1]]),
];
const LOOSE = play('', 20, '2027-01-05', [['P4', 999, 1, null], ['P1', 1, 2, null]]);
const one = { ready: true, people: PEOPLE, events: [T1], plays: FIRST };
const both = { ready: true, people: PEOPLE, events: [T1, T2], plays: [...FIRST, ...SECOND, LOOSE] };

test('the plays of an edition go in the order of its games, and the table is followed play by play', () => {
  const shuffled = [FIRST[2], FIRST[0], FIRST[3], FIRST[1]];
  assert.deepEqual(inOrder(T1, shuffled).map(item => item.gameId), [10, 20, 30, 40]);
  const went = progress(T1, shuffled);
  assert.deepEqual(went.people, ['P1', 'P2', 'P3', 'P4']);
  assert.deepEqual(went.lines.P1, [4, 8, 11.5, 14.5]);
  assert.deepEqual(went.lines.P2, [3, 4, 6, 10]);
  assert.deepEqual(went.lines.P3, [2, 4, 7.5, 9.5]);
  assert.deepEqual(went.lines.P4, [1, 4, 5, 6]);
  // An edition nobody played yet has nothing to follow.
  assert.deepEqual(progress(T2, FIRST).plays, []);
});

test('Torneo I in facts: who won what, the tie in 5 TORRES, TORITO by the most, and Ant ahead from start to end', () => {
  const facts = eventFacts(T1, one);
  assert.deepEqual(facts.winners.map(item => item.people), [['P1'], ['P1'], ['P1', 'P3'], ['P2']]);
  assert.deepEqual(facts.mostWins, { people: ['P1'], wins: 3, of: 4 });
  assert.equal(facts.closest.play.gameId, 30);
  assert.deepEqual([facts.closest.tied, facts.closest.first, facts.closest.second], [true, 40, 40]);
  assert.deepEqual([facts.widest.play.gameId, facts.widest.first, facts.widest.second], [20, 240, 180]);
  assert.equal(facts.comeback, null, 'nobody ended higher than after the first game');
  assert.deepEqual(facts.lead, { wire: 'P1' });
  assert.deepEqual(facts.averagePlace.map(item => [item.person, item.place]), [['P1', 1.25], ['P2', 2.5], ['P3', 2.5], ['P4', 3.5]]);
  assert.deepEqual(facts.records, [], 'the first time a game is noted is not a record');
  assert.equal(facts.versus, null, 'there is no edition before the first');
});

test('the second edition: a record, a comeback, the lead changing hands, and where each one was the time before', () => {
  const facts = eventFacts(T2, both);
  // Yani made 300 in TORITO, over Ant's 240 of Torneo I. Aylo's 70 in Wingspan is under Ant's 80. A loose play after it does not count.
  assert.deepEqual(facts.records.map(item => [item.play.gameId, item.person, item.score, item.before]), [[20, 'P3', 300, 240]]);
  // After TORITO: Yani, Aylo, Ant. At the end: Yani and Aylo with 5, Ant with 2.
  assert.deepEqual(facts.comeback, { person: 'P2', from: 2, to: 1 });
  assert.equal(facts.lead, null, 'two share the first place at the end: nobody led alone all the way');
  assert.equal(facts.mostWins, null, 'a game each is not the most');
  assert.equal(facts.versus.previous.id, 'T1');
  // In the order of the table now: the two who share the first place as they sat down, then Ant.
  assert.deepEqual(facts.versus.moves, [{ person: 'P2', from: 2, to: 1 }, { person: 'P3', from: 3, to: 1 }, { person: 'P1', from: 1, to: 3 }]);
});

test('a fact that needs what was not noted says nothing', () => {
  const places = { ...one, plays: [FIRST[3]] };
  const facts = eventFacts(T1, places);
  assert.deepEqual(facts.winners.map(item => item.people), [['P2']]);
  assert.equal(facts.mostWins, null);
  assert.equal(facts.closest, null, 'places only: there is no gap to speak of');
  assert.equal(facts.widest, null);
  assert.equal(facts.comeback, null, 'one play is not a comeback');
  assert.equal(facts.lead, null);
  assert.deepEqual(eventFacts(T2, one).winners, [], 'an edition nobody played');
  assert.deepEqual(eventFacts(T2, one).averagePlace, []);
});

test('all the tournaments together: points, games won, podiums, runs, disciplines, records and who ended above whom', () => {
  const all = totals(both);
  assert.deepEqual(all.editions.map(event => event.id), ['T1', 'T2']);
  const ant = all.people.find(item => item.person === 'P1');
  assert.deepEqual([ant.editions, ant.editionsWon, ant.points, ant.plays, ant.wins], [2, 1, 16.5, 6, 3], 'Torneo II is still open: nobody has won it');
  assert.deepEqual(ant.podiums, [3, 1, 2]);
  assert.equal(ant.streak, 3, 'Wingspan, TORITO and 5 TORRES one after another');
  assert.equal(ant.averagePlace, 1.83);
  assert.deepEqual(all.people.map(item => [item.person, item.points]), [['P1', 16.5], ['P2', 15], ['P3', 14.5], ['P4', 6]]);
  assert.deepEqual(all.lines.P3, [9.5, 14.5]);
  // The loose play is not of a tournament: Aldi's 999 is no record, and it adds nothing to anybody.
  assert.deepEqual(all.records.map(item => [item.gameId, item.people, item.score]), [[10, ['P1'], 80], [20, ['P3'], 300], [30, ['P1', 'P3'], 40]], 'a score two people made is of both');
  assert.deepEqual(all.mostPlayed.slice(0, 2), [{ gameId: 10, plays: 2 }, { gameId: 20, plays: 2 }]);
  assert.deepEqual(all.disciplines.map(item => [item.key, item.people, item.points]), [['strategy', ['P2'], 6], ['tactics', ['P1', 'P3'], 3.5], ['dexterity', ['P1', 'P3'], 5], ['wit', ['P2'], 4]].sort((a, b) => all.disciplines.findIndex(item => item.key === a[0]) - all.disciplines.findIndex(item => item.key === b[0])));
  const pair = all.rivalries.find(item => item.a === 'P1' && item.b === 'P3');
  assert.deepEqual([pair.met, pair.aAbove, pair.bAbove], [6, 3, 2], 'they tied once');
});

test('someone left out of the totals is not shown anywhere, and the others keep the points and places they had', () => {
  const without = totals(both, ['P1']);
  assert.deepEqual(without.people.map(item => [item.person, item.points]), [['P2', 15], ['P3', 14.5], ['P4', 6]]);
  assert.equal(without.people.find(item => item.person === 'P2').averagePlace, totals(both).people.find(item => item.person === 'P2').averagePlace);
  assert.equal(without.people.every(item => item.editionsWon === 0), true, 'the edition Ant won has no other winner');
  assert.equal(without.rivalries.some(item => item.a === 'P1' || item.b === 'P1'), false);
  assert.deepEqual(without.records.map(item => [item.gameId, item.people, item.score]), [[10, ['P2'], 75], [20, ['P3'], 300], [30, ['P3'], 40]], 'the best among the ones shown');
  assert.equal(Object.keys(without.lines).includes('P1'), false);
  assert.deepEqual(totals({ ready: true, people: PEOPLE, events: [T1], plays: [] }).people, [], 'no plays: nothing to add up');
});

test('more of Torneo I: each one\'s best and worst game, the most regular, the surprise, the margin and the points taken', () => {
  const more = eventExtras(T1, one);
  assert.deepEqual(more.bestWorst.map(item => [item.person, item.best.gameId, item.worst?.gameId ?? null]), [['P1', 10, 40], ['P2', 40, 20], ['P3', 30, 40], ['P4', 20, 40]]);
  assert.deepEqual(more.disciplines, [], 'one game a discipline: who won the game already says it');
  assert.deepEqual(more.steadiest, { people: ['P1'], spread: 1 });
  assert.deepEqual([more.surprise.person, more.surprise.play.gameId, more.surprise.was], ['P2', 40, 3], 'Aylo won BLEFF coming third');
  assert.deepEqual(more.margin, { people: ['P1'], by: 4.5 });
  assert.deepEqual(more.alwaysPodium, ['P1', 'P3']);
  assert.deepEqual(more.taken.map(item => [item.person, item.share]), [['P1', 0.91], ['P2', 0.63], ['P3', 0.59], ['P4', 0.38]]);
  // The second edition: two share the first place, and with two games nobody is «the most regular».
  const second = eventExtras(T2, both);
  assert.deepEqual(second.margin, { people: ['P2', 'P3'], by: 0 });
  assert.equal(second.steadiest, null);
  assert.deepEqual(second.alwaysPodium, []);
  // An edition nobody played, and one with a single play.
  const none = eventExtras(T2, one);
  assert.deepEqual([none.bestWorst, none.margin, none.surprise, none.taken], [[], null, null, []]);
  assert.deepEqual(eventExtras(T1, { ...one, plays: [FIRST[3]] }).bestWorst, []);
  // Two games of the same discipline in an edition: who took the most points in it.
  const twice = { ...T1, games: [{ gameId: 10, discipline: 'strategy' }, { gameId: 20, discipline: 'strategy' }, GAMES[2], GAMES[3]] };
  assert.deepEqual(eventExtras(twice, { ...one, events: [twice] }).disciplines, [{ key: 'strategy', people: ['P1'], points: 8 }]);
});

test('each person up close, the games to remember, and the awards of each year', () => {
  const ant = personCards(both).find(item => item.person === 'P1');
  assert.deepEqual([ant.plays, ant.winRate, ant.pointsPerEdition], [6, 0.5, 8.25]);
  assert.deepEqual(ant.discipline, { key: 'tactics', average: 3.5, plays: 1 });
  assert.deepEqual(ant.game, { gameId: 30, averagePlace: 1, plays: 1 });
  assert.deepEqual(ant.beats, { person: 'P4', above: 4, below: 0 });
  assert.equal(ant.nemesis, null);
  assert.deepEqual([ant.podiumRun, ant.neverLast], [6, false], 'third of three is last');
  const aldi = personCards(both).find(item => item.person === 'P4');
  assert.deepEqual(aldi.nemesis, { person: 'P1', above: 0, below: 4 });
  assert.equal(personCards(both, ['P1']).some(item => item.person === 'P1' || item.beats?.person === 'P1' || item.nemesis?.person === 'P1'), false, 'someone hidden is nobody\'s rival');

  const told = story(both);
  assert.deepEqual([told.closest.play.gameId, told.closest.tied, told.closest.first], [30, true, 40]);
  assert.deepEqual([told.widest.play.eventId, told.widest.play.gameId, told.widest.first, told.widest.second], ['T2', 20, 300, 150]);
  assert.deepEqual([told.bestEdition.person, told.bestEdition.event.id, told.bestEdition.points], ['P1', 'T1', 14.5]);
  assert.deepEqual([told.tightestEdition.event.id, told.tightestEdition.by], ['T1', 4.5], 'an open edition is not won by anything yet');
  assert.deepEqual(story({ ready: true, people: PEOPLE, events: [T1], plays: [] }), { closest: null, widest: null, bestEdition: null, tightestEdition: null });

  assert.deepEqual(scopes(both), { years: ['2027', '2026'], disciplines: ['dexterity', 'strategy', 'tactics', 'wit'] });
  const [now, then] = yearAwards(both);
  assert.deepEqual([then.year, then.editions, then.champion, then.mostWins, then.steadiest, then.mostPresent], ['2026', 1, { people: ['P1'], points: 14.5 }, { people: ['P1'], wins: 3 }, { people: ['P1'], place: 1.25 }, null]);
  assert.deepEqual([now.year, now.champion, now.mostWins, now.steadiest], ['2027', { people: ['P2', 'P3'], points: 5 }, { people: ['P2', 'P3'], wins: 1 }, null]);
});

test('the totals can look at one year, or at one discipline', () => {
  assert.deepEqual(totals(both, [], { year: '2027' }).people.map(item => [item.person, item.points]), [['P2', 5], ['P3', 5], ['P1', 2]]);
  assert.deepEqual(totals(both, [], { year: '2027' }).editions.map(event => event.id), ['T2']);
  const dexterity = totals(both, [], { discipline: 'dexterity' });
  assert.deepEqual(dexterity.people.map(item => [item.person, item.points]), [['P1', 5], ['P3', 5], ['P2', 3], ['P4', 3]]);
  assert.equal(dexterity.people.every(item => item.editionsWon === 0), true, 'an edition is not won by one discipline');
  assert.deepEqual(dexterity.mostPlayed, [{ gameId: 20, plays: 2 }]);
  assert.deepEqual(totals(both, [], { year: '1999' }).people, []);
});
