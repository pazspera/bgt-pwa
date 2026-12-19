import { watch } from "vue";
import { useTheme } from "vuetify";

// Las barras de Android (la de la hora y la de los botones) toman el color de <meta name="theme-color">: se usa el mismo
// que las barras de la app (surface), también al cambiar entre claro y oscuro.
export function useThemeColor() {
  const theme = useTheme();

  watch(() => theme.global.current.value.colors.surface, (color) => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
  }, { immediate: true });
}
