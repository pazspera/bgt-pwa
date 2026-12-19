<script setup lang="ts">
import { onBeforeMount, ref, computed, watch, type Ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useBoardgameDetail } from "@/composables/useBoardgameDetail";
import { useAppSnackbar } from "@/composables/useAppSnackbar";
import DisplayTitle from "@/components/atoms/typography/DisplayTitle.vue";
import BodyText from "@/components/atoms/typography/BodyText.vue";
import DetailText from "@/components/atoms/typography/DetailText.vue";
import CardInfo from "@/components/atoms/typography/CardInfo.vue";
import AppButton from "@/components/atoms/buttons/AppButton.vue";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { faXmark, faPlus, faUserGroup, faClock, faGaugeHigh, faChild, faStar } from "@fortawesome/free-solid-svg-icons";
import { useDocumentTitle } from "@/composables/useDocumentTitle";
import { DOCUMENT_TITLES } from "@/constants/documentTitles";
import BoardgameThumbnail from "@/components/atoms/BoardgameThumbnail.vue";
import { GENERAL_UI_TEXT } from "@/constants/generalText";
import { BUTTONS_TEXT } from "@/constants/buttonsText";
import { COLLECTION_STATUS } from "@/constants/ui_feedback/collection";
import { BOARDGAME_DETAIL_TEXT } from "@/constants/ui_text/BoardgameDetail";

defineOptions({ name: "BoardgameDetailView" });

const route = useRoute();
const router = useRouter();

const { boardgame, loading, error: fetchError, removing, fetchDetail, removeFromLudoteca } = useBoardgameDetail(route.params.id as string);
const { isSnackbarVisible, message, color, timeout, hide, success, error: showError } = useAppSnackbar();

useDocumentTitle(() => boardgame.value?.name ?? DOCUMENT_TITLES.BOARDGAMES);

onBeforeMount(() => {
  fetchDetail();
});

// Si cambia el id de la ruta (navegación directa), recargar
watch(() => route.params.id, () => {
  fetchDetail();
}, { immediate: false });

const handleRemove = async () => {
  if (!boardgame.value) return;
  const ok = await useBoardgameDetail(route.params.id as string).removeFromLudoteca();
  if (ok) {
    success(`${boardgame.value!.name} se quitó de tu ludoteca`);
    router.push({ name: "BoardGames" });
  } else {
    showSnackbarError("No se pudo quitar el juego");
  }
};

const showSnackbarError = (msg: string) => {
  showError(msg);
};

const formatPlayers = (min?: number, max?: number) => {
  if (!min && !max) return "—";
  if (min && max && min === max) return `${min} jugadorxs`;
  if (min && max) return `${min} a ${max} jugadorxs`;
  return min ? `${min}+` : `${max}`;
};

const formatTime = (time?: number) => time ? `${time} min` : "—";

const formatComplexity = (c?: number) => {
  if (!c) return "—";
  if (c <= 2) return "Casual";
  if (c <= 3.5) return "Habitual";
  return "Experto";
};

const formatBestWith = (best?: string) => best ? best.split(",").map(s => s.trim()).join(", ") : "—";
const formatRecommended = (rec?: string) => rec ? rec.split(",").map(s => s.trim()).join(", ") : "—";

</script>

