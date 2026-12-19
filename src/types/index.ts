// The collection as the backend answers it in one request (see docs/MODELO_DE_DATOS.md).

export type FieldType = 'check' | 'number' | 'select' | 'multi' | 'text' | 'link';

/** A number that was never loaded is null, never 0. A list nobody checked is empty; "checked, none" is the `-` option. */
export type Value = string | number | boolean | string[] | null;

export interface Field {
  id: string;
  label: string;
  labelEs: string;
  type: FieldType;
  group: string;
  order: number;
  /** The list of options this field uses; three publisher fields share one. Empty when the field has no options. */
  optionSet: string;
  min: number | null;
  max: number | null;
  step: number | null;
  help: string;
  active: boolean;
}

export interface Option {
  set: string;
  label: string;
  labelEs: string;
  color: string;
  order: number;
  /** The option that means "checked, and there is none". */
  none: boolean;
  active: boolean;
}

export interface Game {
  /** The game's number in the collection. It never changes and is never used again. */
  id: number;
  /** The name of the copy Ángela owns, with its exact capitals. Never transformed. */
  name: string;
  emoji: string;
  addedAt: string;
  updatedAt: string;
  active: boolean;
  /** True with no related rows: looked for, and there are none. */
  relatedChecked: boolean;
  values: Record<string, Value>;
}

export interface Related {
  id: number;
  gameId: number;
  category: string;
  name: string;
  year: number | null;
  status: string;
  note: string;
  link: string;
  order: number;
}

/**
 * Where every box of the 3D library was left: the bookcase it was left in (how wide inside, in mm, and how many
 * shelves) and, for each game with a place, its left-bottom corner in mm and whether it stands upright.
 */
export interface Layout {
  inner: number;
  shelves: number;
  spots: Record<string, [x: number, y: number, upright: 0 | 1]>;
}

export interface Collection {
  fields: Field[];
  options: Option[];
  games: Game[];
  related: Related[];
  /** null or missing: nobody arranged the library yet. */
  layout?: Layout | null;
}

export interface DataIssue {
  severity: 'error' | 'warning';
  code: string;
  message: string;
}

export interface ApiResponse<TData> {
  ok: boolean;
  data: TData;
  errors: DataIssue[];
  meta: { action: string; timestamp?: string };
}

export type Lang = 'en' | 'es';
