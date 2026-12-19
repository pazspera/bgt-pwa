<script setup lang="ts">
import { GameDialogText } from '@/constants/ui_text/GameDialog';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import { faFloppyDisk } from "@fortawesome/free-solid-svg-icons";
import { usePlayersApi } from '@/composables/usePlayersApi';
import { useGamesApi } from '@/composables/useGamesApi'; 
import { computed, onBeforeMount, ref, type Ref, watch } from 'vue';
import { getBoardgame } from '@/api/boardgameApiService';
import { GAME_STATUS } from '@/constants/ui_feedback/games';
import LoadingRow from '@/components/molecules/LoadingRow.vue';
import { PlayerApiResponse } from '../../types/domain/playerApi';
import { object, string, date, array, boolean } from "yup";
import { toTypedSchema } from "@vee-validate/yup";
import { useField, useForm, useFieldArray } from "vee-validate";
import type { GameApiResponse, PlayerInGame, UpdateGameRequest } from '../../types/domain/gamesApi';
import BlockHeading from '@/components/atoms/typography/BlockHeading.vue';
import DetailText from '@/components/atoms/typography/DetailText.vue';
import AppButton from '@/components/atoms/buttons/AppButton.vue';

const props =  defineProps<{
  modelValue: boolean,
  boardgame: { id: string, name: string, min_players?: number, max_players?: number } | null,
  // Ludoteca a la que pertenece la partida (solo para una nueva).
  collectionId?: string | null,
  // La partida a editar; sin ella, se carga una nueva. No cambia con el diálogo montado: para editar otra, otra key.
  game?: GameApiResponse | null,
}>();
defineOptions({ name: "GameDialog" });

const emit = defineEmits<{
  "update:modelValue": [ dialogVisibility: boolean ],
  "success": [ message: string],
  "error": [ message: string ]
}>();

const { players, loading: loadingPlayers, error: errorPlayers, fetchPlayers } = usePlayersApi();
const { errorSaveGame, saveGame, updateGame } = useGamesApi();

// Mínimo y máximo de jugadores: la partida no los trae, se piden al editar.
const fetchedLimits: Ref<{ min_players?: number, max_players?: number } | null> = ref(null);
const limits = computed(() => fetchedLimits.value ?? props.boardgame);
const loadingLimits: Ref<boolean> = ref(false);
const errorLimits: Ref<boolean> = ref(false);
const loading = computed(() => loadingPlayers.value || loadingLimits.value);
const error = computed(() => !loading.value && (errorPlayers.value !== null || errorLimits.value));

const selectedPlayers: Ref<PlayerApiResponse[]> = ref([]);
const gameWinner: Ref<PlayerApiResponse | null> = ref(null);
const errorCount: Ref<number> = ref(0);
const savingGame: Ref<boolean> = ref(false);

// computed, no una función: vee-validate ignora las funciones y no valida nada.
const validationSchema = computed(() => {
  const minPlayer = limits.value?.min_players ?? 1;
  const maxPlayer = limits.value?.max_players || 9; // 0 en el catálogo: no se sabe

  return toTypedSchema(
    object({
      date: date()
        .required(GameDialogText.validationErrors.dateRequired)
        .test("no-futura", GameDialogText.validationErrors.dateMax, (day) => !day || day <= new Date()),
      players: array()
        .of(object({
          player_id: string().required(),
          is_winner: boolean().required(),
          is_registered: boolean().default(false),
        }))
        .min(minPlayer, GameDialogText.validationErrors.playersMin(minPlayer))
        .max(maxPlayer, GameDialogText.validationErrors.playersMax(maxPlayer))
      ,
      winner: object({
        player_id: string().required(),
        is_winner: boolean().required(),
        is_registered: boolean().default(false)
      })
        .nullable()
        .required(GameDialogText.validationErrors.winnerRequired)
      ,
      notes: string()
        .ensure()
        .max(500, GameDialogText.validationErrors.notesMax)
    })
  )
})

