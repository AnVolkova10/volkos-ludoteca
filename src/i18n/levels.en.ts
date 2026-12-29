import type { Gender } from '@/domain/levels';

// The level counter (#/niveles), in English. Its pair, in rioplatense Spanish, is levels.es.ts.
export const levelsEn = {
  home: 'Volkoteca',
  title: 'Level counter',
  strength: 'Strength',
  strengthIs: (strength: number, level: number, gear: number) => `Strength ${strength}: level ${level} plus ${gear} of gear`,
  level: 'Level',
  gear: 'Gear',
  levelDown: 'One level down',
  levelUp: 'One level up',
  gearDown: 'One less of gear',
  gearUp: 'One more of gear',
  gender: { female: 'Female', male: 'Male' } as Record<Gender, string>,
  genderIs: (gender: string) => `Gender: ${gender}. Touch to change it.`,
  died: 'I died',
  diedHelp: 'You lose your gear and keep your level.',
  undo: 'Undo',
  won: 'You win!',
  more: 'More',
  close: 'Close',
  how: ['Your strength is your level plus your gear.', 'Touch your gender to change it: the level takes its colour.', 'If you die, you lose your gear and keep your level.'],
  newGame: 'New game',
  screenStaysOn: 'The screen stays on while this page is open.',
};

export type LevelsDictionary = typeof levelsEn;
