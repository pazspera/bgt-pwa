// Textos de "Mi cuenta" y de la cuenta dada de baja. La baja es solo de BGT: la cuenta del lab (usuario y contraseña)
// la borra después soporte del lab, cuando un admin de BGT le pasa la lista de bajas (sección "Bajas de BGT").
export const ACCOUNT = {
  TITLE: "Mi cuenta",
  USERNAME: "Usuario",
  NAME: "Nombre",
  EMAIL: "Email",
  DEACTIVATE_TITLE: "Dar de baja mi cuenta de BGT",
  DEACTIVATE_TEXT: "Dejás de usar BGT: no vas a poder volver a entrar con esta cuenta. Tus partidas y jugadores quedan registrados.",
  BTN_DEACTIVATE: "Dar de baja mi cuenta",
  CONFIRM_TEXT: "¿Seguro? No se puede deshacer.",
  BTN_CONFIRM: "Sí, dar de baja",
  BTN_CANCEL: "Cancelar",
  ERROR: "No se pudo dar de baja la cuenta. Probá de nuevo en un rato.",
};

// Solo admins de BGT (is_admin en /users/me): quién se dio de baja, para pasarle la lista a soporte del lab.
export const ACCOUNT_ADMIN = {
  DEACTIVATED_TITLE: "Bajas de BGT",
  DEACTIVATED_TEXT: "Cuentas que se dieron de baja. Pasale estos usuarios a soporte del lab para que borre sus cuentas del lab.",
  DEACTIVATED_EMPTY: "Nadie se dio de baja.",
  DEACTIVATED_ERROR: "No se pudo cargar la lista de bajas. Probá de nuevo en un rato.",
  COL_USERNAME: "Usuario",
  COL_NAME: "Nombre",
  COL_DATE: "Fecha de baja",
};

export const ACCOUNT_DEACTIVATED = {
  TITLE: "Tu cuenta de BGT está dada de baja",
  TEXT: "Esta cuenta se dio de baja de BGT y ya no puede entrar.",
  TEXT_HELP: "Si fue un error, hablá con quien administra BGT.",
  BTN_OTHER_ACCOUNT: "Entrar con otra cuenta",
};
