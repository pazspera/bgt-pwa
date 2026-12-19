// Mensaje para mostrar en la próxima vista: cada vista tiene su propio snackbar, que se destruye
// al navegar.
let pendingMessage: string | null = null;

export function setFlashMessage(message: string) {
  pendingMessage = message;
}

// Devuelve el mensaje pendiente y lo borra: se muestra una sola vez.
export function takeFlashMessage(): string | null {
  const message = pendingMessage;
  pendingMessage = null;
  return message;
}
