<script setup lang="ts">
import { onBeforeMount, ref, computed, watch, type Ref } from "vue";
import { useCollectionsApi } from '@/composables/useCollectionsApi';
import CardGrid from '@/components/organisms/CardGrid.vue';
import LoadingRow from '@/components/molecules/LoadingRow.vue';
import AddGameDialog from '@/components/organisms/AddGameDialog.vue';
import AddBoardgameSheet from '@/components/organisms/AddBoardgameSheet.vue';
import EmptyCollection from '@/components/organisms/EmptyCollection.vue';
import { CollectionsApiResponse, BoardgameSearchResult } from '../../types/domain/collectionsApi';
import AppSnackbar from "@/components/molecules/AppSnackbar.vue";
import { useAppSnackbar } from "@/composables/useAppSnackbar";
import DisplayTitle from "@/components/atoms/typography/DisplayTitle.vue";
import AppButton from "@/components/atoms/buttons/AppButton.vue";
import { GENERAL_UI_TEXT } from "@/constants/generalText";
import { BUTTONS_TEXT } from "@/constants/buttonsText";
import { COLLECTION_STATUS } from "@/constants/ui_feedback/collection";
import { useDocumentTitle } from "@/composables/useDocumentTitle";
import { DOCUMENT_TITLES } from "@/constants/documentTitles";

defineOptions({ name: "BoardGamesView" });

useDocumentTitle(DOCUMENT_TITLES.BOARDGAMES);

const isAddGameDialogOpen: Ref<boolean> = ref(false);
const selectedBoardgame: Ref<CollectionsApiResponse | null> = ref(null);
const isSearchSheetOpen: Ref<boolean> = ref(false);

const { collection, totalBoardgames, loading: loadingList, errorFetchCollections, fetchCollections } = useCollectionsApi();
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
}

// Al cerrar el buscador la ludoteca se actualiza (puede tener juegos nuevos).
watch(isSearchSheetOpen, (open) => {
  if (!open) {
    fetchCollections();
  }
});

onBeforeMount(async () => {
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

    <!-- error on the boardgames list initial fetch -->
    <v-row v-if="errorFetchCollections">
      <v-col>
        <v-alert color="error" :title="GENERAL_UI_TEXT.ALERT_ERROR" :text="errorFetchCollections"></v-alert>
      </v-col>
    </v-row>

    <!-- loading -->
    <LoadingRow v-else-if="loadingList" />

    <CardGrid
      v-else-if="collection && collection.length > 0"
      :data="collection"
      type="boardgame"
      @add-game="handleAddGame"
    ></CardGrid>

    <!-- no boardgames to show -->
    <EmptyCollection v-else />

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
      @success="handleSaveSuccess"
      @error="handleSaveError"
    />

    <AddBoardgameSheet
      v-model="isSearchSheetOpen"
      :existing-boardgame-ids="existingBoardgameIds"
      @added="handleBoardgameAdded"
    />
  </v-container>
</template>

<style scoped></style>