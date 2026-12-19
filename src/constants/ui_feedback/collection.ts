export const COLLECTION_STATUS = {
  BOARDGAME_ADDED: (name: string) => `${name} se agregó a tu ludoteca`,
  BOARDGAME_REMOVED: (name: string) => `${name} se quitó de tu ludoteca`,
  BOARDGAME_ADD_ERROR: (name: string) => `No se pudo agregar ${name} a tu ludoteca`,
  OFFLINE_COPY: (date: string) => `Sin conexión: esta es tu ludoteca al ${date}.`,
}

export const CONFIRM_REMOVE_BOARDGAME = {
  TITLE: "Quitar de mi ludoteca",
  TEXT: (name: string) => `¿Querés quitar ${name} de tu ludoteca?`,
  CONFIRM_BTN_TEXT: "Quitar",
  CANCEL_BTN_TEXT: "Cancelar",
}
