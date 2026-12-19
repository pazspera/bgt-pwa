export type ComplexityLevel = "casual" | "regular" | "expert";

export const getComplexityLevel = (complexity: number): ComplexityLevel => {
  if(complexity <=2) return "casual";
  if(complexity <=3.5) return "regular";
  return "expert";
}

const COMPLEXITY_TEXT: Record<ComplexityLevel, string> = {
  casual: "Juego casual",
  regular: "Para jugadorxs habituales",
  expert: "Para jugadorxs experimentados",
}

export const getBoardgameComplexity = (complexity: number) => COMPLEXITY_TEXT[getComplexityLevel(complexity)];

// BGG manda una frase en inglés ("Best with 5 players", "Recommended with 2, 4–5 players"):
// devuelve solo las cantidades ("5", "2, 4–5"), o null si no trae ninguna.
export const getPlayerCounts = (phrase?: string): string | null => {
  const counts = phrase?.match(/\d(.*\d)?\+?/)?.[0];
  return counts ? counts.replace(/\s*,\s*/g, ", ") : null;
}