const { handleSubmit, resetForm, errors: formErrors, submitCount, setFieldValue } = useForm({
  validationSchema,
  initialValues: {
    date: (() => {
      const day = props.game?.start_date ? new Date(props.game.start_date) : new Date();
      day.setHours(0, 0, 0, 0);
      return day;
    })(),
    players: [],
    winner: null,
    notes: props.game?.notes ?? ""
  },
  validateOnMount: false,
})

const { value: dateValue, errorMessage: dateError } = useField<Date>('date');
const { value: notesValue, errorMessage: notesError } = useField<String>('notes');
const { value: winnerValue, errorMessage: winnerError, meta: winnerMeta } = useField<PlayerInGame>('winner');
const { fields, push, remove } = useFieldArray<PlayerInGame>('players');

// WATCH FOR PLAYERS SELECT
// watch sincronizes the selection in the input with vee-validate
// We're using selectedPlayers, not the v-model of players 
// It would always show the min_players error since players doesn't
// show when a player was added, that's on selectedPlayers
// The watch saves the player added in selectedPlayers using the 
// format defined in validationSchema 
watch(selectedPlayers, (newPlayers) => {
  // cleans current array in vee-validate
  // if a player is added and deleted, the array has to be repopulated from scratch
  while(fields.value.length > 0) {
    remove(0);
  }

  // loads the data coming from the select
  newPlayers.forEach((player) => {
    push({
      player_id: player.id,
      is_winner: gameWinner.value?.id === player.id,
      is_registered: player.is_registered ?? false,
    })
  })

  // if the selected winner is no longer in the players array, remove it
  if(gameWinner.value && !newPlayers.some(p => p.id === gameWinner.value.id)) {
    gameWinner.value = null;
  }

  // syncronizes winner with vee-validate
  // if there is no winner, it's null
  // if there is a winner, we send the object formated to schema
  winnerValue.value = gameWinner.value ? {
    player_id: gameWinner.value.id,
    is_winner: true,
    is_registered: gameWinner.value.is_registered ?? false,
  } : null;
}, { deep: true });
// deep: true is needed to check if anything changed in the objects in the array
// If the user selects the winner, the player object changes and that prop
// has to be updated in selectedPlayers

// WATCH FOR WINNER SELECT
// checks if the player changes the winner without touching the players
watch(gameWinner, (newWinner)=> {
  winnerValue.value = newWinner ? {
    player_id: newWinner.id,
    is_winner: true,
    is_registered: newWinner.is_registered ?? false,
  } : null;
})

const fetchLimits = async () => {
  if (!props.game) return;

  loadingLimits.value = true;
  errorLimits.value = false;
  try {
    fetchedLimits.value = await getBoardgame(props.game.boardgame_id);
  } catch {
    errorLimits.value = true;
  } finally {
    loadingLimits.value = false;
  }
}

// Quienes jugaron y ya no están en la lista de jugadores: pueden quedarse en la partida.
const removedPlayers: Ref<PlayerApiResponse[]> = ref([]);
const selectablePlayers = computed(() => [...players.value, ...removedPlayers.value]);

const load = async () => {
  await Promise.all([fetchPlayers(), fetchLimits()]);
  if (!props.game || error.value) return;

  const inGame = props.game.players ?? [];
  removedPlayers.value = inGame
    .filter(({ player_id }) => !players.value.some(({ id }) => id === player_id))
    .map((player) => ({
      id: player.player_id,
      name: player.player_name,
      is_registered: player.is_registered ?? false,
      created_at: "",
      updated_at: "",
    }));

  const findPlayer = (id?: string) => selectablePlayers.value.find((player) => player.id === id);
  gameWinner.value = findPlayer(inGame.find(({ is_winner }) => is_winner)?.player_id) ?? null;
  selectedPlayers.value = inGame.map(({ player_id }) => findPlayer(player_id));
}