<template>
  <v-container class="my-4 my-md-6 my-lg-8">
    <!-- Header con botón volver -->
    <v-row>
      <v-col>
        <v-btn
          icon
          variant="text"
          @click="router.back()"
          data-testid="btn-back"
        >
          <FontAwesomeIcon :icon="faXmark" aria-hidden="true" />
        </v-btn>
        <DisplayTitle>{{ boardgame?.name ?? "Cargando…" }}</DisplayTitle>
      </v-col>
    </v-row>

    <!-- Error al cargar -->
    <v-row v-if="fetchError">
      <v-col>
        <v-alert color="error" :title="GENERAL_UI_TEXT.ALERT_ERROR" :text="fetchError"></v-alert>
      </v-col>
    </v-row>

    <!-- Loading -->
    <LoadingRow v-else-if="loading" />

    <!-- Detalle del juego -->
    <v-row v-else-if="boardgame">
      <v-col cols="12" lg="6">
        <!-- Imagen grande -->
        <div class="detail-image-container" data-testid="detail-image">
          <BoardgameThumbnail
            :url="boardgame.image_url || boardgame.thumbnail_url"
            :name="boardgame.name"
            fluid
            :height="300"
          />
        </div>
      </v-col>

      <v-col cols="12" lg="6">
        <div class="detail-info">
          <div class="detail-header">
            <DisplayTitle class="mb-1">{{ boardgame.name }}</DisplayTitle>
            <span v-if="boardgame.year_published" class="detail-year">· {{ boardgame.year_published }}</span>
            <v-chip v-if="boardgame.is_expansion" size="x-small" variant="tonal" class="mt-2">
              Expansión
            </v-chip>
          </div>

          <div class="detail-stats" data-testid="detail-stats">
            <div class="stat-item">
              <FontAwesomeIcon :icon="faUserGroup" class="me-1" />
              <span class="stat-label">Jugadores:</span>
              <span class="stat-value">{{ formatPlayers(boardgame.min_players, boardgame.max_players) }}</span>
            </div>
            <div class="stat-item">
              <FontAwesomeIcon :icon="faClock" class="me-1" />
              <span class="stat-label">Duración:</span>
              <span class="stat-value">{{ boardgame.min_playtime && boardgame.max_playtime
                ? `${boardgame.min_playtime}–${boardgame.max_playtime} min`
                : formatTime(boardgame.playing_time) }}</span>
            </div>
            <div class="stat-item">
              <FontAwesomeIcon :icon="faGaugeHigh" class="me-1" />
              <span class="stat-label">Complejidad:</span>
              <span class="stat-value">{{ formatComplexity(boardgame.complexity) }}</span>
            </div>
            <div class="stat-item" v-if="boardgame.min_age">
              <FontAwesomeIcon :icon="faChild" class="me-1" />
              <span class="stat-label">Edad mínima:</span>
              <span class="stat-value">{{ boardgame.min_age }} años</span>
            </div>
            <div class="stat-item" v-if="boardgame.best_with">
              <FontAwesomeIcon :icon="faStar" class="me-1" />
              <span class="stat-label">Mejor con:</span>
              <span class="stat-value">{{ formatBestWith(boardgame.best_with) }}</span>
            </div>
            <div class="stat-item" v-if="boardgame.recommended_with">
              <FontAwesomeIcon :icon="faStar" class="me-1" />
              <span class="stat-label">Recomendado con:</span>
              <span class="stat-value">{{ formatRecommended(boardgame.recommended_with) }}</span>
            </div>
          </div>

          <!-- Descripción -->
          <div class="detail-description mt-4" data-testid="detail-description">
            <DetailText v-if="boardgame.description" :text="boardgame.description" />
          </div>

          <!-- Botones -->
          <div class="detail-actions mt-4">
            <AppButton
              @click="router.push({ name: 'AddGame', params: { boardgameId: boardgame.id } })"
              color="primary"
              variant="elevated"
              density="default"
              :label="BUTTONS_TEXT.ADD_GAME"
              :icon="faPlus"
              data-testid="btn-add-game"
            />
            <AppButton
              @click="handleRemove"
              :loading="removing"
              color="error"
              variant="outlined"
              density="default"
              :label="BOARDGAME_DETAIL_TEXT.REMOVE"
              :icon="faXmark"
              data-testid="btn-remove-boardgame"
            />
          </div>
        </div>
      </v-col>
    </v-row>
  </v-container>

  <!-- Snackbar -->
  <AppSnackbar
    :visible="isSnackbarVisible"
    :message="message"
    :color="color"
    :timeout="timeout"
    @close="hide"
  />
</template>

<style scoped>
.detail-image-container {
  border-radius: 8px;
  overflow: hidden;
  background-color: rgba(var(--v-theme-on-surface), 0.08);
}

.detail-info {
  padding: 16px;
  display: flex;
  flex-direction: column;
}

.detail-header {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
}

.detail-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin-top: 16px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.stat-label {
  color: rgba(var(--v-theme-on-surface), 0.6);
  font-size: 0.875rem;
}

.stat-value {
  font-weight: 500;
}

.detail-description {
  margin-top: 24px;
  padding: 16px;
  background-color: rgba(var(--v-theme-on-surface), 0.04);
  border-radius: 8px;
  white-space: pre-line;
  line-height: 1.6;
}

.detail-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.12);
}

@media (max-width: 600px) {
  .detail-actions {
    flex-direction: column;
  }
  .detail-actions .app-btn {
    width: 100%;
  }
}
</style>