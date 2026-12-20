import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { navigate, useRoute } from '@/app/router';
import { pollWait, sameText } from '@/bleff/pace';
import { idleFor, stir, useRoom, type Entry, type RoomView } from '@/bleff/room';
import { Icon } from '@/components/Icon';
import { Sure } from '@/components/Sure';
import { pageTitle } from '@/domain/format';
import { useT } from '@/i18n';
import { useTheme } from '@/app/theme';
import { useAccess } from '@/store/useAccess';
import '@fontsource-variable/caveat/wght.css';
import { usePrefs } from '@/store/usePrefs';
import styles from './Bleff.module.css';

// BLEFF with one phone each (#/bleff): everyone types their definition, whoever coordinates reads them aloud from
// the screen, everyone votes, and the app says whose each one was and counts the points. The cards, the board and
// the pawns are the real ones. The rules, and what each phone is told, are the backend's (apps-script/Bleff.gs).

const TEXT_MAX = 280;

/** What is typed and not yet sent survives a reload of the page. */
function useDraft(key: string, fallback = ''): [string, (value: string) => void] {
  const [value, setValue] = useState(() => { try { return sessionStorage.getItem(key) ?? fallback; } catch { return fallback; } });
  return [value, next => {
    setValue(next);
    try { sessionStorage.setItem(key, next); } catch { /* storage unavailable: the draft lasts while the page is open */ }
  }];
}

/** A game that is over leaves no drafts behind: the next one counts its rounds from one again. */
function forgetDrafts(code: string) {
  try {
    for (const key of Object.keys(sessionStorage)) if (key.startsWith(`bleff:${code}:`)) sessionStorage.removeItem(key);
  } catch { /* storage unavailable: there is nothing kept */ }
}

/**
 * The screen stays on while a round is being played: a phone that locks while its owner reads the definitions aloud,
 * or listens to them, would stop the table. Where the browser cannot do it, nothing happens.
 */
function useAwake(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return undefined;
    let lock: WakeLockSentinel | null = null;
    let stopped = false;
    const hold = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then(held => { if (stopped) void held.release(); else lock = held; }, () => { /* not allowed now: the screen sleeps as usual */ });
    };
    hold();
    // The browser lets go of it when the page is hidden: it is asked for again when the page is looked at.
    document.addEventListener('visibilitychange', hold);
    return () => { stopped = true; document.removeEventListener('visibilitychange', hold); void lock?.release(); };
  }, [on]);
}

/** With the keyboard open, what is under the field being typed in may be hidden: the form's button is brought into view. */
function showButton(event: { currentTarget: HTMLElement }) {
  const button = event.currentTarget.closest('form')?.querySelector('button[type="submit"]');
  // Once the keyboard has finished coming up.
  window.setTimeout(() => button?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 350);
}

/** The time, ticking, while something on screen counts down. */
function useNow(ticking: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!ticking) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [ticking]);
  return now;
}

/** A text field under its name. The name is a label of its own, beside the field and not around it. */
function Field({ label, help, children }: { label: string; help?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {help && <small id={`${id}-help`}>{help}</small>}
    </div>
  );
}

function Problem() {
  const t = useT().bleff;
  const problem = useRoom(state => state.problem);
  const silent = useRoom(state => state.silent);
  if (!problem && !silent) return null;
  return <p className={styles.problem} role="alert">{problem ? t.errors[problem.code] ?? t.errors.other : t.silent}</p>;
}

