<script setup lang="ts">
import { ref, type Ref, onBeforeMount, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import AddPlayerSheet from "@/components/organisms/AddPlayerSheet.vue";
import EditPlayerSheet from "@/components/organisms/EditPlayerSheet.vue";
import { usePlayersApi } from "@/composables/usePlayersApi";
import * as PlayerApiService from "@/api/playerApiService";
import type { UserSearchResult } from "../../types/domain/userApi";
import { useAuthStore } from "@/stores/AuthStore";
import { usePlayerApi } from "@/composables/usePlayerApi";
import CardGrid from "@/components/organisms/CardGrid.vue";
import type { CreatePlayerRequest, PlayerApiResponse, UpdatePlayerRequest } from "../../types/domain/playerApi";
import { PLAYER_STATUS, CONFIRM_DELETE_PLAYER } from "@/constants/ui_feedback/players";
import { BUTTONS_TEXT } from "@/constants/buttonsText";
import { GENERAL_UI_TEXT } from "@/constants/generalText";
import { capitalize } from "@/utils/formatters";
import LoadingRow from "@/components/molecules/LoadingRow.vue";
import DisplayTitle from "@/components/atoms/typography/DisplayTitle.vue";
import SubsectionTitle from "@/components/atoms/typography/SubsectionTitle.vue";
import BodyText from "@/components/atoms/typography/BodyText.vue";
import AppButton from "@/components/atoms/buttons/AppButton.vue";
import AppSnackbar from "@/components/molecules/AppSnackbar.vue";
import { useAppSnackbar } from "@/composables/useAppSnackbar";
import { useDocumentTitle } from "@/composables/useDocumentTitle";
import { DOCUMENT_TITLES } from "@/constants/documentTitles";

const isSheetVisible: Ref<boolean> = ref(false);
const errorText: Ref<string> = ref("");
const isEditSheetVisible: Ref<boolean> = ref(false);
const editErrorText: Ref<string> = ref("");
const playerToEdit: Ref<PlayerApiResponse | null> = ref(null);

const isDeleteDialogVisible: Ref<boolean> = ref(false);
const deleteDialogText : Ref<string> = ref("");
const selectedPlayer: Ref<PlayerApiResponse | null> = ref(null);

const { isSnackbarVisible, message, color, timeout, hide, success, error } = useAppSnackbar();

const { players, totalPlayers, loading: loadingList, error: errorList, errorCreatePlayer, errorDeletePlayer, fetchPlayers, createPlayer, deletePlayer } = usePlayersApi();
const { updatePlayer: updatePlayerAction, errorUpdate, loading: updating } = usePlayerApi();

defineOptions({ name: "PlayersView" });

useDocumentTitle(DOCUMENT_TITLES.PLAYERS);

onBeforeMount(async ()=> {
  await fetchPlayers();
})

// test functions for emitted events on PlayerCard
const handleEditPlayer = (player: PlayerApiResponse) => {
  console.log("editPlayer: ", player);
  playerToEdit.value = player;
  showEditPlayerSheet();
}

const handleDeletePlayer = (player: PlayerApiResponse) => {
  selectedPlayer.value = player;
  deleteDialogText.value = CONFIRM_DELETE_PLAYER.TEXT(player.name);
  isDeleteDialogVisible.value = true;
}

const confirmDelete = async () => {
  if(!selectedPlayer.value) return;

  try {
    await deletePlayer(selectedPlayer.value.id);

    //updates ui
    players.value = players.value.filter(player => player.id !== selectedPlayer.value?.id);

    isDeleteDialogVisible.value = false;
    success(PLAYER_STATUS.DELETED(selectedPlayer.value.name))
  } catch {
    isDeleteDialogVisible.value = false;
    error(PLAYER_STATUS.ERROR.DELETE(selectedPlayer.value.name))
  } finally {
    selectedPlayer.value = null;
  }
}

const handlePlayerAdded = async (newPlayer: CreatePlayerRequest)=> {
  errorText.value = "";
  if(isSelf(newPlayer)) {
    errorText.value = PLAYER_STATUS.ERROR.CREATE_SELF;
    return;
  }

  // El nombre de un usuario de BGT va tal cual está en su cuenta.
  const formattedName = newPlayer.user_id ? newPlayer.name : capitalize(newPlayer.name);
  const playerNameExists = doesPlayerExist(formattedName);

  if(playerNameExists) {
    errorText.value = newPlayer.user_id
      ? PLAYER_STATUS.ERROR.CREATE_LINKED_NAME_EXISTS(formattedName)
      : PLAYER_STATUS.ERROR.CREATE_ALREADY_EXISTS(formattedName);
    return;
  }

  try {
    const playerToSave = { ...newPlayer, name: formattedName };
    const playerCreated = await createPlayer(playerToSave);

    // updates players locally, if the code gets here, it was ok
    // faster ui update for the user
    players.value.push(playerCreated);
    isSheetVisible.value = false;
    // the new player is the last one: go to its page so it's visible
    if(currentPage.value !== totalPages.value) goToPage(totalPages.value);
    success(PLAYER_STATUS.CREATED(formattedName));
  } catch {
    error((newPlayer.user_id && errorCreatePlayer.value) || PLAYER_STATUS.ERROR.CREATE);
  }
}

const handlePlayerUpdated = async (updatedPlayer: { id: string, name: UpdatePlayerRequest }) => {
  console.log("in handlePlayerUpdated");
  console.log(updatedPlayer);
  editErrorText.value = "";
  const formattedEditName = capitalize(updatedPlayer.name.name);
  const formattedRequest: UpdatePlayerRequest = {
    name: formattedEditName,
  }

  try {
    await updatePlayerAction(updatedPlayer.id, formattedRequest);

    // update ui locally
    const index = players.value.findIndex(p => p.id === updatedPlayer.id);
    if (index !== -1) {
      players.value[index].name = formattedRequest.name;
    }

    isEditSheetVisible.value = false;
    success(PLAYER_STATUS.UPDATED(formattedRequest.name))
  } catch {
    error(errorUpdate.value || PLAYER_STATUS.ERROR.UPDATE)
  }

}

const linkedUserIds = computed(() => players.value.flatMap(p => p.user_id ? [p.user_id] : []));
const linking = ref(false);
const authStore = useAuthStore();

// La cuenta propia, elegida o escrita como "@usuario" (la API también acepta esa forma).
const isSelf = ({ name, user_id }: CreatePlayerRequest) => {
  const me = authStore.user;
  if (!me) return false;
  return user_id ? user_id === me.id : name.trim().toLowerCase() === `@${me.username}`.toLowerCase();
}

// Vincular y desvincular dejan la hoja abierta, que muestra cómo quedó. Sin aviso: en el celular la taparía.
const changeLink = async (id: string, action: () => Promise<PlayerApiResponse>) => {
  linking.value = true;
  editErrorText.value = "";
  try {
    const updated = await action();
    players.value = players.value.map(p => p.id === id ? updated : p);
    if(playerToEdit.value?.id === id) playerToEdit.value = updated;
  } catch (err) {
    editErrorText.value = err.message;
  } finally {
    linking.value = false;
  }
}

const handleLinkUser = ({ id, user }: { id: string, user: UserSearchResult }) =>
  changeLink(id, () => PlayerApiService.linkPlayer(id, user.id));

const handleUnlinkUser = ({ id }: { id: string }) =>
  changeLink(id, () => PlayerApiService.unlinkPlayer(id));

const doesPlayerExist = (name: string) => {
  return players.value.some(player => player.name === name);
}

const showAddPlayerSheet = () => {
  errorText.value = "";
  isSheetVisible.value = !isSheetVisible.value;
}

const showEditPlayerSheet = () => {
  editErrorText.value = "";
  isEditSheetVisible.value = !isEditSheetVisible.value;

  if(!isEditSheetVisible.value) {
    playerToEdit.value = null;
  }
}

const sortedPlayers = computed(()=> {
  if(!players.value) return [];

  return [...players.value].sort((a,b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
})

// PAGINATION
// the whole list is already loaded, so each page is a slice of it
// the page lives in the url (?page=2), same as GamesView
const ITEMS_PER_PAGE = 12;
const route = useRoute();
const router = useRouter();

const totalPages = computed(() => Math.max(1, Math.ceil(sortedPlayers.value.length / ITEMS_PER_PAGE)));

// a page out of range (edited url, or last player of the page deleted) shows the closest one
const currentPage = computed(() => {
  const page = parseInt(String(route.query.page)) || 1;
  return Math.min(Math.max(page, 1), totalPages.value);
})

const pagePlayers = computed(() => {
  const start = (currentPage.value - 1) * ITEMS_PER_PAGE;
  return sortedPlayers.value.slice(start, start + ITEMS_PER_PAGE);
})

const goToPage = (page: number) => {
  router.push({ query: page === 1 ? {} : { page: String(page) } });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

</script>

<template>
  <v-container class="my-4 my-md-6 my-lg-8 container">
    <v-row>
      <v-col>
        <DisplayTitle>Jugadores</DisplayTitle>
        <AppButton
          @click="showAddPlayerSheet"
          color="primary"
          variant="elevated"
          density="default"
          :label="BUTTONS_TEXT.ADD_PLAYER"
        />
        <br/>
        <br/>
      </v-col>
    </v-row>

    <!-- error for the player list -->
    <v-row v-if="errorList" >
      <v-col>
        <v-alert
          color="error"
          :title="GENERAL_UI_TEXT.ALERT_ERROR"
          :text="errorList"
        ></v-alert>
      </v-col>
    </v-row>

    <!-- loading -->
    <LoadingRow v-else-if="loadingList"/>

    <CardGrid
      v-else-if="players && players.length > 0"
      :data="pagePlayers"
      type="player"
      @delete-player="handleDeletePlayer"
      @edit-player="handleEditPlayer"
    ></CardGrid>

    <!-- no players -->
    <v-row v-else>
      <v-col>
        <SubsectionTitle>{{ GENERAL_UI_TEXT.NO_DATA_PLAYERS_TITLE }}</SubsectionTitle>
        <BodyText>{{ GENERAL_UI_TEXT.NO_DATA_PLAYERS_CTA }}</BodyText>
      </v-col>
    </v-row>

    <!-- pagination -->
    <v-row v-if="totalPages > 1 && !loadingList && !errorList" class="mt-4">
      <v-col>
        <v-pagination
          :model-value="currentPage"
          :length="totalPages"
          data-testid="players-pagination"
          @update:model-value="goToPage"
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

    <!-- confirm delete dialog -->
    <v-dialog
      v-model="isDeleteDialogVisible"
      max-width="400"
      persistent
    >
      <v-card
        prepend-icon="fas fa-triangle-exclamation"
        :text="deleteDialogText"
        :title="CONFIRM_DELETE_PLAYER.TITLE"
      >
        <template v-slot:actions>
          <v-spacer></v-spacer>

          <AppButton
            density="default"
            color="error"
            variant="plain"
            :label="CONFIRM_DELETE_PLAYER.CONFIRM_BTN_TEXT"
            @click="confirmDelete"
          />

          <AppButton
            density="default"
            color="primary"
            variant="plain"
            :label="CONFIRM_DELETE_PLAYER.CANCEL_BTN_TEXT"
            @click="isDeleteDialogVisible = false"
          />
        </template>
      </v-card>
    </v-dialog>

    <AddPlayerSheet
      v-model="isSheetVisible"
      :errorMessage="errorText"
      :linkedUserIds="linkedUserIds"
      :currentUserId="authStore.user?.id"
      :saving="loadingList"
      @playerAdded="handlePlayerAdded"
    />

    <EditPlayerSheet
      v-model="isEditSheetVisible"
      :errorMessage="editErrorText"
      :player="playerToEdit"
      :linkedUserIds="linkedUserIds"
      :linking="linking"
      @linkUser="handleLinkUser"
      @unlinkUser="handleUnlinkUser"
      @playerUpdated="handlePlayerUpdated"
    />
  </v-container>
</template>

<style scoped>
.container {
  padding: 0;
}
</style>
