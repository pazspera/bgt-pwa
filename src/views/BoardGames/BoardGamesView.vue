<script setup lang="ts">
import { onBeforeMount, onBeforeUnmount, ref, computed, watch, type Ref } from "vue";
import { useRouter } from "vue-router";
import { faDice } from "@fortawesome/free-solid-svg-icons";
import { useCollectionsApi } from '@/composables/useCollectionsApi';
import CardGrid from '@/components/organisms/CardGrid.vue';
import LoadingRow from '@/components/molecules/LoadingRow.vue';
import GameDialog from '@/components/organisms/GameDialog.vue';
import AddBoardgameSheet from '@/components/organisms/AddBoardgameSheet.vue';
import GamePickerSheet from '@/components/organisms/GamePickerSheet.vue';
import EmptyCollection from '@/components/organisms/EmptyCollection.vue';
import { CollectionsApiResponse, BoardgameSearchResult } from '../../types/domain/collectionsApi';
import AppSnackbar from "@/components/molecules/AppSnackbar.vue";
import { useAppSnackbar } from "@/composables/useAppSnackbar";
import { takeFlashMessage } from "@/composables/useFlashMessage";
import DisplayTitle from "@/components/atoms/typography/DisplayTitle.vue";
import AppButton from "@/components/atoms/buttons/AppButton.vue";
import { GENERAL_UI_TEXT } from "@/constants/generalText";
import { BUTTONS_TEXT } from "@/constants/buttonsText";
import { COLLECTION_SEARCH_TEXT } from "@/constants/ui_text/CollectionSearch";
import { matchesSearch } from "@/utils/searchText";
import { COLLECTION_STATUS } from "@/constants/ui_feedback/collection";
import { useDocumentTitle } from "@/composables/useDocumentTitle";
import { formatDate } from "@/utils/formatters";
import { DOCUMENT_TITLES } from "@/constants/documentTitles";

defineOptions({ name: "BoardGamesView" });

useDocumentTitle(DOCUMENT_TITLES.BOARDGAMES);

const isAddGameDialogOpen: Ref<boolean> = ref(false);
const selectedBoardgame: Ref<CollectionsApiResponse | null> = ref(null);
const router = useRouter();
const isPickerOpen: Ref<boolean> = ref(false);
const isSearchSheetOpen: Ref<boolean> = ref(false);

const { collection, collectionId, totalBoardgames, loading: loadingList, errorFetchCollections, offlineSince, fetchCollections } = useCollectionsApi();
const { isSnackbarVisible, message, color, timeout, hide, success, error } = useAppSnackbar();

const existingBoardgameIds = computed(() => collection.value.map((game) => game.id));

// La ludoteca viene entera: se filtra acá, sin pedir nada a la API (anda también sin conexión).
const search: Ref<string> = ref("");
const filteredCollection = computed(() => collection.value.filter((game) => matchesSearch(game.name, search.value)));

const handleAddGame = (boardgame: CollectionsApiResponse) => {
  selectedBoardgame.value = boardgame;
  isAddGameDialogOpen.value = true;
}

const showDetail = ({ id }: CollectionsApiResponse) => {
  router.push({ name: "BoardgameDetail", params: { id } });
}

const handleSaveSuccess = (message: string) => {
  success(message);
}

const handleSaveError = (message: string) => {
  error(message);
}

const handleBoardgameAdded = (game: BoardgameSearchResult) => {
  success(COLLECTION_STATUS.BOARDGAME_ADDED(game.name));
  needsRefresh.value = true;
  // Con la búsqueda puesta, el juego nuevo podría no verse.
  search.value = "";
  // El alta terminó con la hoja ya cerrada: no va a haber otro cierre que actualice.
  if (!isSearchSheetOpen.value) {
    refreshCollection();
  }
}

// Hay juegos agregados que la ludoteca en pantalla todavía no muestra.
const needsRefresh: Ref<boolean> = ref(false);

const refreshCollection = () => {
  needsRefresh.value = false;
  fetchCollections();
}

// Al cerrar el buscador la ludoteca se actualiza, solo si se agregó algo o si el último pedido falló.
watch(isSearchSheetOpen, (open) => {
  if (!open && (needsRefresh.value || errorFetchCollections.value)) {
    refreshCollection();
  }
});

// Se está viendo la copia guardada: al volver la conexión se actualiza.
const refreshIfOffline = () => {
  if (offlineSince.value) refreshCollection();
}
window.addEventListener("online", refreshIfOffline);
onBeforeUnmount(() => window.removeEventListener("online", refreshIfOffline));