/** No room yet: join one with its code, or make one with the key. */
function Home({ linked }: { linked: string }) {
  const t = useT().bleff;
  const remembered = useRoom(state => state.name);
  const sending = useRoom(state => state.sending);
  const out = useRoom(state => state.out);
  const create = useRoom(state => state.create);
  const join = useRoom(state => state.join);
  const deviceKey = useAccess(state => state.key);
  const [name, setName] = useState(remembered);
  const [code, setCode] = useState(linked);
  const [making, setMaking] = useState(false);
  const [key, setKey] = useState('');
  const named = name.trim() !== '';
  const closed = useRoom(state => state.problem?.code === 'bleff_started');

  const enter = (event: FormEvent) => {
    event.preventDefault();
    const typed = code.trim().toUpperCase();
    // The address says the room before this phone is in it, so the two never disagree.
    navigate(`/bleff/${typed}`, {}, { replace: true });
    void join(typed, name.trim(), deviceKey || key.trim());
  };
  const make = (event: FormEvent) => {
    event.preventDefault();
    if (!deviceKey && !making) { setMaking(true); return; }
    navigate('/bleff', {}, { replace: true });
    void create(name.trim(), deviceKey || key.trim());
  };

  return (
    <>
      <header className={styles.hero}>
        <h1>{t.title}</h1>
        <p>{t.tagline}</p>
      </header>
      {out && <p className={styles.problem} role="alert">{t.outOfRoom}</p>}
      <Problem />
      <section className={styles.card}>
        <Field label={t.yourName}>{id => <input id={id} type="text" value={name} maxLength={24} autoComplete="given-name" autoCapitalize="words" spellCheck={false} enterKeyHint="next" onChange={event => setName(event.target.value)} />}</Field>
        <form className={styles.stack} onSubmit={enter}>
          <Field label={t.roomCode}>{id => <input id={id} className={styles.codeInput} type="text" value={code} maxLength={4} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="go" placeholder="ABCD" onChange={event => setCode(event.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())} />}</Field>
          {/* The room is closed and this phone is not in it. Whoever made the room comes back with the key. */}
          {closed && !deviceKey && <Field label={t.key} help={t.makerBack}>{id => <input id={id} type="password" value={key} autoComplete="current-password" autoCapitalize="none" spellCheck={false} aria-describedby={`${id}-help`} onChange={event => setKey(event.target.value)} />}</Field>}
          <button type="submit" className={styles.primary} disabled={!named || code.length !== 4 || sending !== ''}>{sending === 'join' ? t.joining : t.join}</button>
        </form>
        <p className={styles.or}><span>{t.or}</span></p>
        <form className={styles.stack} onSubmit={make}>
          {making && !deviceKey && !closed && (
            <Field label={t.key}>{id => <input id={id} type="password" value={key} autoComplete="current-password" autoCapitalize="none" spellCheck={false} onChange={event => setKey(event.target.value)} />}</Field>
          )}
          <button type="submit" className={styles.secondary} disabled={!named || sending !== '' || (making && !deviceKey && key.trim() === '')}>{sending === 'create' ? t.creating : t.create}</button>
          {!deviceKey && <p className={styles.small}>{t.createHelp}</p>}
        </form>
      </section>
      <section className={styles.how}>
        <h2>{t.how}</h2>
        <ol>{t.howSteps.map(step => <li key={step}>{step}</li>)}</ol>
      </section>
    </>
  );
}

/** The definitions, numbered: to read aloud, to vote, to check. */
function Numbered({ entries, render }: { entries: Entry[]; render: (entry: Entry, index: number) => ReactNode }) {
  return <ol className={styles.entries}>{entries.map((entry, index) => <li key={entry.id}>{render(entry, index)}</li>)}</ol>;
}

function Waiting({ children }: { children: ReactNode }) {
  return <p className={styles.waiting}><span className={styles.pulse} aria-hidden="true" />{children}</p>;
}

