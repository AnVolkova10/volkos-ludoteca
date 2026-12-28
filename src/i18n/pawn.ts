import { PAWN_RULES, type PawnEvent, type PawnState } from '@/domain/pawn';
import type { Lang } from '@/types';

// The pawn's solo game, in English and rioplatense Spanish. It has its own small dictionary: the page is a sample,
// apart from the collection.
export interface PawnDictionary {
  home: string;
  title: string;
  credit: string;
  sample: string;
  aboutTitle: string;
  about: string[];
  play: string;
  noSheets: string;
  expired: string;
  hearts: string;
  coins: string;
  key: string;
  sword: string;
  caged: string;
  free: string;
  repeats: string;
  turn: (n: number) => string;
  roll: string;
  rolling: string;
  straight: (n: number) => string;
  diagonal: (n: number) => string;
  knight: (left: number) => string;
  turnAtEdge: (n: number) => string;
  pick: string;
  leave: string;
  keepPlaying: string;
  again: string;
  restart: string;
  tapSquare: string;
  help: string;
  close: string;
  battle: string;
  rollMine: string;
  you: string;
  rival: string;
  battleWon: string;
  battleLost: string;
  chest: string;
  rollChest: string;
  chestGave: (n: number) => string;
  go: string;
  sure: string;
  won: string;
  lostHearts: string;
  lostStuck: string;
  totals: string;
  time: string;
  best: string;
  newBest: string;
  noCheat: string;
  howTitle: string;
  how: string[];
  direction: (dr: number, dc: number) => string;
  square: (row: number, col: number, what: string) => string;
  thing: Record<string, string>;
  event: (event: PawnEvent) => string;
  status: (state: PawnState) => string;
}

const ARROWS_ES: Record<string, string> = {
  '-1,0': 'arriba', '1,0': 'abajo', '0,-1': 'izquierda', '0,1': 'derecha',
  '-1,-1': 'arriba a la izquierda', '-1,1': 'arriba a la derecha', '1,-1': 'abajo a la izquierda', '1,1': 'abajo a la derecha',
};
const ARROWS_EN: Record<string, string> = {
  '-1,0': 'up', '1,0': 'down', '0,-1': 'left', '0,1': 'right',
  '-1,-1': 'up and left', '-1,1': 'up and right', '1,-1': 'down and left', '1,1': 'down and right',
};

