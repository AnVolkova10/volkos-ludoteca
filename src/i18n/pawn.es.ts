import { PAWN_RULES } from '@/domain/pawn';
import type { PawnDictionary } from './pawn.en';

// The pawn's solo game, in rioplatense Spanish.
const ARROWS_ES: Record<string, string> = {
  '-1,0': 'arriba', '1,0': 'abajo', '0,-1': 'izquierda', '0,1': 'derecha',
  '-1,-1': 'arriba a la izquierda', '-1,1': 'arriba a la derecha', '1,-1': 'abajo a la izquierda', '1,1': 'abajo a la derecha',
};

export const pawnEs: PawnDictionary = {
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
  straight: n => `${n} en línea recta`,
  diagonal: n => `${n} en diagonal`,
  knight: left => (left < PAWN_RULES.knightJumps ? 'Un salto más' : left === 1 ? 'Un salto de caballo' : 'Dos saltos de caballo'),
  turnAtEdge: n => `Borde: girá. ${n === 1 ? 'Queda 1' : `Quedan ${n}`}`,
  pick: 'Elegí hacia dónde',
  leave: 'Terminar la campaña',
  again: 'Jugar de nuevo',
  restart: 'Empezar de nuevo',
  tapSquare: 'Tocá una flecha',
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
      case 'closed': return 'Casilla ya pisada y sin monedas: el peón se detiene';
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
