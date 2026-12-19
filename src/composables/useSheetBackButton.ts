import { onScopeDispose, watch } from "vue";

// El botón atrás de Android: v-bottom-sheet no se liga al historial, así que al abrir se empuja una entrada y atrás la
// consume cerrando la hoja (en vez de cerrar la app).
export function useSheetBackButton(isOpen: () => boolean, close: () => void) {
  let closedByPopState = false;

  const handlePopState = () => {
    closedByPopState = true;
    close();
  };

  watch(isOpen, (open) => {
    if (open) {
      closedByPopState = false;
      window.history.pushState({ bottomSheet: true }, "");
      window.addEventListener("popstate", handlePopState);
    } else {
      window.removeEventListener("popstate", handlePopState);
      // Saca la entrada que se empujó al abrir (su popstate llega sin listener).
      if (!closedByPopState) window.history.back();
    }
  });

  onScopeDispose(() => window.removeEventListener("popstate", handlePopState));

  // Cierra y, con el historial ya en su lugar, sigue: antes, ese "atrás" cerraría el diálogo o la ruta que se abra.
  const closeThen = (action: () => void) => {
    window.addEventListener("popstate", () => setTimeout(action), { once: true });
    close();
  };

  return { closeThen };
}
