<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch, type Ref } from "vue";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { faDiceOne, faDiceTwo, faDiceThree, faDiceFour, faDiceFive, faDiceSix, faPlus, faXmark } from "@fortawesome/free-solid-svg-icons";
import type { CollectionsApiResponse } from "../../types/domain/collectionsApi";
import SubsectionTitle from "@/components/atoms/typography/SubsectionTitle.vue";
import MinorHeading from "@/components/atoms/typography/MinorHeading.vue";
import CardHeading from "@/components/atoms/typography/CardHeading.vue";
import DetailText from "@/components/atoms/typography/DetailText.vue";
import AppButton from "@/components/atoms/buttons/AppButton.vue";
import BoardgameThumbnail from "@/components/atoms/BoardgameThumbnail.vue";
import { useSheetBackButton } from "@/composables/useSheetBackButton";
import { GAME_PICKER_TEXT } from "@/constants/ui_text/GamePicker";
import { BOARDGAME_CARD_TEXT } from "@/constants/ui_text/BoardGameCard";
import { getBoardgameComplexity } from "@/utils/boardgame";
import {
  COMPLEXITY_OPTIONS, PLAYER_OPTIONS, TIME_OPTIONS, filterGames, loadFilters, pickGame, saveFilters, type GamePickerFilters,
} from "@/utils/gamePicker";

const props = defineProps<{
  modelValue: boolean,
  games: CollectionsApiResponse[],
}>();

defineOptions({ name: "GamePickerSheet" });

// add-game y detail salen con la hoja ya cerrada.
const emit = defineEmits<{
  "update:modelValue": [value: boolean],
  "add-game": [game: CollectionsApiResponse],
  detail: [game: CollectionsApiResponse],
}>();

const ROLL_MS = 700;
const FACES = [faDiceOne, faDiceTwo, faDiceThree, faDiceFour, faDiceFive, faDiceSix];

const filters = reactive<GamePickerFilters>(loadFilters());
watch(filters, saveFilters);

const filterGroups = [
  { key: "players", title: GAME_PICKER_TEXT.PLAYERS, options: PLAYER_OPTIONS, label: GAME_PICKER_TEXT.PLAYERS_OPTION },
  { key: "maxTime", title: GAME_PICKER_TEXT.TIME, options: TIME_OPTIONS, label: GAME_PICKER_TEXT.TIME_OPTION },
  { key: "complexity", title: GAME_PICKER_TEXT.COMPLEXITY, options: COMPLEXITY_OPTIONS, label: GAME_PICKER_TEXT.COMPLEXITY_OPTION },
] as { key: keyof GamePickerFilters, title: string, options: any[], label: (option: any) => string }[];

// Tocar la opción elegida la saca.
const toggle = (key: keyof GamePickerFilters, option: any) => {
  (filters as any)[key] = filters[key] === option ? null : option;
}

const available = computed(() => filterGames(props.games, filters));

const result: Ref<CollectionsApiResponse | null> = ref(null);
const shown: string[] = [];
const face = ref(4);
const rolling = ref(false);
let faceTimer: ReturnType<typeof setInterval> | undefined;
let rollTimer: ReturnType<typeof setTimeout> | undefined;

const stopRolling = () => {
  clearInterval(faceTimer);
  clearTimeout(rollTimer);
  rolling.value = false;
}
onBeforeUnmount(stopRolling);

const roll = () => {
  if (rolling.value) return;

  const finish = () => {
    stopRolling();
    result.value = pickGame(available.value.candidates, shown);
  };
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    finish();
    return;
  }

  rolling.value = true;
  faceTimer = setInterval(() => {
    // siempre una cara distinta
    face.value = (face.value + 1 + Math.floor(Math.random() * (FACES.length - 1))) % FACES.length;
  }, 90);
  rollTimer = setTimeout(finish, ROLL_MS);
}

const diceLabel = computed(() => {
  const { length } = available.value.candidates;
  if (rolling.value) return GAME_PICKER_TEXT.ROLLING;
  if (length === 0) return GAME_PICKER_TEXT.NO_GAMES;
  return result.value && length > 1 ? GAME_PICKER_TEXT.ROLL_AGAIN : GAME_PICKER_TEXT.ROLL(length);
});
// Con un solo juego posible ya en pantalla no hay otro para sortear.
const canRoll = computed(() => available.value.candidates.length > (result.value ? 1 : 0));

watch(() => props.modelValue, (open) => {
  stopRolling();
  if (open) result.value = null;
});

const close = () => emit("update:modelValue", false);
const { closeThen } = useSheetBackButton(() => props.modelValue, close);
</script>

