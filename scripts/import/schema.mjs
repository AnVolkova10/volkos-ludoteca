// How the Notion export maps onto the app's fields. `notion` is the column name in the export; a field without it is
// new in the app. The order here is the order of the ficha, group by group.
//
// Types: check (true/false), number (empty is "not loaded", never 0), select (one option), multi (several options),
// text and link. `optionSet` names the list of options a field uses: three publisher fields share one.

export const GROUPS = ['play', 'personal', 'links', 'how', 'edition', 'parts'];

export const FIELDS = [
  { id: 'minPlayers', notion: 'Min Players', label: 'Min Players', labelEs: 'Mínimo de jugadores', type: 'number', group: 'play', min: 1, step: 1 },
  { id: 'maxPlayers', notion: 'Máx Players', label: 'Max Players', labelEs: 'Máximo de jugadores', type: 'number', group: 'play', min: 1, step: 1 },
  { id: 'minutes', notion: 'Minutes', label: 'Minutes', labelEs: 'Minutos', type: 'number', group: 'play', min: 0, step: 5 },
  { id: 'age', notion: 'Age', label: 'Age', labelEs: 'Edad', type: 'select', group: 'play' },
  { id: 'complexity', notion: 'Complexity', label: 'Complexity', labelEs: 'Complejidad', type: 'number', group: 'play', min: 1, max: 5, step: 0.5 },
  { id: 'gameType', notion: 'Game Type', label: 'Game Type', labelEs: 'Tipo de juego', type: 'multi', group: 'play' },
  { id: 'playerMode', notion: 'Player Mode', label: 'Player Mode', labelEs: 'Modo', type: 'multi', group: 'play' },
  { id: 'light', notion: 'Light?', label: 'Light?', labelEs: '¿Light?', type: 'check', group: 'play' },
  { id: 'intense', notion: 'Intenso?', label: 'Intense?', labelEs: '¿Intenso?', type: 'check', group: 'play' },

  { id: 'score', notion: 'Score', label: 'Score', labelEs: 'Puntaje', type: 'number', group: 'personal', min: 0, max: 10, step: 1 },
  { id: 'replay', notion: 'Replay', label: 'Replay', labelEs: 'Rejugabilidad', type: 'number', group: 'personal', min: 0, max: 10, step: 1 },
  { id: 'bestPlayers', notion: 'Best Player Count', label: 'Best Player Count', labelEs: 'Mejor cantidad de jugadores', type: 'number', group: 'personal', min: 1, step: 1 },
  { id: 'playedComplete', notion: 'Lo jugué completo?', label: 'Played it all?', labelEs: '¿Lo jugué completo?', type: 'check', group: 'personal' },
  { id: 'owner', label: 'Owner', labelEs: 'De quién es', type: 'select', group: 'personal', help: 'De quién es el juego. Por defecto, de Ángela.' },
  { id: 'heldBy', label: 'Held by', labelEs: 'Quién lo tiene ahora', type: 'text', group: 'personal', help: 'Quién lo tiene ahora, si no está en casa. Vacío: está en casa.' },

  { id: 'manual', notion: 'Manual', label: 'Manual', labelEs: 'Manual', type: 'link', group: 'links' },
  { id: 'companionApp', notion: 'Companion App', label: 'Companion App', labelEs: 'Companion app', type: 'link', group: 'links' },
  { id: 'companionAppName', label: 'Companion App name', labelEs: 'Nombre de la companion app', type: 'text', group: 'links', help: 'Cómo se llama la app, cuando no alcanza con el link.' },
  { id: 'eGame', notion: 'E-game?', label: 'E-game?', labelEs: '¿E-game?', type: 'check', group: 'links' },

  { id: 'win', notion: 'Win', label: 'Win', labelEs: 'Cómo se gana', type: 'multi', group: 'how' },
  { id: 'format', notion: 'Format', label: 'Format', labelEs: 'Formato', type: 'multi', group: 'how' },
  { id: 'mechanics', notion: 'Mechanics', label: 'Mechanics', labelEs: 'Mecánicas', type: 'multi', group: 'how' },
  { id: 'theme', notion: 'Theme', label: 'Theme', labelEs: 'Tema', type: 'multi', group: 'how' },

  { id: 'originalName', label: 'Original name', labelEs: 'Nombre original', type: 'text', group: 'edition', help: 'El nombre original del juego, en su idioma. El nombre de la ficha es el de la copia de Ángela.' },
  { id: 'designer', notion: 'Designer', label: 'Designer', labelEs: 'Autoría', type: 'text', group: 'edition' },
  { id: 'year', notion: 'Date', label: 'Year', labelEs: 'Año', type: 'number', group: 'edition', step: 1 },
  { id: 'originalPublisher', notion: 'Original Publisher', label: 'Original Publisher', labelEs: 'Editorial original', type: 'multi', group: 'edition', optionSet: 'publisher' },
  { id: 'editionPublisher', notion: 'Edition Publisher', label: 'Edition Publisher', labelEs: 'Editorial de la edición', type: 'select', group: 'edition', optionSet: 'publisher' },
  { id: 'localPublisher', notion: 'Local Publisher', label: 'Local Publisher', labelEs: 'Editorial local', type: 'select', group: 'edition', optionSet: 'publisher' },
  { id: 'spielDesJahres', notion: 'Spiel des Jahres', label: 'Spiel des Jahres', labelEs: 'Spiel des Jahres', type: 'select', group: 'edition' },

  { id: 'extras', notion: 'Extras', label: 'Extras', labelEs: 'Extras', type: 'multi', group: 'parts' },
];

// Columns of the export that do not become a field: the title and the number are the game's own name and id, and the
// rich text of related products arrives already split, as rows of Related.
export const NOT_FIELDS = ['Name', 'Número de juego', 'Expansions/Reimplementations/Sequels'];

export const OWNER_DEFAULT = 'Ángela';

// The option that means "checked, and there is none".
export const NONE = '-';
// In the export, Companion App says "No." when it was looked for and does not exist.
export const NO_COMPANION = 'No.';

// The state of a related product was the colour of its line in Notion. Here it is an option like any other.
export const RELATED_STATUS = [
  { estado: 'neutral', label: 'Neutral', labelEs: 'Sin decidir' },
  { estado: 'lo_tengo', label: 'Owned', labelEs: 'Lo tengo' },
  { estado: 'artesanal', label: 'Handmade', labelEs: 'Artesanal' },
  { estado: 'incompleto', label: 'Incomplete', labelEs: 'Incompleto' },
  { estado: 'en_camino', label: 'On the way', labelEs: 'En camino' },
  { estado: 'podria_fabricarlo', label: 'Could make', labelEs: 'Podría fabricarlo' },
  { estado: 'imposible_de_conseguir', label: 'Unavailable', labelEs: 'No se consigue' },
  { estado: 'no_me_interesa', label: 'Not interested', labelEs: 'No me interesa' },
];

export const RELATED_CATEGORY = [
  { label: 'Expansions', labelEs: 'Expansiones' },
  { label: 'Reimplementations', labelEs: 'Reimplementaciones' },
  { label: 'Sequels', labelEs: 'Secuelas' },
  { label: 'Editions', labelEs: 'Ediciones' },
  { label: 'Related games', labelEs: 'Juegos relacionados' },
];

// Which publisher list wins when the same publisher has a colour in more than one.
export const PUBLISHER_LISTS = ['Original Publisher', 'Local Publisher', 'Edition Publisher'];
export const PIRATE = '🏴‍☠️';
