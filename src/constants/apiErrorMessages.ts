export const API_ERROR_MESSAGES = {
  GET_PLAYERS_FAILED: (status: number) => `Error ${status}: No se pudieron obtener los jugadores`,

  GET_PLAYER_NOT_FOUND: (id: string) => `Jugador con id ${id} no existe`,
  GET_PLAYER_FAILED: (status: number, id: string) => `Error ${status}: No se pudo obtener el jugador con id ${id}`,

  DELETE_PLAYER_NOT_FOUND: (id: string) => `Jugador con id ${id} no encontrado para eliminar`,
  DELETE_PLAYER_ERROR: (status: number, id: string) => `Error ${status}: No se pudo eliminar el jugador con id ${id}`,

  CREATE_PLAYER_ERROR: (status: number) => `Error ${status}: No se pudo crear el jugador`,

  UPDATE_PLAYER_ERROR: (status: number) => `Error ${status}: No se pudo actualizar el jugador`,
  UPDATE_PLAYER_NOT_FOUND: (status: number, id: string) => `Jugador con id ${id} no encontrado`,

  PLAYER_USER_TAKEN: "Ya tenés un jugador vinculado a ese usuario",
  LINK_PLAYER_ERROR: (status: number) => `Error ${status}: No se pudo vincular el jugador`,
  UNLINK_PLAYER_ERROR: (status: number) => `Error ${status}: No se pudo desvincular el jugador`,
  SEARCH_USERS_FAILED: (status: number) => `Error ${status}: No se pudo buscar usuarios`,

  UNKNOWN_ERROR: (message: string) => message ? `${message}` : "Error desconocido",

  NETWORK_ERROR: "Error de conexión",

  GET_COLLECTIONS_FAILED: (status: number) => `Error ${status}: No se pudo obtener la ludoteca`,

  SEARCH_BOARDGAMES_FAILED: (status: number) => `Error ${status}: No se pudo buscar en el catálogo`,
  ADD_BOARDGAME_TO_COLLECTION_FAILED: (status: number) => `Error ${status}: No se pudo agregar el juego a la ludoteca`,
  REMOVE_BOARDGAME_FAILED: (status: number) => `Error ${status}: No se pudo quitar el juego de la ludoteca`,
  GET_BOARDGAME_NOT_FOUND: (id: string) => `Juego con id ${id} no encontrado`,
  GET_BOARDGAME_FAILED: (status: number, id: string) => `Error ${status}: No se pudo obtener el detalle del juego ${id}`,

  CREATE_GAME_ERROR: (status: number) => `Error ${status}: No se pudo crear la partida`,
  UPDATE_GAME_ERROR: (status: number, id: string) => `Error ${status}: No se pudo editar la partida con id ${id}`,
  DELETE_GAME_NOT_FOUND: (id: string) => `No se pudo encontrar la partida con id ${id}`,
  DELETE_GAME_ERROR: (status: number, id: string) => `Error ${status}: No se pudo eliminar la partida con id ${id}`,

  HEALTH_ERROR: (error: number) =>  `Error en el servidor: ${error}`,
  HEALTH_NETWORK_ERROR: "Falló la conexión con el servidor",
  HEALTH_OTHER: (message: string) => `${message}`,
};