function Room({ view }: { view: RoomView }) {
  const t = useT().bleff;
  const act = useRoom(state => state.act);
  const leave = useRoom(state => state.leave);
  const sending = useRoom(state => state.sending);
  const skew = useRoom(state => state.skew);
  const isCoord = view.me === view.coord;
  const isHost = view.me === view.host;
  const nameOf = (id: string) => view.players.find(player => player.id === id)?.name ?? '—';
  const coordName = nameOf(view.coord);
  const writers = view.players.filter(player => player.id !== view.coord);
  // Whom whoever made the room is letting back in right now, by the backend's clock.
  const readmitted = view.readmit && view.readmit.until > Date.now() + skew ? view.readmit.player : '';
  const move = (index: number, by: number) => {
    const order = view.players.map(player => player.id);
    [order[index], order[index + by]] = [order[index + by], order[index]];
    void act('order', { order });
  };
  const draftKey = `bleff:${view.code}:${view.round}`;
  const busy = sending !== '';

  const [copied, setCopied] = useState(false);
  const share = async () => {
    const link = `${window.location.origin}${window.location.pathname}#/bleff/${view.code}`;
    try {
      if (navigator.share) await navigator.share({ title: 'BLEFF', url: link });
      else { await navigator.clipboard.writeText(link); setCopied(true); window.setTimeout(() => setCopied(false), 2500); }
    } catch { /* the share sheet was closed, or copying is not allowed: the code is on screen */ }
  };

  // The coordinator's card: the word, its real definition and, with few players, an invented one.
  const [word, setWord] = useDraft(`${draftKey}:word`);
  const [truth, setTruth] = useDraft(`${draftKey}:truth`);
  const [bluff, setBluff] = useDraft(`${draftKey}:bluff`);
  const [mine, setMine] = useDraft(`${draftKey}:mine`, view.mine);
  const [correct, setCorrect] = useState<string[]>([]);
  // The vote shows as chosen at the touch, before the backend answers.
  const [picked, setPicked] = useState('');
  const inLobby = view.phase === 'lobby';
  useAwake(!inLobby);
  useEffect(() => { if (inLobby) forgetDrafts(view.code); }, [inLobby, view.code]);
  const now = useNow(view.phase === 'writing') + skew;
  const left = Math.max(0, Math.ceil((view.deadline - now) / 1000));
  const timeUp = view.phase === 'writing' && left === 0;
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  let body: ReactNode = null;

  if (view.phase === 'lobby') {
    body = (
      <>
        <section className={styles.card} data-center="true">
          <p className={styles.label}>{t.room}</p>
          <p className={styles.code}>{view.code}</p>
          <p className={styles.small}>{t.lobbyHelp}</p>
          <button type="button" className={styles.secondary} onClick={() => void share()}>{copied ? t.copied : t.share}</button>
        </section>
        {isHost ? (
          <>
            <button type="button" className={styles.primary} disabled={view.players.length < 3 || busy} onClick={() => void act('start')}>{t.start}</button>
            {view.players.length < 3 && <p className={styles.small} data-center="true">{t.needThree}</p>}
            <p className={styles.small}>{t.orderHelp}</p>
          </>
        ) : <Waiting>{t.waitingStart(nameOf(view.host))}</Waiting>}
      </>
    );
  } else if (view.phase === 'word') {
    body = isCoord ? (
      <form className={styles.stack} onSubmit={event => { event.preventDefault(); void act('word', { word, bluff }); }}>
        <h2 className={styles.turn}>{t.youCoordinate}</h2>
        <p className={styles.small}>{t.wordHelp}</p>
        {/* The coordinator's slip: what the card says, copied by hand. */}
        <div className={styles.slip}>
          <p className={styles.slipHead} aria-hidden="true">{t.title}</p>
          <div className={styles.slipTable}>
            <div className={styles.slipRow}>
              <label htmlFor="slip-word">{t.word}</label>
              <input id="slip-word" className={styles.hand} type="text" value={word} maxLength={60} autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={event => setWord(event.target.value)} />
            </div>
            {view.variant && (
              <div className={styles.slipRow} data-tall="true">
                <label htmlFor="slip-bluff">{t.bluff}</label>
                <textarea id="slip-bluff" className={styles.hand} value={bluff} maxLength={TEXT_MAX} rows={3} autoCapitalize="sentences" aria-describedby="slip-bluff-help" onFocus={showButton} onChange={event => setBluff(event.target.value)} />
              </div>
            )}
          </div>
        </div>
        {view.variant && <p id="slip-bluff-help" className={styles.small}>{t.bluffHelp}</p>}
        <button type="submit" className={styles.primary} disabled={busy || word.trim() === '' || (view.variant && bluff.trim() === '')}>{t.sayWord}</button>
      </form>
    ) : <Waiting>{t.choosing(coordName)}</Waiting>;
  } else if (view.phase === 'writing') {
    const missing = writers.length - view.wrote.length;
    body = (
      <>
        <section className={styles.card} data-center="true">
          <p className={styles.word}>{view.word}</p>
          <p className={styles.clock} data-up={timeUp} role="timer"><Icon name="hourglass" size={22} />{timeUp ? t.timeUp : clock}</p>
        </section>
        {isCoord ? (
          <>
            <form className={styles.stack} onSubmit={event => { event.preventDefault(); void act('truth', { truth }); }}>
              <div className={styles.slip}>
                <p className={styles.slipHead} aria-hidden="true">{t.title}</p>
                <div className={styles.slipTable}>
                  <div className={styles.slipRow}>
                    <span className={styles.slipKey}>{t.word}</span>
                    <span className={styles.hand}>{view.word}</span>
                  </div>
                  <div className={styles.slipRow} data-tall="true">
                    <label htmlFor="slip-truth">{t.truth}</label>
                    <textarea id="slip-truth" className={styles.hand} value={truth} maxLength={TEXT_MAX} rows={3} autoCapitalize="sentences" placeholder={t.truthHelp} onFocus={showButton} onChange={event => setTruth(event.target.value)} />
                  </div>
                </div>
              </div>
              <button type="submit" className={view.truth ? styles.secondary : styles.primary} disabled={busy || truth.trim() === '' || sameText(truth, view.truth ?? '')}>{sending === 'truth' ? t.sending : view.truth ? t.changeTruth : t.saveTruth}</button>
              {view.truth && <p className={styles.small} data-done="true"><Icon name="check" size={15} />{t.truthSaved}</p>}
            </form>
          <section className={styles.card}>
            {view.variant && <dl className={styles.own}><dt>{t.yourBluff}</dt><dd>{view.bluff}</dd></dl>}
            <p className={styles.label}>{t.handedCount(view.wrote.length, writers.length)}</p>
            <ul className={styles.people}>
              {writers.map(player => <li key={player.id} data-done={view.wrote.includes(player.id)}>{view.wrote.includes(player.id) && <Icon name="check" size={15} />}{player.name}</li>)}
            </ul>
            <Sure className={styles.primary} disabled={busy || !view.truth} ask={missing > 0 && !timeUp} onSure={() => void act('close')}>{missing > 0 ? t.closeAnyway(missing) : t.closeWriting}</Sure>
            {!view.truth && <p className={styles.small}>{t.truthFirst}</p>}
          </section>
          </>
        ) : (
          <form className={styles.stack} onSubmit={event => { event.preventDefault(); void act('write', { text: mine }); }}>
            {/* The player's slip, as the paper one of the box is filled in: the word, the definition, the name. */}
            <div className={styles.slip}>
              <p className={styles.slipHead} aria-hidden="true">{t.title}</p>
              <div className={styles.slipTable}>
                <div className={styles.slipRow}>
                  <span className={styles.slipKey}>{t.word}</span>
                  <span className={styles.hand}>{view.word}</span>
                </div>
                <div className={styles.slipRow} data-tall="true">
                  <label htmlFor="slip-mine">{t.yourDefinition}</label>
                  <textarea id="slip-mine" className={styles.hand} value={mine} maxLength={TEXT_MAX} rows={4} autoCapitalize="sentences" placeholder={t.writeHelp} onFocus={showButton} onChange={event => setMine(event.target.value)} />
                </div>
                <div className={styles.slipFoot}>
                  <div><span className={styles.slipKey}>{t.points}</span><span className={styles.hand}>{view.players.find(player => player.id === view.me)?.score ?? 0}</span></div>
                  <div><span className={styles.slipKey}>{t.nameLabel}</span><span className={styles.hand}>{nameOf(view.me)}</span></div>
                </div>
              </div>
            </div>
            <p className={styles.tip}>{t.writeTip}</p>
            <button type="submit" className={styles.primary} disabled={busy || mine.trim() === '' || sameText(mine, view.mine)}>{sending === 'write' ? t.sending : view.mine ? t.change : t.handIn}</button>
            {view.mine && <p className={styles.small} data-done="true"><Icon name="check" size={15} />{t.handedIn}</p>}
          </form>
        )}
      </>
    );
  } else if (view.phase === 'review') {
    const entries = view.review ?? [];
    const marked = correct.filter(id => entries.some(entry => entry.id === id));
    body = isCoord ? (
      <section className={styles.card}>
        <p className={styles.word} data-small="true">{view.word}</p>
        <dl className={styles.own}><dt>{t.yourTruth}</dt><dd>{view.truth}</dd></dl>
        <p className={styles.small}>{t.reviewHelp}</p>
        {entries.length === 0 && <p className={styles.small}>{t.nobodyWrote}</p>}
        <Numbered entries={entries} render={entry => (
          <div className={styles.entry} data-chosen={marked.includes(entry.id)}>
            <p>{entry.text}</p>
            <button type="button" className={styles.mark} aria-pressed={marked.includes(entry.id)} onClick={() => setCorrect(marked.includes(entry.id) ? marked.filter(id => id !== entry.id) : [...marked, entry.id])}>
              {marked.includes(entry.id) && <Icon name="check" size={15} />}{t.isCorrect}
            </button>
          </div>
        )} />
        {marked.length > 1 && <p className={styles.problem}>{t.voidWarning}</p>}
        <Sure className={styles.primary} disabled={busy} ask={marked.length > 0} onSure={() => void act('read', { correct: marked })}>{marked.length > 1 ? t.voidRound : t.startReading}</Sure>
      </section>
    ) : (
      <>
        <section className={styles.card} data-center="true"><p className={styles.word}>{view.word}</p></section>
        <Waiting>{t.reviewing(coordName)}</Waiting>
      </>
    );
  } else if (view.phase === 'reading') {
    body = isCoord ? (
      <section className={styles.card}>
        <p className={styles.word} data-small="true">{view.word}</p>
        <p className={styles.small}>{t.readHelp}</p>
        <Numbered entries={view.reading ?? []} render={entry => <div className={styles.entry} data-big="true"><p>{entry.text}</p></div>} />
        <button type="button" className={styles.primary} disabled={busy} onClick={() => void act('openVote')}>{t.openVote}</button>
      </section>
    ) : (
      <>
        <section className={styles.card} data-center="true"><p className={styles.word}>{view.word}</p></section>
        <Waiting>{t.listen(coordName)}</Waiting>
      </>
    );
  } else if (view.phase === 'voting') {
    const entries = view.reading ?? [];
    const expected = view.toVote ?? 0;
    const missing = Math.max(0, expected - view.voted.length);
    const ballots = view.ballots ?? [];
    const turn = view.turn ?? '';
    const myTurn = view.canVote === true;
    // Whoever wrote the true meaning was set aside: their definition is not among the ones read, and they do not vote.
    const setAside = !isCoord && view.mine !== '' && !entries.some(entry => entry.text === view.mine);
    body = (
      <section className={styles.card}>
        <p className={styles.word} data-small="true">{view.word}</p>
        {/* One at a time and aloud, round the table: every phone says whose turn it is and shows each vote as it is cast. */}
        <p className={styles.turnOf} data-mine={myTurn} role="status">{turn === '' ? t.allVoted : myTurn ? t.yourTurn : t.turnOf(nameOf(turn))}</p>
        {myTurn && <p className={styles.small}>{t.voteHelp}</p>}
        {setAside && <p className={styles.small}>{t.asideHelp}</p>}
        <Numbered entries={entries} render={entry => {
          const voters = ballots.filter(ballot => ballot.entry === entry.id).map(ballot => nameOf(ballot.by));
          const inside = (
            <>
              <p>{entry.text}</p>
              {entry.text === view.mine && <span className={styles.tag}>{t.yours}</span>}
              {voters.length > 0 && <span className={styles.voters}>{t.votedBy(voters.join(', '), voters.length)}</span>}
            </>
          );
          return myTurn
            ? <button type="button" className={styles.entry} data-vote="true" aria-pressed={picked === entry.id} disabled={busy} onClick={() => setPicked(entry.id)}>{inside}</button>
            : <div className={styles.entry} data-big={isCoord}>{inside}</div>;
        }} />
        {/* Touching one chooses it; this button casts the vote, which is then said and done. */}
        {myTurn && <button type="button" className={styles.primary} disabled={busy || picked === ''} onClick={() => void act('vote', { entry: picked })}>{picked ? t.castVote(entries.findIndex(entry => entry.id === picked) + 1) : t.pickOne}</button>}
        {(isCoord || isHost) && turn !== '' && <Sure className={styles.quiet} disabled={busy} onSure={() => void act('skip', { player: turn })}>{t.skip(nameOf(turn))}</Sure>}
        {isCoord && (
          <>
            <p className={styles.label}>{t.votedCount(view.voted.length, expected)}</p>
            <Sure className={styles.primary} disabled={busy} ask={missing > 0} onSure={() => void act('reveal')}>{missing > 0 ? t.revealAnyway(missing) : t.reveal}</Sure>
          </>
        )}
      </section>
    );
  } else if (view.result) {
    const result = view.result;
    const order = (by: string) => (by === 'truth' ? 0 : by === 'bluff' ? 1 : 2);
    const entries = [...result.entries].sort((a, b) => order(a.by) - order(b.by) || b.voters.length - a.voters.length);
    const gained = view.players.filter(player => (result.gained[player.id] ?? 0) > 0).sort((a, b) => result.gained[b.id] - result.gained[a.id]);
    const at = view.players.findIndex(player => player.id === view.coord);
    const nextCoord = view.players[(at + 1) % view.players.length]?.name ?? '';
    body = (
      <>
        <section className={styles.card}>
          <p className={styles.word} data-small="true">{view.word}</p>
          {result.isVoid && <><h2 className={styles.turn}>{t.voidTitle}</h2><p className={styles.small}>{t.voidHelp}</p></>}
          <ul className={styles.revealed}>
            {entries.map(entry => (
              <li key={entry.id} data-truth={entry.by === 'truth'}>
                <p className={styles.author}>{entry.by === 'truth' ? t.theTruth : entry.by === 'bluff' ? t.inventedBy(coordName) : nameOf(entry.by)}</p>
                <p className={styles.text}>{entry.text}</p>
                {entry.aside ? <p className={styles.votes}>{t.setAside}</p> : !result.isVoid && (
                  <p className={styles.votes}>{entry.voters.length === 0 ? t.noVotes : t.votedBy(entry.voters.map(nameOf).join(', '), entry.voters.length)}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.card}>
          <p className={styles.label}>{t.thisRound}</p>
          <ul className={styles.people}>
            {gained.length === 0 ? <li>—</li> : gained.map(player => <li key={player.id} data-done="true">{player.name} <b>+{result.gained[player.id]}</b></li>)}
          </ul>
          <p className={styles.small}>{t.movePawns}</p>
        </section>
        {isCoord || isHost
          ? <button type="button" className={styles.primary} disabled={busy} onClick={() => void act('next')}>{t.next(nextCoord)}</button>
          : <Waiting>{t.waitingNext(coordName)}</Waiting>}
      </>
    );
  }

  const ranked = view.phase === 'reveal' ? [...view.players].sort((a, b) => b.score - a.score) : view.players;

  return (
    <>
      <header className={styles.bar}>
        {/* A dot beats beside the name while something this phone sent is on its way. */}
        <h1>{t.title}{busy && <span className={styles.pulse} role="status" aria-label={t.sending} />}</h1>
        <p>
          <span className={styles.roomCode}>{view.code}</span>
          {view.round > 0 && <span>{t.round(view.round)}</span>}
          {view.phase !== 'lobby' && <span>{isCoord ? t.youCoordinate : t.coordinates(coordName)}</span>}
        </p>
      </header>
      <Problem />
      {body}
      <section className={styles.board}>
        <h2>{view.round > 0 ? t.points : t.players}</h2>
        <ul>
          {ranked.map((player, index) => (
            <li key={player.id} data-me={player.id === view.me}>
              {inLobby && <span className={styles.seat}>{index + 1}</span>}
              <span className={styles.who}>
                {player.name}
                {inLobby && index === 0 && <i data-coord="true">{t.first}</i>}
                {player.id === view.me && <i>{t.you}</i>}
                {view.phase !== 'lobby' && player.id === view.coord && <i data-coord="true">{t.coordinating}</i>}
              </span>
              {/* Before starting, whoever made the room puts the table in order. */}
              {isHost && inLobby && (
                <span className={styles.order}>
                  <button type="button" disabled={busy || index === 0} onClick={() => move(index, -1)} aria-label={t.moveUp(player.name)}><Icon name="back" size={18} /></button>
                  <button type="button" disabled={busy || index === ranked.length - 1} onClick={() => move(index, 1)} aria-label={t.moveDown(player.name)}><Icon name="next" size={18} /></button>
                </span>
              )}
              {/* During a game: someone who lost their place (another browser, another phone) is let back in. */}
              {isHost && !inLobby && player.id !== view.me && (
                <button type="button" className={styles.remove} aria-pressed={readmitted === player.id} disabled={busy} onClick={() => void act('readmit', { player: player.id, open: readmitted !== player.id })} aria-label={t.readmit(player.name)} title={t.readmit(player.name)}><Icon name="enter" size={18} /></button>
              )}
              {isHost && player.id !== view.me && (
                <Sure className={styles.remove} disabled={busy} onSure={() => void act('drop', { player: player.id })}><span className="visually-hidden">{t.remove(player.name)}</span><Icon name="close" size={16} /></Sure>
              )}
              {/* The points go last: with or without buttons before them, every row's points sit on the same edge. */}
              {view.round > 0 && <b>{player.score}</b>}
              {/* The maker's own row has no cross: its place is kept, so the arrows of every row line up. */}
              {isHost && inLobby && player.id === view.me && <span className={styles.gap} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      </section>
      {readmitted && <p className={styles.notice} role="status">{t.readmitOpen(nameOf(readmitted))}</p>}
      <div className={styles.exits}>
        {isHost && view.phase !== 'lobby' && <Sure className={styles.quiet} disabled={busy} onSure={() => void act('finish')}>{t.finish}</Sure>}
        <Sure className={styles.quiet} disabled={busy} onSure={() => void leave()}>{t.leave}</Sure>
      </div>
    </>
  );
}

export default function Bleff() {
  const t = useT();
  const route = useRoute();
  const { lang, setLang } = usePrefs();
  const session = useRoom(state => state.session);
  const view = useRoom(state => state.view);
  const poll = useRoom(state => state.poll);
  const abandon = useRoom(state => state.abandon);
  const linked = /^\/bleff\/([A-Za-z]{4})$/.exec(route.path)?.[1].toUpperCase() ?? '';
  const code = session?.code ?? '';

  useEffect(() => { document.title = pageTitle('BLEFF'); }, []);
  useTheme('bleff', '#e7e0ce');
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  // A link to another room than the one this phone was in: the link wins. Otherwise the address names the room,
  // so a reload, or the link copied from the address bar, comes back to it.
  useEffect(() => {
    if (!code) return;
    if (linked && linked !== code) abandon();
    else if (!linked) navigate(`/bleff/${code}`, {}, { replace: true });
  }, [code, linked, abandon]);

  // The room is asked for again and again while the page is looked at, and at once when it is looked at again.
  useEffect(() => {
    if (!code) return undefined;
    let stopped = false;
    let asking = false;
    let timer = 0;
    const tick = async () => {
      if (stopped || asking) return;
      window.clearTimeout(timer);
      asking = true;
      if (document.visibilityState === 'visible') await poll();
      asking = false;
      if (stopped) return;
      // Slower when nothing has moved for a while, and not at all after an hour, until the screen is touched.
      const wait = pollWait(idleFor());
      resting = wait === null;
      if (wait !== null) timer = window.setTimeout(() => void tick(), wait);
    };
    let resting = false;
    const seen = () => { if (document.visibilityState === 'visible') { stir(); void tick(); } };
    const touched = () => {
      const slow = pollWait(idleFor()) !== pollWait(0);
      stir();
      if (resting || slow) void tick();
    };
    void tick();
    document.addEventListener('visibilitychange', seen);
    window.addEventListener('pointerdown', touched);
    window.addEventListener('keydown', touched);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', seen);
      window.removeEventListener('pointerdown', touched);
      window.removeEventListener('keydown', touched);
    };
  }, [code, poll]);

  return (
    <div className={styles.page} data-framed="true">
      <nav className={styles.nav}>
        <a href="#/" className={styles.back}><Icon name="back" size={18} />{t.bleff.home}</a>
        <div className={styles.switch} role="group" aria-label={t.language}>
          <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">EN</button>
          <button type="button" aria-pressed={lang === 'es'} onClick={() => setLang('es')} lang="es">ES</button>
        </div>
      </nav>
      <main className={styles.main}>
        {!session ? <Home linked={linked} />
          : view ? <Room key={`${view.code}:${view.round}`} view={view} />
          : <><Problem /><p className={styles.waiting}><span className={styles.pulse} aria-hidden="true" />{t.bleff.joining}</p></>}
      </main>
    </div>
  );
}
