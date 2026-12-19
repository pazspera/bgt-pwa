<script setup lang="ts">
import { computed, onBeforeMount, ref, watch, type Ref } from "vue";
import { onBeforeRouteLeave, useRoute, useRouter } from "vue-router";
import { useBoardgameDetail } from "@/composables/useBoardgameDetail";
import { useCollectionsApi } from "@/composables/useCollectionsApi";
import { useAppSnackbar } from "@/composables/useAppSnackbar";
import { setFlashMessage } from "@/composables/useFlashMessage";
import DisplayTitle from "@/components/atoms/typography/DisplayTitle.vue";
import DetailText from "@/components/atoms/typography/DetailText.vue";
import AppButton from "@/components/atoms/buttons/AppButton.vue";
import AppSnackbar from "@/components/molecules/AppSnackbar.vue";
import LoadingRow from "@/components/molecules/LoadingRow.vue";
import AddGameDialog from "@/components/organisms/AddGameDialog.vue";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { faXmark, faPlus, faUserGroup, faClock, faGaugeHigh, faChild, faStar } from "@fortawesome/free-solid-svg-icons";
import { useDocumentTitle } from "@/composables/useDocumentTitle";
import { DOCUMENT_TITLES } from "@/constants/documentTitles";
import BoardgameThumbnail from "@/components/atoms/BoardgameThumbnail.vue";
import { GENERAL_UI_TEXT } from "@/constants/generalText";
import { BUTTONS_TEXT } from "@/constants/buttonsText";
import { COLLECTION_STATUS, CONFIRM_REMOVE_BOARDGAME } from "@/constants/ui_feedback/collection";
import { BOARDGAME_DETAIL_TEXT } from "@/constants/ui_text/BoardgameDetail";
import { getPlayerCounts } from "@/utils/boardgame";

defineOptions({ name: "BoardgameDetailView" });

const route = useRoute();
const router = useRouter();

const {
  boardgame, loading, error: fetchError, removing, removeError, fetchDetail, removeFromLudoteca,
} = useBoardgameDetail(() => route.params.id as string);
const { collection, collectionId, errorFetchCollections, fetchCollections } = useCollectionsApi();
const { isSnackbarVisible, message, color, timeout, hide, success, error: showError } = useAppSnackbar();

const isAddGameDialogOpen: Ref<boolean> = ref(false);
const isRemoveDialogOpen: Ref<boolean> = ref(false);

// El detalle es de cualquier juego del catálogo (el link se puede compartir): registrar partidas y
// quitar son solo para los que están en la ludoteca.
const isInCollection = computed(() =>
  collectionId.value !== null && collection.value.some((game) => game.id === boardgame.value?.id));

useDocumentTitle(() => boardgame.value ? `${boardgame.value.name} - BGT` : DOCUMENT_TITLES.BOARDGAMES);

onBeforeMount(() => {
  fetchDetail();
  fetchCollections();
});

// De un juego a otro vue-router reutiliza la vista. Sin id: se está saliendo de la ruta.
watch(() => route.params.id, (id) => {
  isAddGameDialogOpen.value = false;
  isRemoveDialogOpen.value = false;
  if (id) fetchDetail();
});

// Con un diálogo abierto, atrás lo cierra y se queda en el detalle (el manejo de Vuetify no alcanza:
// sale igual). Las rutas públicas pasan siempre: ahí manda la app cuando se pierde el acceso.
onBeforeRouteLeave((to) => {
  if (to.meta.public || (!isAddGameDialogOpen.value && !isRemoveDialogOpen.value)) return true;

  isAddGameDialogOpen.value = false;
  isRemoveDialogOpen.value = false;
  return false;
});

// Vuelve a la ludoteca sin sumar otra entrada al historial. Si no se llegó desde ahí (link
// compartido, recarga en otra pestaña), reemplaza esta página.
const goToCollection = () => {
  const collectionRoute = { name: "BoardGames" };
  if (window.history.state?.back === router.resolve(collectionRoute).fullPath) {
    router.back();
  } else {
    router.replace(collectionRoute);
  }
};

const confirmRemove = async () => {
  if (!boardgame.value || !collectionId.value) return;

  const { name } = boardgame.value;
  const removed = await removeFromLudoteca(collectionId.value);
  isRemoveDialogOpen.value = false;

  if (removed) {
    setFlashMessage(COLLECTION_STATUS.BOARDGAME_REMOVED(name));
    goToCollection();
  } else {
    showError(removeError.value);
  }
};

const formatPlayers = (min?: number, max?: number) => {
  if (min && max) return min === max ? `${min} jugadorxs` : `${min} a ${max} jugadorxs`;
  if (min) return `${min}+ jugadorxs`;
  return max ? `Hasta ${max} jugadorxs` : null;
};

