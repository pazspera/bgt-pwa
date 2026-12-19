import { watch } from "vue";
import { useTheme } from "vuetify";

// La barra de arriba de Android (la de la hora) toma el color de <meta name="theme-color">: se usa el mismo que las barras
// de la app (surface), también al cambiar entre claro y oscuro. En la PWA instalada, la de abajo (la de los botones) usa
// el theme_color del manifiesto, que queda fijo al instalarla.
export function useThemeColor() {
  const theme = useTheme();

  watch(() => theme.global.current.value.colors.surface, (color) => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
  }, { immediate: true });
}
