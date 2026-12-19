<script setup lang="ts">
import { onBeforeMount, onBeforeUnmount, ref, computed, watch, type Ref } from "vue";
import { useCollectionsApi } from '@/composables/useCollectionsApi';
import CardGrid from '@/components/organisms/CardGrid.vue';
import LoadingRow from '@/components/molecules/LoadingRow.vue';
import AddGameDialog from '@/components/organisms/AddGameDialog.vue';
import AddBoardgameSheet from '@/components/organisms/AddBoardgameSheet.vue';
import EmptyCollection from '@/components/organisms/EmptyCollection.vue';
import { CollectionsApiResponse, BoardgameSearchResult } from '../../types/domain/collectionsApi';
import AppSnackbar from "@/components/molecules/AppSnackbar.vue";
import { useAppSnackbar } from "@/composables/useAppSnackbar";
import { takeFlashMessage } from "@/composables/useFlashMessage";
import DisplayTitle from "@/components/atoms/typography/DisplayTitle.vue";
import AppButton from "@/components/atoms/buttons/AppButton.vue";
import { GENERAL_UI_TEXT } from "@/constants/generalText";
import { BUTTONS_TEXT } from "@/constants/buttonsText";
import { COLLECTION_STATUS } from "@/constants/ui_feedback/collection";
import { useDocumentTitle } from "@/composables/useDocumentTitle";
import { formatDate } from "@/utils/formatters";
import { DOCUMENT_TITLES } from "@/constants/documentTitles";

defineOptions({ name: "BoardGamesView" });

useDocumentTitle(DOCUMENT_TITLES.BOARDGAMES);

const isAddGameDialogOpen: Ref<boolean> = ref(false);
const selectedBoardgame: Ref<CollectionsApiResponse | null> = ref(null);
const isSearchSheetOpen: Ref<boolean> = ref(false);

const { collection, collectionId, totalBoardgames, loading: loadingList, errorFetchCollections, offlineSince, fetchCollections } = useCollectionsApi();
const { isSnackbarVisible, message, color, timeout, hide, success, error } = useAppSnackbar();

const existingBoardgameIds = computed(() => collection.value.map((game) => game.id));

const handleAddGame = (boardgame: CollectionsApiResponse) => {
  selectedBoardgame.value = boardgame;
  isAddGameDialogOpen.value = true;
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
        <AppButton
          @click="isSearchSheetOpen = true"
          color="primary"
          variant="elevated"
          density="default"
          :label="BUTTONS_TEXT.ADD_BOARDGAME"
          data-testid="btn-open-boardgame-search"
        />
        <br/>
        <br/>
      </v-col>
    </v-row>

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
      v-if="collection.length > 0"
      :data="collection"
      type="boardgame"
      @add-game="handleAddGame"
    ></CardGrid>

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

    <AddGameDialog
      v-if="selectedBoardgame"
      v-model="isAddGameDialogOpen"
      :boardgame="selectedBoardgame"
      :collection-id="collectionId"
      @success="handleSaveSuccess"
      @error="handleSaveError"
    />

    <AddBoardgameSheet
      v-model="isSearchSheetOpen"
      :existing-boardgame-ids="existingBoardgameIds"
      @added="handleBoardgameAdded"
      @add-failed="handleSaveError"
    />
  </v-container>
</template>

<style scoped></style>