onBeforeMount(async () => {
  // Aviso que dejó otra vista (por ejemplo, al quitar un juego desde su detalle).
  const flashMessage = takeFlashMessage();
  if (flashMessage) success(flashMessage);

  await fetchCollections();
})

</script>

<template>
  <v-container class="my-4 my-md-6 my-lg-8">
    <v-row>
      <v-col>
        <DisplayTitle>Ludoteca</DisplayTitle>
        <div class="collection-actions">
          <AppButton
            @click="isSearchSheetOpen = true"
            color="primary"
            variant="elevated"
            density="default"
            :label="BUTTONS_TEXT.ADD_BOARDGAME"
            data-testid="btn-open-boardgame-search"
          />
          <AppButton
            v-if="collection.length > 0"
            @click="isPickerOpen = true"
            color="primary"
            variant="outlined"
            density="default"
            :icon="faDice"
            :label="BUTTONS_TEXT.PICK_GAME"
            data-testid="btn-open-picker"
          />
        </div>
      </v-col>
    </v-row>

    <!-- stays in view while scrolling. No autofocus: it would open the keyboard on mobile -->
    <div v-if="collection.length > 0" class="collection-search">
      <v-text-field
        :model-value="search"
        @update:model-value="search = $event ?? ''"
        @keydown.enter="($event.target as HTMLInputElement).blur()"
        :label="COLLECTION_SEARCH_TEXT.LABEL"
        type="search"
        inputmode="search"
        enterkeyhint="search"
        autocomplete="off"
        variant="outlined"
        prepend-inner-icon="fas fa-magnifying-glass"
        clearable
        hide-details
        data-testid="collection-search-input"
      ></v-text-field>
    </div>

    <!-- error fetching the boardgames list; the games already loaded stay visible below -->
    <v-row v-if="errorFetchCollections">
      <v-col>
        <v-alert color="error" :title="GENERAL_UI_TEXT.ALERT_ERROR" :text="errorFetchCollections"></v-alert>
      </v-col>
    </v-row>

    <!-- no connection: what's shown is the copy saved on this device -->
    <v-row v-if="offlineSince">
      <v-col>
        <v-alert
          type="info"
          variant="tonal"
          icon="fas fa-clock"
          :text="COLLECTION_STATUS.OFFLINE_COPY(formatDate(offlineSince))"
          data-testid="offline-copy"
        >
          <!-- the network can come back before the server is reachable (VPN) -->
          <template v-slot:append>
            <AppButton
              variant="text"
              density="default"
              :label="BUTTONS_TEXT.RETRY"
              :loading="loadingList"
              data-testid="offline-retry"
              @click="refreshCollection"
            />
          </template>
        </v-alert>
      </v-col>
    </v-row>

    <CardGrid
      v-if="filteredCollection.length > 0"
      :data="filteredCollection"
      type="boardgame"
      @add-game="handleAddGame"
    ></CardGrid>

    <p v-else-if="collection.length > 0" role="status" class="my-6" data-testid="collection-no-results">
      {{ COLLECTION_SEARCH_TEXT.NO_RESULTS(search.trim()) }}
    </p>

    <!-- loading (first load: a refresh keeps the cards on screen) -->
    <LoadingRow v-else-if="loadingList" />

    <!-- no boardgames to show -->
    <EmptyCollection v-else-if="!errorFetchCollections" />

    <!-- snackbar for saved game -->
    <AppSnackbar
      :visible="isSnackbarVisible"
      :message="message"
      :color="color"
      :timeout="timeout"
      @close="hide()"
    />

    <GameDialog
      v-if="selectedBoardgame"
      v-model="isAddGameDialogOpen"
      :boardgame="selectedBoardgame"
      :collection-id="collectionId"
      @success="handleSaveSuccess"
      @error="handleSaveError"
    />

    <!-- la ludoteca entera, aunque haya una búsqueda puesta -->
    <GamePickerSheet
      v-model="isPickerOpen"
      :games="collection"
      @add-game="handleAddGame"
      @detail="showDetail"
    />

    <AddBoardgameSheet
      v-model="isSearchSheetOpen"
      :existing-boardgame-ids="existingBoardgameIds"
      @added="handleBoardgameAdded"
      @add-failed="handleSaveError"
    />
  </v-container>
</template>

<style scoped>
.collection-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.collection-search {
  position: sticky;
  top: var(--v-layout-top, 0px);
  z-index: 2;
  margin-top: 8px;
  padding: 8px 0;
  background: rgb(var(--v-theme-background));
}

@media (min-width: 600px) {
  .collection-search {
    max-width: 400px;
  }
}
</style>