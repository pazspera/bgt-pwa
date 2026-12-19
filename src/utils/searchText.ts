const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

// Busca sin distinguir mayúsculas ni tildes; las palabras pueden ir incompletas y en cualquier orden.
export const matchesSearch = (text: string, search: string) => {
  const normalizedText = normalize(text);
  return normalize(search).split(/\s+/).every((word) => normalizedText.includes(word));
}
