export const EditPlayerSheetText = {
  title: "Editar jugador",
  labels: {
    playerName: "Nombre",
    searchUser: "Nombre o usuario de BGT",
  },
  account: {
    title: "Cuenta de BGT",
    none: "Sin vincular. Al vincularlo se actualiza en todas sus partidas y conserva el nombre.",
    linked: (username: string) => `Vinculado a @${username}`,
    linkedInactive: "Vinculado a una cuenta dada de baja",
    link: "Vincular con un usuario",
    unlink: "Desvincular",
  },
  buttons: {
    save: "Guardar cambios",
    cancel: "Cancelar"
  },
  errors: {
    required: "El nombre del jugador es obligatorio",
    minLength: "El nombre debe tener al menos 3 letras"
  }
}