const es: PawnDictionary = {
  home: 'Volkoteca',
  title: 'La Campaña del Peón',
  credit: 'La Campaña del Peón es un juego de Adrián Cassi y Georgina Beacon, de Yovosgalo.',
  sample: 'versión web de prueba',
  aboutTitle: 'Qué es esto',
  about: [
    'Una versión web de prueba de la Campaña 1, hecha para mostrársela a Adrián Cassi, de Yovosgalo.',
    'Es una muestra, no un producto: no se vende, no está enlazada desde ningún lado y esta dirección es temporal. Los dibujos y el diseño son una propuesta; lo definitivo se haría con su dirección.',
    'El juego es de papel, lápiz y dado, y eso no cambia. La idea es sumar una línea web: las mismas hojas, de este juego y de los demás, para jugarlas también desde el celular.',
  ],
  play: 'Jugar',
  noSheets: 'No hay ninguna hoja cargada en este dispositivo.',
  expired: 'Esta muestra estuvo disponible por un tiempo y ya no lo está.',
  hearts: 'Vidas',
  coins: 'Monedas',
  key: 'Llave',
  sword: 'Espada',
  caged: 'Pieza enjaulada',
  free: 'Pieza libre',
  repeats: 'Volver a pisar',
  turn: n => `Turno ${n}`,
  roll: 'Tirar el dado',
  rolling: 'Tirando…',
  straight: n => `${n} en línea recta`,
  diagonal: n => `${n} en diagonal`,
  knight: left => (left < PAWN_RULES.knightJumps ? 'Un salto más' : left === 1 ? 'Un salto de caballo' : 'Dos saltos de caballo'),
  turnAtEdge: n => `Borde: girá. ${n === 1 ? 'Queda 1' : `Quedan ${n}`}`,
  pick: 'Elegí hacia dónde',
  leave: 'Terminar la campaña',
  keepPlaying: 'o seguí jugando',
  again: 'Jugar de nuevo',
  restart: 'Empezar de nuevo',
  tapSquare: 'Tocá una casilla iluminada',
  help: 'Cómo se juega',
  close: 'Cerrar',
  battle: 'Batalla',
  rollMine: 'Tirar mi dado',
  you: 'Vos',
  rival: 'Rival',
  battleWon: 'Ganaste: +2 vidas y +2 monedas',
  battleLost: 'Perdiste: −2 vidas y −2 monedas',
  chest: 'Abriste el cofre',
  rollChest: 'Tirar el dado',
  chestGave: n => `+${n} ${n === 1 ? 'moneda' : 'monedas'}`,
  go: 'Seguir',
  sure: 'Tocá otra vez para empezar de nuevo',
  won: 'Campaña terminada',
  lostHearts: 'Te quedaste sin vidas',
  lostStuck: 'No hay jugada posible',
  totals: 'Con esto empezás la campaña siguiente',
  time: 'Tiempo',
  best: 'Tu mejor marca',
  newBest: 'Nueva mejor marca',
  noCheat: 'El juego tira los dados y solo deja hacer jugadas válidas. No hay deshacer: si ganás, ganaste.',
  howTitle: 'Cómo se juega',
  how: [
    'Con 1, 3 o 5 avanzás esa cantidad en línea recta. Con 4 o 6, en diagonal. Con 2, un salto de caballo.',
    'Todo lo que pisás cuenta. El caballo salta: solo cuenta donde cae.',
    'Volver a pisar una casilla cuesta: tres veces una moneda, dos veces una vida. Una sexta no se puede.',
    'Liberá a la pieza enjaulada, con la llave o con 8 monedas, y llegá a la salida o a una casilla de al lado.',
  ],
  direction: (dr, dc) => ARROWS_ES[`${dr},${dc}`] ?? '',
  square: (row, col, what) => `Fila ${row + 1}, columna ${col + 1}${what ? `: ${what}` : ''}`,
  thing: {
    heart: 'corazón', coin: 'moneda', virus: 'virus', key: 'llave', sword: 'espada', chest: 'cofre',
    cage: 'pieza enjaulada', enemy: 'rival', exit: 'salida', pawn: 'el peón',
  },
  event: event => {
    switch (event.type) {
      case 'heart': return `+${event.amount} ${event.amount === 1 ? 'vida' : 'vidas'}`;
      case 'coin': return `+${event.amount} ${event.amount === 1 ? 'moneda' : 'monedas'}`;
      case 'virus': return 'Un virus: −1 vida';
      case 'key': return 'Tenés la llave';
      case 'sword': return 'Tenés la espada';
      case 'freed': return 'Abriste la jaula con la llave';
      case 'paidCage': return `Pagaste ${event.amount} monedas y liberaste a la pieza`;
      case 'cageShut': return 'La jaula sigue cerrada: falta la llave o 8 monedas';
      case 'chest': return `Abriste el cofre: el dado dio ${event.amount}, +${event.amount} monedas`;
      case 'chestShut': return 'El cofre sin la llave: se perdió la oportunidad';
      case 'battle': return event.won
        ? `Batalla: ${event.pawn} contra ${event.rival}. Ganaste: +2 vidas y +2 monedas`
        : `Batalla: ${event.pawn} contra ${event.rival}. Perdiste: −2 vidas y −2 monedas`;
      case 'unarmed': return 'Un rival y sin espada: −1 vida y −1 moneda';
      case 'revisit': return event.paid === 'coin' ? 'Casilla ya pisada: −1 moneda' : 'Casilla ya pisada: −1 vida';
      case 'exit': return 'Llegaste a la salida';
    }
  },
  status: state => (state.freed ? 'Ahora, llegá a la salida' : 'Liberá a la pieza enjaulada'),
};

