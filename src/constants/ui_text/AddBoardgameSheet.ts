export const AddBoardgameSheetText = {
  title: "Agregar juego",
  search: {
    label: "Buscar un juego del catálogo",
    clear: "Borrar la búsqueda",
  },
  buttons: {
    add: "Agregar",
    close: "Cerrar",
  },
  states: {
    minChars: "Escribí al menos 2 letras",
    noResults: (name: string) => `No encontramos juegos con «${name}»`,
    offline: "Necesitás conexión para buscar",
  },
  result: {
    inCollection: "En tu ludoteca",
    expansion: "Expansión",
    nameWithYear: (name: string, year?: number) => year ? `${name} · ${year}` : name,
  },
}