const formatTime = (min?: number, max?: number, time?: number) => {
  if (min && max && min !== max) return `${min}–${max} min`;
  const minutes = time || max || min;
  return minutes ? `${minutes} min` : null;
};

const formatComplexity = (c?: number) => {
  if (!c) return null;
  if (c <= 2) return "Casual";
  if (c <= 3.5) return "Habitual";
  return "Experto";
};

// El catálogo se completa de a poco: solo se muestran los datos que haya.
const stats = computed(() => {
  const game = boardgame.value;
  if (!game) return [];

  return [
    { label: "Jugadores", icon: faUserGroup, value: formatPlayers(game.min_players, game.max_players) },
    { label: "Duración", icon: faClock, value: formatTime(game.min_playtime, game.max_playtime, game.playing_time) },
    { label: "Complejidad", icon: faGaugeHigh, value: formatComplexity(game.complexity) },
    { label: "Edad mínima", icon: faChild, value: game.min_age ? `${game.min_age} años` : null },
    { label: "Mejor con", icon: faStar, value: getPlayerCounts(game.best_with) },
    { label: "Recomendado con", icon: faStar, value: getPlayerCounts(game.recommended_with) },
  ].filter((stat) => stat.value);
});

</script>

<template>
  <v-container class="my-4 my-md-6 my-lg-8">
    <!-- Header con botón volver -->
    <v-row>
      <v-col>
        <v-btn
          icon
          variant="text"
          :aria-label="BOARDGAME_DETAIL_TEXT.BACK"
          @click="goToCollection"
          data-testid="btn-back"
        >
          <FontAwesomeIcon :icon="faXmark" aria-hidden="true" />
        </v-btn>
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

          <div v-if="stats.length > 0" class="detail-stats" data-testid="detail-stats">
            <div v-for="stat in stats" :key="stat.label" class="stat-item">
              <FontAwesomeIcon :icon="stat.icon" class="me-1" aria-hidden="true" />
              <span class="stat-label">{{ stat.label }}:</span>
              <span class="stat-value">{{ stat.value }}</span>
            </div>
          </div>

          <!-- Descripción -->
          <div v-if="boardgame.description" class="detail-description mt-4" data-testid="detail-description">
            <DetailText>{{ boardgame.description }}</DetailText>
          </div>

          <!-- Sin la ludoteca no se sabe si el juego está en ella: se avisa por qué faltan los botones -->
          <v-alert
            v-if="errorFetchCollections"
            class="mt-4"
            color="error"
            :text="errorFetchCollections"
            data-testid="collection-error"
          ></v-alert>

          <!-- Botones -->
          <div v-if="isInCollection" class="detail-actions mt-4">
            <AppButton
              @click="isAddGameDialogOpen = true"
              color="primary"
              variant="elevated"
              density="default"
              :label="BUTTONS_TEXT.ADD_GAME"
              :icon="faPlus"
              data-testid="btn-add-game"
            />
            <AppButton
              @click="isRemoveDialogOpen = true"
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

    <!-- Snackbar -->
    <AppSnackbar
      :visible="isSnackbarVisible"
      :message="message"
      :color="color"
      :timeout="timeout"
      @close="hide()"
    />

    <AddGameDialog
      v-if="boardgame && isInCollection"
      :key="boardgame.id"
      v-model="isAddGameDialogOpen"
      :boardgame="boardgame"
      :collection-id="collectionId"
      @success="success"
      @error="showError"
    />

    <!-- Confirmar antes de quitar -->
    <v-dialog v-model="isRemoveDialogOpen" max-width="400">
      <v-card
        v-if="boardgame"
        prepend-icon="fas fa-triangle-exclamation"
        :title="CONFIRM_REMOVE_BOARDGAME.TITLE"
        :text="CONFIRM_REMOVE_BOARDGAME.TEXT(boardgame.name)"
        data-testid="remove-dialog"
      >
        <template v-slot:actions>
          <v-spacer></v-spacer>

          <AppButton
            density="default"
            color="error"
            variant="plain"
            :label="CONFIRM_REMOVE_BOARDGAME.CONFIRM_BTN_TEXT"
            :loading="removing"
            data-testid="btn-confirm-remove"
            @click="confirmRemove"
          />

          <AppButton
            density="default"
            color="primary"
            variant="plain"
            :label="CONFIRM_REMOVE_BOARDGAME.CANCEL_BTN_TEXT"
            :disabled="removing"
            @click="isRemoveDialogOpen = false"
          />
        </template>
      </v-card>
    </v-dialog>
  </v-container>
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
