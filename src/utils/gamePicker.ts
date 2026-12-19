import type { CollectionsApiResponse } from "@/types/domain/collectionsApi";
import { getComplexityLevel, type ComplexityLevel } from "@/utils/boardgame";

// null: ese filtro no se usa.
export interface GamePickerFilters {
  players: number | null,
  maxTime: number | null,
  complexity: ComplexityLevel | null,
}

export const PLAYER_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8];
export const TIME_OPTIONS = [30, 60, 120];
export const COMPLEXITY_OPTIONS: ComplexityLevel[] = ["casual", "regular", "expert"];

const MANY_PLAYERS = 8; // la última opción es "8 o más"

const KEY = "game_picker_filters";

// true / false: cumple o no; null: al juego le falta ese dato (el catálogo se completa de a poco).
const matches = (game: CollectionsApiResponse, { players, maxTime, complexity }: GamePickerFilters) => {
  const checks: (boolean | null)[] = [];

  if (players !== null) {
    checks.push(!game.min_players || !game.max_players
      ? null
      : game.max_players >= players && (players === MANY_PLAYERS || game.min_players <= players));
  }
  if (maxTime !== null) checks.push(game.playing_time ? game.playing_time <= maxTime : null);
  if (complexity !== null) checks.push(game.complexity ? getComplexityLevel(game.complexity) === complexity : null);

  if (checks.includes(false)) return false;
  return checks.includes(null) ? null : true;
}

// Las expansiones no entran: no se juegan solas. missingData son los que quedaron afuera solo por falta de datos.
export const filterGames = (games: CollectionsApiResponse[], filters: GamePickerFilters) => {
  const playable = games.filter((game) => !game.is_expansion);
  return {
    candidates: playable.filter((game) => matches(game, filters) === true),
    missingData: playable.filter((game) => matches(game, filters) === null).length,
  };
}

// Sortea sin repetir hasta que salgan todos; ahí vuelve a empezar, sin repetir el último. Anota en shown el que salió.
export const pickGame = (candidates: CollectionsApiResponse[], shown: string[]): CollectionsApiResponse | null => {
  if (candidates.length === 0) return null;

  let pool = candidates.filter(({ id }) => !shown.includes(id));
  if (pool.length === 0) {
    const last = shown.at(-1);
    shown.length = 0;
    pool = candidates.length > 1 ? candidates.filter(({ id }) => id !== last) : candidates;
  }

  const game = pool[Math.floor(Math.random() * pool.length)];
  shown.push(game.id);
  return game;
}

export const loadFilters = (): GamePickerFilters => {
  let saved: Partial<GamePickerFilters> | null = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch { /* guardado roto: sin filtros */ }

  const valid = <T>(options: T[], value: T | null | undefined) => options.includes(value as T) ? value as T : null;
  return {
    players: valid(PLAYER_OPTIONS, saved?.players),
    maxTime: valid(TIME_OPTIONS, saved?.maxTime),
    complexity: valid(COMPLEXITY_OPTIONS, saved?.complexity),
  };
}

export const saveFilters = (filters: GamePickerFilters) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(filters));
  } catch { /* sin lugar: no se recuerdan */ }
}
