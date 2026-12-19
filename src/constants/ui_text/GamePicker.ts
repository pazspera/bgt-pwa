import type { ComplexityLevel } from "@/utils/boardgame";

const COMPLEXITY: Record<ComplexityLevel, string> = { casual: "Casual", regular: "Habitual", expert: "Experta" };

export const GAME_PICKER_TEXT = {
  TITLE: "¿Qué jugamos?",
  RESULT_TITLE: "¡A jugar!",
  CLOSE: "Cerrar",
  PLAYERS: "¿Cuántos son?",
  PLAYERS_OPTION: (players: number) => players === 8 ? "8+" : String(players),
  TIME: "Tiempo máximo",
  TIME_OPTION: (minutes: number) => minutes < 60 ? `${minutes} min` : `${minutes / 60} h`,
  COMPLEXITY: "Complejidad",
  COMPLEXITY_OPTION: (level: ComplexityLevel) => COMPLEXITY[level],
  ROLL: (games: number) => games === 1 ? "Hay un solo juego" : `Sortear entre ${games} juegos`,
  ROLL_AGAIN: "Otro",
  ROLLING: "Sorteando…",
  NO_GAMES: "Ningún juego cumple con eso",
  MISSING_DATA: (games: number) => games === 1
    ? "1 juego no entra porque le faltan datos"
    : `${games} juegos no entran porque les faltan datos`,
  ADD_GAME: "Agregar partida",
  DETAIL: "Ver detalle",
  CHANGE_FILTERS: "Cambiar filtros",
}
