// A made-up export with the shape of the real one (Notion/export-boardgames), small enough to read whole.
// No game here is real data of the collection.

const option = (nombre, color = 'default') => ({ nombre, color });
const field = (nombre, tipo, opciones) => ({ nombre, tipo, ...(opciones ? { opciones: opciones.map((item, index) => ({ ...item, orden: index + 1 })) } : {}) });

export const fields = () => ({
  estados_de_relacionados: [
    { color: 'default', estado: 'neutral' }, { color: 'green', estado: 'lo_tengo' }, { color: 'pink', estado: 'artesanal' },
    { color: 'brown', estado: 'incompleto' }, { color: 'yellow', estado: 'en_camino' }, { color: 'blue', estado: 'podria_fabricarlo' },
    { color: 'red', estado: 'imposible_de_conseguir' }, { color: 'gray', estado: 'no_me_interesa' },
  ],
  campos: [
    field('Name', 'title'),
    field('Número de juego', 'formula'),
    field('Lo jugué completo?', 'checkbox'),
    { ...field('Score', 'number'), nota: 'Personal, 0 a 10.' },
    field('Best Player Count', 'number'),
    field('Min Players', 'number'),
    field('Máx Players', 'number'),
    field('Minutes', 'number'),
    field('Complexity', 'number'),
    field('Game Type', 'multi_select', [option('Strategy', 'brown'), option('Party', 'pink'), option('Puzzle', 'green')]),
    field('Light?', 'checkbox'),
    field('Player Mode', 'multi_select', [option('Solo', 'gray'), option('Competitive', 'red'), option('Cooperative', 'green')]),
    field('Intenso?', 'checkbox'),
    field('Win', 'multi_select', [option('Points +', 'blue')]),
    field('Format', 'multi_select', [option('Cards', 'pink'), option('Main Board', 'blue')]),
    field('Mechanics', 'multi_select', [option('Hand Management', 'blue')]),
    field('Theme', 'multi_select', [option('Animals', 'green')]),
    field('Manual', 'url'),
    field('Replay', 'number'),
    field('Extras', 'multi_select', [option('Dice d6 x2'), option('-', 'yellow')]),
    field('Expansions/Reimplementations/Sequels', 'text'),
    field('Age', 'select', [option('8+', 'green'), option('10+', 'blue')]),
    field('Designer', 'text'),
    field('Original Publisher', 'multi_select', [option('ACME GAMES', 'red'), option('Zeta', 'blue')]),
    field('Edition Publisher', 'select', [option('-'), option('Acme Games', 'pink'), option('Old Imprint', 'gray'), option('Zeta', 'green')]),
    field('Local Publisher', 'select', [option('🏴‍☠️'), option('Beta', 'orange')]),
    field('Spiel des Jahres', 'select', [option('🏆 Spiel des Jahres', 'yellow'), option('-')]),
    field('Date', 'number'),
    field('E-game?', 'checkbox'),
    field('Companion App', 'text'),
  ],
});

const game = (numero, nombre, emoji, propiedades, extra = {}) => ({
  numero,
  id_notion: numero + 3,
  nombre,
  emoji,
  agregado_a_notion: '2026-01-0' + numero,
  ultima_edicion_notion: '2026-10-10T10:00:00.000Z',
  propiedades: {
    'Lo jugué completo?': false, Score: null, 'Best Player Count': null, 'Min Players': 2, 'Máx Players': 4, Minutes: 30, Complexity: 2,
    'Game Type': ['Strategy'], 'Light?': false, 'Player Mode': ['Competitive'], 'Intenso?': false, Win: ['Points +'], Format: ['Cards'],
    Mechanics: ['Hand Management'], Theme: ['Animals'], Manual: 'https://example.com/rules.pdf', Replay: null, Extras: ['Dice d6 x2'],
    'Expansions/Reimplementations/Sequels': '', Age: '8+', Designer: 'Someone', 'Original Publisher': ['ACME GAMES'], 'Edition Publisher': '-',
    'Local Publisher': 'Beta', 'Spiel des Jahres': '-', Date: 2020, 'E-game?': false, 'Companion App': 'No.',
    ...propiedades,
  },
  companion_app_nombre: null,
  relacionados_investigado: true,
  relacionados: [],
  auditoria: null,
  ...extra,
});

export const games = () => [
  game(1, 'eL PriMeRo', '🎲', { Score: 8, Replay: 0, 'Edition Publisher': 'Acme Games', Extras: [] }, {
    relacionados: [
      { categoria: 'Expansions', nombre: 'eL PriMeRo: More', anio: null, color: 'gray', negrita: false, estado: 'no_me_interesa' },
      { categoria: 'Sequels', nombre: 'eL SeGuNdo', anio: 2022, color: 'green', negrita: true, estado: 'lo_tengo', nota: 'una nota', link: 'https://temporary.example.com/x?sig=1' },
    ],
  }),
  game(2, 'Long One', '🎲', { Minutes: 40000, 'Máx Players': 100, Complexity: 1.12, 'Spiel des Jahres': null, 'Companion App': 'https://play.example.com/app?id=a_b' }, {
    companion_app_nombre: 'https://play.example.com/app?id=a\\_b',
  }),
  game(3, 'Third (at a friend’s)', '🧩', { Score: 5, Replay: 7, 'Min Players': 1, 'Máx Players': 1, Minutes: 15, 'Game Type': ['Puzzle', 'Party'], 'Player Mode': ['Solo'], 'Light?': true, 'Companion App': 'https://play.example.com/notes' }, {
    companion_app_nombre: 'Notes — Android',
    relacionados_investigado: false,
  }),
];

export const corrections = () => ({
  publisherSpellings: [{ from: 'Acme Games', to: 'ACME GAMES' }],
  decided: [
    { game: 1, field: 'extras', from: [], to: ['-'] },
    { game: 2, field: 'complexity', from: 1.12, to: 1.5 },
    { game: 3, field: 'name', from: 'Third (at a friend’s)', to: 'Third' },
    { game: 1, related: 'eL PriMeRo: More', field: 'year', from: null, to: 2021 },
  ],
  defaults: [
    { game: 2, field: 'emoji', from: '🎲', to: '🪃' },
    { game: 2, field: 'spielDesJahres', from: null, to: '-' },
    { game: 1, related: 'eL SeGuNdo', field: 'link', fromPrefix: 'https://temporary.example.com/', to: 'https://stable.example.com/x' },
  ],
});

export const exported = () => ({ games: games(), fields: fields() });