onBeforeMount(load)

const closeDialog = () => {
  // reset vee-validate
  resetForm();

  // reset variables
  selectedPlayers.value= [];
  gameWinner.value = null;
  errorCount.value = 0;

  emit("update:modelValue", false);
}

/* 
  To avoid an infinite loop of retry messages, we tell the user
  to retry loading one time. If it fails again, the error
  message instructs the user to reload the page.
*/
watch(error, (newValue) => {
  if(newValue) {
    errorCount.value++;
  }
})

const handleReloadOnError = async () => {
  if(errorCount.value === 1) {
    await load();

    // resets errorCount if it loads correctly
    if(!error.value) {
      errorCount.value = 0;
    }
  } else {
    window.location.reload();
  }
}
/* *** */

const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

// Al editar, la fecha viaja solo si se cambió de día, y conserva la hora y la duración que tenía.
const getChangedDates = (game: GameApiResponse, day: Date): Pick<UpdateGameRequest, "start_date" | "end_date"> => {
  const start = new Date(game.start_date);
  if (isSameDay(start, day)) return {};

  const newStart = new Date(day);
  newStart.setHours(start.getHours(), start.getMinutes(), start.getSeconds());
  if (!game.end_date) return { start_date: newStart.toISOString() };

  const duration = new Date(game.end_date).getTime() - start.getTime();
  return { start_date: newStart.toISOString(), end_date: new Date(newStart.getTime() + duration).toISOString() };
}

const onSubmit = handleSubmit(async (values) => {
  savingGame.value = true;

  try {
    // maps existing players and check which player is the winner
    // it was showing all players as winner false
    const mappedPlayers = values.players.map((player) => ({
      player_id: player.player_id,
      is_winner: player.player_id === gameWinner.value?.id,
    }))

    if (props.game) {
      await updateGame(props.game.id, {
        ...getChangedDates(props.game, values.date),
        notes: values.notes,
        players: mappedPlayers,
      });
    } else {
      await saveGame({
        boardgame_id: props.boardgame.id,
        collection_id: props.collectionId,
        player_group_id: null,
        start_date: values.date.toISOString(),
        end_date: new Date(values.date.getTime() + 3600000).toISOString(),
        notes: values.notes,
        players: mappedPlayers,
      });
    }

    emit("success", props.game ? GAME_STATUS.UPDATED : GAME_STATUS.CREATED);
    closeDialog();
  } catch {
    emit("error", props.game ? GAME_STATUS.ERROR.UPDATE : errorSaveGame.value || GAME_STATUS.ERROR.CREATE);
  } finally {
    savingGame.value = false;
  }
})
</script>

