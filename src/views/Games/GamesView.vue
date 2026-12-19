<script setup lang="ts">
import { onBeforeMount, ref, type Ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { deleteGame } from "@/api/gameApiService";
import { useGamesApi } from "@/composables/useGamesApi";
import { useDocumentTitle } from "@/composables/useDocumentTitle";
import { useAppSnackbar } from "@/composables/useAppSnackbar";
import { GameApiResponse } from "@/types/domain/gamesApi";
import { GENERAL_UI_TEXT } from "@/constants/generalText";
import { DOCUMENT_TITLES } from "@/constants/documentTitles";
import { CONFIRM_DELETE_GAME, GAME_STATUS } from "@/constants/ui_feedback/games";
import DisplayTitle from "@/components/atoms/typography/DisplayTitle.vue";
import SubsectionTitle from "@/components/atoms/typography/SubsectionTitle.vue";
import BodyText from "@/components/atoms/typography/BodyText.vue";
import GameDialog from "@/components/organisms/GameDialog.vue";
import CardGrid from "@/components/organisms/CardGrid.vue";
import LoadingRow from "@/components/molecules/LoadingRow.vue";
import AppButton from "@/components/atoms/buttons/AppButton.vue";
import AppSnackbar from "@/components/molecules/AppSnackbar.vue";

defineOptions({ name: "GamesView" });

const route = useRoute();
const router = useRouter();
// flag to only have watch active after initial load
let initialized = false;

useDocumentTitle(DOCUMENT_TITLES.GAMES);

const { loading, gamesList, errorGetGames, currentPage, totalPages, itemsPerPage, getGames } = useGamesApi();

const { isSnackbarVisible, message, color, timeout, hide, error, success } = useAppSnackbar();

const isDeleteDialogVisible: Ref<boolean> = ref(false);
// La key monta un diálogo nuevo en cada edición, con los datos actuales de la partida.
const gameToEdit: Ref<GameApiResponse | null> = ref(null);
const isEditDialogVisible: Ref<boolean> = ref(false);
const editDialogKey: Ref<number> = ref(0);
const selectedGame: Ref<GameApiResponse | null> = ref(null);

onBeforeMount(async () => {
  const pageFromUrl = parseInt(String((route.query.page))) || 1;
  await getGames(pageFromUrl);

  // edge case where the page from the url is larger than
  // the actual amount of totalPages
  // example: /partidas?page=999
  if(pageFromUrl > totalPages.value) {
    const lastPage = totalPages.value;
    if(lastPage === 1) {
      router.replace({ query: {} });
    } else {
      router.replace({ query: { page: String(lastPage) }});
    }
  }

  initialized = true;
})

// page is coming from v-pagination
const onPageChange = async (page: number) => {
  if(page === 1) {
    router.push({ query: {} });
  } else {
    router.push({ query: { page: String(page) }});
  }
  await getGames(page);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const handleEditGame = (game: GameApiResponse) => {
  gameToEdit.value = game;
  editDialogKey.value++;
  isEditDialogVisible.value = true;
}

const handleEditSuccess = async (message: string) => {
  success(message);
  // si falla, la vista ya muestra errorGetGames
  await getGames(currentPage.value).catch(() => {});
}

const handleDeleteGame = (game: GameApiResponse) => {
  selectedGame.value = game;
  isDeleteDialogVisible.value = true;
}

const confirmDelete = async () => {
  if(!selectedGame.value) return;

  try {
    await deleteGame(selectedGame.value.id);
    await getGames(currentPage.value);

    // updates ui
    // verifies edge case where by deleting a game,
    // the page disappears
    if(currentPage.value > totalPages.value) {
      const lastPage = totalPages.value || 1;
      if(lastPage <= 1) {
        // doesn't show page=1 in url
        router.push({ query: {} });
      } else {
        router.push({ query: { page: String(lastPage) } });
      }
      await getGames(lastPage);
    }

    success(GAME_STATUS.DELETED)
  } catch (err) {
    error(GAME_STATUS.ERROR.DELETE);
    console.log(GAME_STATUS.ERROR.DELETE);
  } finally {
    isDeleteDialogVisible.value = false;
    selectedGame.value = null;
  }
}

watch(() => route.query.page, (newPage) => {
  // doesn't run until first load
  if(!initialized) return;

  const page = parseInt(String(newPage)) || 1;
  if(page !== currentPage.value) {
    getGames(page);
  }
})

</script>

<template>
  <v-container class="my-4 my-md-6 my-lg-8">
    <v-row>
      <v-col>
        <DisplayTitle>Partidas</DisplayTitle>
      </v-col>
    </v-row>

    <!-- error on games initial fetch -->
    <v-row v-if="errorGetGames">
      <v-col>
        <v-alert color="error" :title="GENERAL_UI_TEXT.ALERT_ERROR" :text="errorGetGames"></v-alert>
      </v-col>
    </v-row>

    <!-- loading -->
    <LoadingRow v-else-if="loading" />

    <CardGrid
      v-else-if="gamesList && gamesList.data.length > 0"
      :data="gamesList.data"
      type="game"
      @delete-game="handleDeleteGame"
      @edit-game="handleEditGame"
    ></CardGrid>

    <!-- no games to show -->
    <v-row v-else>
      <v-col>
        <SubsectionTitle>{{ GENERAL_UI_TEXT.NO_DATA_GAMES_TITLE }}</SubsectionTitle>
        <BodyText>{{ GENERAL_UI_TEXT.NO_DATA_GAMES_CTA }}</BodyText>
      </v-col>
    </v-row>

    <!-- pagination -->
    <v-row v-if="totalPages > 1 && !loading" class="mt-4">
      <v-col>
        <v-pagination
          v-model="currentPage"
          :length="totalPages"
          @update:modelValue="onPageChange"
          :disabled="loading"
        />
      </v-col>
    </v-row>

    <!-- shows status of actions -->
    <AppSnackbar
      :visible="isSnackbarVisible"
      :message="message"
      :color="color"
      :timeout="timeout"
      @close="hide()"
    />

    <GameDialog
      v-if="gameToEdit"
      :key="editDialogKey"
      v-model="isEditDialogVisible"
      :boardgame="{ id: gameToEdit.boardgame_id, name: gameToEdit.boardgame_name }"
      :game="gameToEdit"
      @success="handleEditSuccess"
      @error="error"
    />

    <!-- confirm delete dialog -->
    <v-dialog
      v-model="isDeleteDialogVisible"
      max-width="400"
      persistent
    >
      <v-card
        prepend-icon="fas fa-triangle-exclamation"
        :text="CONFIRM_DELETE_GAME.TEXT"
        :title="CONFIRM_DELETE_GAME.TITLE"
      >
        <template v-slot:actions>
          <v-spacer></v-spacer>

          <AppButton
            density="default"
            color="error"
            variant="plain"
            :label="CONFIRM_DELETE_GAME.CONFIRM_BTN_TEXT"
            @click="confirmDelete"
          />

          <AppButton
            density="default"
            color="primary"
            variant="plain"
            :label="CONFIRM_DELETE_GAME.CANCEL_BTN_TEXT"
            @click="isDeleteDialogVisible = false"
          />
        </template>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<style scoped></style>
