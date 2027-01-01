// Where each screen of the tournament lives, under #/torneo.
export const TOURNAMENT = '/torneo';
export const PEOPLE = '/torneo/personas';
/** The form of an edition: a new one, or the one named in `?id=E1`. */
export const EVENT_FORM = '/torneo/edicion';
/** The form of a play: a new one (`?event=E1&game=60` say where it starts), or the one named in `?play=M3`. */
export const PLAY_FORM = '/torneo/partida';
export const eventPath = (id: string) => `/torneo/${id}`;
