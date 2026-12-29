import type { LevelsDictionary } from './levels.en';

// MUNCHKIN's counter (#/anotador/munchkin), in rioplatense Spanish.
export const levelsEs: LevelsDictionary = {
  home: 'Volkoteca',
  game: 'MUNCHKIN',
  notice: 'Munchkin es una marca de Steve Jackson Games. Este anotador no es oficial: lo hizo una fan para su mesa, y no usa el arte, las cartas ni el texto de las reglas del juego.',
  strength: 'Fuerza',
  strengthIs: (strength, level, gear) => `Fuerza ${strength}: nivel ${level} más ${gear} de equipo`,
  level: 'Nivel',
  gear: 'Equipo',
  levelDown: 'Bajar un nivel',
  levelUp: 'Subir un nivel',
  gearDown: 'Sacar uno de equipo',
  gearUp: 'Sumar uno de equipo',
  gender: { female: 'Mujer', male: 'Varón' },
  genderIs: gender => `Género: ${gender}. Tocá para cambiarlo.`,
  died: 'Morí',
  diedHelp: 'Perdés el equipo y te quedás con el nivel.',
  undo: 'Deshacer',
  won: '¡Ganaste!',
  more: 'Más',
  close: 'Cerrar',
  how: ['Tu fuerza es tu nivel más tu equipo.', 'Tocá tu género para cambiarlo: el nivel toma su color.', 'Si morís, perdés el equipo y te quedás con el nivel.'],
  newGame: 'Partida nueva',
  screenStaysOn: 'La pantalla no se apaga mientras esta página está abierta.',
};