<template>
  <v-dialog
      :model-value="modelValue"
      @update:model-value="emit('update:modelValue', $event)"
      max-width="1100px"
      scrollable
      data-testid="game-dialog"
    >

      <v-card class="dialog">
        <!-- loading -->
        <div v-if="loading || error" class="overlay-container">
          <div class="d-flex flex-column justify-center align-center w-100">
            <LoadingRow v-if="loading" class="ma-0"></LoadingRow>

            <v-row v-if="error" class="w-66 flex-grow-0">
              <v-col cols="12">
                <v-alert
                  color="error"
                  :title="errorCount === 1 ? GameDialogText.errors.failedLoadTitleFirst : GameDialogText.errors.failedLoadTitleSecond"
                  class="error-container"
                >
                  <div>
                      <span class="mt-4">{{ errorCount === 1 ? GameDialogText.errors.loadFirstTry : GameDialogText.errors.loadSecondTry }}</span>
                  </div>
                  <template #append>
                    <v-btn
                      color="white"
                      variant="flat"
                      size="small"
                      @click="handleReloadOnError"
                    >
                      {{ errorCount === 1 ? GameDialogText.buttons.retryFirstTry : GameDialogText.buttons.retrySecondTry }}
                    </v-btn>
                  </template>
                </v-alert>
              </v-col>
            </v-row>
          </div>
        </div>

        <div :class="{ 'hidden-on-loading': loading || error }" class="content-wrapper">
          <v-card-item class="mb-4" >
            <v-card-title class="dialog-title">
              <BlockHeading>
                {{ game ? GameDialogText.titleEdit : GameDialogText.title }}
              </BlockHeading>
            </v-card-title>
            <v-card-subtitle>
              <DetailText>
                {{ boardgame.name }}
              </DetailText>
            </v-card-subtitle>
          </v-card-item>
           
          <v-card-text>
            <v-form>
              <v-row>
                <v-col
                  cols="12"
                  md="4"
                >
                  <v-date-input
                    :label="GameDialogText.labels.selectDate"
                    v-model="dateValue"
                    :error-messages="dateError"
                    input-format="dd/mm/yyyy"
                    prepend-icon=""
                    prepend-inner-icon="$calendar"
                    variant="outlined"
                  ></v-date-input>
                </v-col>
                <v-col
                  cols="12"
                  sm="6"
                  md="4"  
                >
                  <v-select
                    chips
                    :label="GameDialogText.labels.selectPlayers"
                    :hint="selectedPlayers.length === 0 ? GameDialogText.hints.selectPlayers : ''"
                    v-model="selectedPlayers"
                    :error-messages="selectedPlayers.length > 0 || submitCount > 0 ? formErrors.players : ''"
                    :items="selectablePlayers"
                    item-title="name"
                    item-value="id"
                    variant="outlined"
                    density="comfortable"
                    multiple
                    persistent-hint
                    return-object
                  >
                  </v-select>
                </v-col>
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-select
                    chips
                    variant="outlined"
                    density="comfortable"
                    v-model="gameWinner"
                    :error-messages="selectedPlayers.length > 0 && (winnerMeta.touched || submitCount > 0) ? winnerError : ''"
                    :disabled="selectedPlayers.length === 0"
                    :label="GameDialogText.labels.selectWinner"
                    :items="selectedPlayers"
                    item-title="name"
                    item-value="id"
                    return-object
                  ></v-select>
                </v-col>
                <v-col
                  cols="12"
                >
                  <v-textarea
                    variant="outlined"
                    v-model="notesValue"
                    :error-messages="notesError"
                    :label="GameDialogText.labels.notes"
                    no-resize
                    max-rows="3"
                  ></v-textarea>
                </v-col>
              </v-row>
            </v-form>
          </v-card-text>
  
          <v-card-actions class="dialog-actions mt-3">
            <AppButton
              class="dialog-button"
              type="submit"
              @click="onSubmit"
              color="primary"
              variant="flat"
              density="default"
              :loading="savingGame"
              :icon="faFloppyDisk"
              :label="GameDialogText.buttons.save"
            />
            <AppButton
              class="dialog-button"
              color="error"
              variant="text"
              density="default"
              @click="closeDialog"
              :label="GameDialogText.buttons.cancel"
            />
          </v-card-actions>
        </div>
      </v-card>
    </v-dialog>
</template>

<style scoped>
.dialog{
  position: relative !important;
  padding: 12px;
  display: flex;
  flex-direction: column;
  min-height: 200px;
}

.content-wrapper {
  transition: opacity 0.3s ease;
}

.dialog-title {
  padding: 16px 24px 0 24px;
}

.dialog-actions {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  padding: 0 24px 16px 24px;
}

.hidden-on-loading {
  visibility: hidden;
  pointer-events: none;
  opacity: 0;
}

.overlay-container {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 100%;
  z-index: 9;
  display: flex;
  align-items: center;
  justify-content: center;
}

@media (max-width: 370px) {
  .dialog-actions {
    flex-direction: column;
    align-items: center;
  }

  .dialog-button {
    width: 100%;
  }
}
</style>