<template>
  <v-bottom-sheet
    :model-value="modelValue"
    @update:model-value="emit('update:modelValue', $event)"
    data-testid="game-picker-sheet"
  >
    <v-sheet color="surface" class="picker-sheet">
      <div class="sheet-header">
        <SubsectionTitle class="sheet-title">{{ result ? GAME_PICKER_TEXT.RESULT_TITLE : GAME_PICKER_TEXT.TITLE }}</SubsectionTitle>
        <v-btn icon variant="text" :aria-label="GAME_PICKER_TEXT.CLOSE" data-testid="btn-close-picker" @click="close">
          <FontAwesomeIcon :icon="faXmark" aria-hidden="true" />
        </v-btn>
      </div>

      <div class="sheet-body" aria-live="polite">
        <div v-if="result" data-testid="picker-result">
          <BoardgameThumbnail :url="result.image_url || result.thumbnail_url" :name="result.name" fluid :height="120" />
          <CardHeading class="d-block mt-3">{{ result.name }}</CardHeading>
          <DetailText v-if="result.min_players && result.max_players" class="d-block">
            {{ BOARDGAME_CARD_TEXT.MIN_MAX_PLAYERS(result.min_players, result.max_players) }}
          </DetailText>
          <DetailText v-if="result.playing_time" class="d-block">{{ BOARDGAME_CARD_TEXT.PLAYING_TIME(result.playing_time) }}</DetailText>
          <DetailText v-if="result.complexity" class="d-block">{{ getBoardgameComplexity(result.complexity) }}</DetailText>

          <div class="result-actions">
            <AppButton
              variant="flat"
              density="default"
              :icon="faPlus"
              :label="GAME_PICKER_TEXT.ADD_GAME"
              data-testid="picker-add-game"
              @click="closeThen(() => emit('add-game', result))"
            />
            <AppButton
              variant="text"
              density="default"
              :label="GAME_PICKER_TEXT.DETAIL"
              data-testid="picker-detail"
              @click="closeThen(() => emit('detail', result))"
            />
            <AppButton
              variant="text"
              density="default"
              :label="GAME_PICKER_TEXT.CHANGE_FILTERS"
              data-testid="picker-change-filters"
              @click="stopRolling(); result = null"
            />
          </div>
        </div>

        <template v-else>
          <div v-for="{ key, title, options, label } in filterGroups" :key="key" role="group" :aria-label="title" class="filter-group">
            <MinorHeading>{{ title }}</MinorHeading>
            <div class="filter-options">
              <v-btn
                v-for="option in options"
                :key="option"
                class="filter-option"
                color="primary"
                :variant="filters[key] === option ? 'flat' : 'outlined'"
                :aria-pressed="filters[key] === option"
                :data-testid="`filter-${key}-${option}`"
                @click="toggle(key, option)"
              >{{ label(option) }}</v-btn>
            </div>
          </div>
          <DetailText v-if="available.missingData > 0" class="d-block mt-3" data-testid="picker-missing-data">
            {{ GAME_PICKER_TEXT.MISSING_DATA(available.missingData) }}
          </DetailText>
        </template>
      </div>

      <button type="button" class="dice-button" :disabled="!canRoll" data-testid="btn-roll" @click="roll">
        <FontAwesomeIcon :icon="FACES[face]" class="dice" :class="{ rolling }" aria-hidden="true" />
        <span data-testid="dice-label">{{ diceLabel }}</span>
      </button>
    </v-sheet>
  </v-bottom-sheet>
</template>

<style scoped>
/* El dado queda siempre a la vista, al alcance del pulgar: si no entra todo, se desplaza lo del medio. */
.picker-sheet {
  display: flex;
  flex-direction: column;
  max-height: 85dvh;
  padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
}

.sheet-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sheet-title {
  margin: 0 !important;
}

.sheet-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.filter-group {
  margin-top: 12px;
}

.filter-options,
.result-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.filter-option {
  min-width: 44px;
  height: 44px;
  padding: 0 14px;
  text-transform: none;
}

.result-actions :deep(.v-btn) {
  height: 44px;
}

.dice-button {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  align-self: center;
  margin-top: 16px;
  padding: 4px 24px;
  color: rgb(var(--v-theme-on-surface));
}

.dice-button:disabled {
  opacity: 0.5;
}

.dice-button:focus-visible {
  outline: 2px solid currentColor;
  border-radius: 8px;
}

.dice {
  font-size: 64px;
  color: rgb(var(--v-theme-primary));
}

.dice.rolling {
  animation: roll 0.7s ease-out;
}

@keyframes roll {
  0% { transform: translateY(0) rotate(0); }
  35% { transform: translateY(-18px) rotate(220deg); }
  65% { transform: translateY(0) rotate(480deg); }
  80% { transform: translateY(-6px) rotate(620deg); }
  100% { transform: translateY(0) rotate(720deg); }
}

@media (min-width: 600px) {
  .picker-sheet {
    width: 100%;
    max-width: 560px;
    margin: 0 auto;
  }
}
</style>