const en: PawnDictionary = {
  home: 'Volkoteca',
  title: 'La Campaña del Peón',
  credit: 'La Campaña del Peón is a game by Adrián Cassi and Georgina Beacon, of Yovosgalo.',
  sample: 'trial web version',
  aboutTitle: 'What this is',
  about: [
    'A trial web version of Campaign 1, made to show it to Adrián Cassi, of Yovosgalo.',
    'It is a sample, not a product: it is not for sale, nothing links to it and this address is temporary. The drawings and the design are a proposal; the final ones would be made under their direction.',
    'The game is paper, pencil and a die, and that does not change. The idea is to add a web line: the same sheets, of this game and the others, to play them on a phone as well.',
  ],
  play: 'Play',
  noSheets: 'There is no sheet on this device.',
  expired: 'This sample was available for a while and no longer is.',
  hearts: 'Lives',
  coins: 'Coins',
  key: 'Key',
  sword: 'Sword',
  caged: 'Caged piece',
  free: 'Piece freed',
  repeats: 'Stepping again',
  turn: n => `Turn ${n}`,
  roll: 'Roll the die',
  rolling: 'Rolling…',
  straight: n => `${n} in a straight line`,
  diagonal: n => `${n} on a diagonal`,
  knight: left => (left < PAWN_RULES.knightJumps ? 'One more jump' : left === 1 ? 'A knight move' : 'Two knight jumps'),
  turnAtEdge: n => `Edge: turn. ${n} left`,
  pick: 'Choose where to go',
  leave: 'End the campaign',
  keepPlaying: 'or keep playing',
  again: 'Play again',
  restart: 'Start over',
  tapSquare: 'Tap a lit square',
  help: 'How to play',
  close: 'Close',
  battle: 'Battle',
  rollMine: 'Roll my die',
  you: 'You',
  rival: 'Rival',
  battleWon: 'You won: +2 lives and +2 coins',
  battleLost: 'You lost: −2 lives and −2 coins',
  chest: 'You opened the chest',
  rollChest: 'Roll the die',
  chestGave: n => `+${n} ${n === 1 ? 'coin' : 'coins'}`,
  go: 'Go on',
  sure: 'Tap again to start over',
  won: 'Campaign finished',
  lostHearts: 'You ran out of lives',
  lostStuck: 'There is no possible move',
  totals: 'You start the next campaign with this',
  time: 'Time',
  best: 'Your best',
  newBest: 'New best',
  noCheat: 'The game rolls the dice and only allows valid moves. There is no undo: if you win, you won.',
  howTitle: 'How to play',
  how: [
    'With 1, 3 or 5 you move that many squares in a straight line. With 4 or 6, on a diagonal. With 2, one knight move.',
    'Everything you step on counts. The knight jumps: only where it lands counts.',
    'Stepping again on a square costs: a coin three times, a life twice. A sixth time is not allowed.',
    'Free the caged piece, with the key or with 8 coins, and reach the way out or a square beside it.',
  ],
  direction: (dr, dc) => ARROWS_EN[`${dr},${dc}`] ?? '',
  square: (row, col, what) => `Row ${row + 1}, column ${col + 1}${what ? `: ${what}` : ''}`,
  thing: {
    heart: 'heart', coin: 'coin', virus: 'virus', key: 'key', sword: 'sword', chest: 'chest',
    cage: 'caged piece', enemy: 'rival', exit: 'way out', pawn: 'the pawn',
  },
  event: event => {
    switch (event.type) {
      case 'heart': return `+${event.amount} ${event.amount === 1 ? 'life' : 'lives'}`;
      case 'coin': return `+${event.amount} ${event.amount === 1 ? 'coin' : 'coins'}`;
      case 'virus': return 'A virus: −1 life';
      case 'key': return 'You have the key';
      case 'sword': return 'You have the sword';
      case 'freed': return 'You opened the cage with the key';
      case 'paidCage': return `You paid ${event.amount} coins and freed the piece`;
      case 'cageShut': return 'The cage stays shut: the key or 8 coins are missing';
      case 'chest': return `You opened the chest: the die gave ${event.amount}, +${event.amount} coins`;
      case 'chestShut': return 'The chest without the key: the chance is lost';
      case 'battle': return event.won
        ? `Battle: ${event.pawn} against ${event.rival}. You won: +2 lives and +2 coins`
        : `Battle: ${event.pawn} against ${event.rival}. You lost: −2 lives and −2 coins`;
      case 'unarmed': return 'A rival and no sword: −1 life and −1 coin';
      case 'revisit': return event.paid === 'coin' ? 'A square already used: −1 coin' : 'A square already used: −1 life';
      case 'exit': return 'You reached the way out';
    }
  },
  status: state => (state.freed ? 'Now reach the way out' : 'Free the caged piece'),
};

export const PAWN_TEXT: Record<Lang, PawnDictionary> = { es, en };
