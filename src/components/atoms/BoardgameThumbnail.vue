<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { faDice } from "@fortawesome/free-solid-svg-icons";

const props = withDefaults(defineProps<{
  url?: string | null;
  name: string;
  // Lado del cuadrado en px (por defecto la miniatura de los resultados de búsqueda).
  size?: number;
  // Ancho completo con la alto pedido: la miniatura de las tarjetas de la ludoteca.
  fluid?: boolean;
  height?: number;
}>(), {
  size: 56,
  fluid: false,
  height: 120,
});

defineOptions({ name: "BoardgameThumbnail" });

// Solo se usan imágenes https; si llega otra cosa (http, data:, rota) se muestra el ícono de respaldo.
const isValidUrl = computed(() => typeof props.url === "string" && props.url.startsWith("https://"));
const failed = ref(false);

watch(() => props.url, () => {
  failed.value = false;
});

// Tamaño fijo: la página no se mueve cuando carga la imagen.
const containerStyle = computed(() => props.fluid
  ? { width: "100%", height: `${props.height}px` }
  : { width: `${props.size}px`, height: `${props.size}px` });

const fallbackFontSize = computed(() => props.fluid ? "48px" : `${Math.round(props.size * 0.45)}px`);
</script>

<template>
  <div class="boardgame-thumbnail" :style="containerStyle" data-testid="boardgame-thumbnail">
    <img
      v-if="isValidUrl && !failed"
      :src="url"
      :alt="name"
      loading="lazy"
      decoding="async"
      referrerpolicy="no-referrer"
      data-testid="boardgame-thumbnail-image"
      @error="failed = true"
    />
    <FontAwesomeIcon
      v-else
      :icon="faDice"
      :style="{ fontSize: fallbackFontSize }"
      aria-hidden="true"
    />
  </div>
</template>

<style scoped>
.boardgame-thumbnail {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 6px;
  background-color: rgba(var(--v-theme-on-surface), 0.08);
  color: rgba(var(--v-theme-on-surface), 0.38);
}

.boardgame-thumbnail img {
  width: 100%;
  height: 100%;
  /* Recortada sin deformar */
  object-fit: cover;
}
</style>