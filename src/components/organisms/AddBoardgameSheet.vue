<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { VTextField } from "vuetify/components";
import SubsectionTitle from "@/components/atoms/typography/SubsectionTitle.vue";
import BoardgameSearchResult from "@/components/molecules/BoardgameSearchResult.vue";
import LoadingRow from "@/components/molecules/LoadingRow.vue";
import { useBoardgameSearch } from "@/composables/useBoardgameSearch";
import * as CollectionApiService from "@/api/collectionApiService";
import { AddBoardgameSheetText } from "@/constants/ui_text/AddBoardgameSheet";
import { COLLECTION_STATUS } from "@/constants/ui_feedback/collection";
// El tipo se aliasa: el componente de la fila de resultado se llama igual.
import type { BoardgameSearchResult as SearchResultGame } from "@/types/domain/collectionsApi";

const props = defineProps<{
  modelValue: boolean;
  // Ids de los juegos que ya están en la ludoteca: su fila muestra "En tu ludoteca" en vez de Agregar.
  existingBoardgameIds: string[];
}>();

defineOptions({ name: "AddBoardgameSheet" });

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  added: [game: SearchResultGame];
  // El alta falló con la hoja ya cerrada: el error no se puede mostrar acá.
  "add-failed": [message: string];
}>();

const { query, results, status, errorMessage, trimmedQuery, setQuery } = useBoardgameSearch();

// Juegos agregados durante esta sesión: quedan marcados "En tu ludoteca" aunque la ludoteca
// se refresque recién al cerrar la hoja.
const addedIds = ref<Set<string>>(new Set());
const addingIds = ref<Set<string>>(new Set());
const addError = ref<string | null>(null);

const searchField = ref<InstanceType<typeof VTextField> | null>(null);

const isInCollection = (game: SearchResultGame) =>
  props.existingBoardgameIds.includes(game.id) || addedIds.value.has(game.id);

const noResultsMessage = computed(() => AddBoardgameSheetText.states.noResults(trimmedQuery.value));

const handleAdd = async (game: SearchResultGame) => {
  if (addingIds.value.has(game.id)) return;

  addingIds.value.add(game.id);
  addError.value = null;
  try {
    await CollectionApiService.addBoardgameToPrimary(game.id);
    addedIds.value = new Set([...addedIds.value, game.id]);
    emit("added", game);
  } catch (err) {
    const message = err?.message || COLLECTION_STATUS.BOARDGAME_ADD_ERROR(game.name);
    if (props.modelValue) {
      addError.value = message;
    } else {
      emit("add-failed", message);
    }
  } finally {
    addingIds.value.delete(game.id);
  }
};

const close = () => {
  emit("update:modelValue", false);
};

// El botón atrás de Android: v-bottom-sheet no se liga al historial, así que al abrir se empuja
// una entrada y atrás la consume cerrando la hoja (en vez de cerrar la app).
let closedByPopState = false;

const handlePopState = () => {
  closedByPopState = true;
  close();
};

watch(() => props.modelValue, (open) => {
  if (open) {
    closedByPopState = false;
    setQuery("");
    addError.value = null;
    window.history.pushState({ boardgameSearchSheet: true }, "");
    window.addEventListener("popstate", handlePopState);
    nextTick(() => searchField.value?.focus?.());
  } else {
    window.removeEventListener("popstate", handlePopState);
    if (!closedByPopState) {
      // Saca la entrada que se empujó al abrir (su popstate llega sin listener).
      window.history.back();
    }
  }
});
</script>

<template>
  <v-bottom-sheet
    :model-value="modelValue"
    @update:model-value="emit('update:modelValue', $event)"
    data-testid="add-boardgame-sheet"
  >
    <v-sheet color="surface" class="search-sheet">
      <v-container class="search-sheet-container">
        <div class="sheet-header">
          <SubsectionTitle class="sheet-title">{{ AddBoardgameSheetText.title }}</SubsectionTitle>
          <v-btn
            icon
            variant="text"
            :aria-label="AddBoardgameSheetText.buttons.close"
            data-testid="btn-close-sheet"
            @click="close"
          >
            <FontAwesomeIcon :icon="faXmark" aria-hidden="true" />
          </v-btn>
        </div>

        <v-text-field
          ref="searchField"
          :model-value="query"
          @update:model-value="setQuery"
          :label="AddBoardgameSheetText.search.label"
          type="search"
          inputmode="search"
          enterkeyhint="search"
          autocomplete="off"
          clearable
          autofocus
          hide-details="auto"
          data-testid="boardgame-search-input"
        ></v-text-field>

        <v-alert
          v-if="addError"
          class="mb-2"
          color="error"
          :text="addError"
          data-testid="add-error"
        ></v-alert>

        <div class="results-area" data-testid="search-results-area">
          <p v-if="status === 'idle'" class="state-text" data-testid="search-idle">
            {{ AddBoardgameSheetText.states.minChars }}
          </p>

          <LoadingRow v-else-if="status === 'loading'" data-testid="search-loading" />

          <p v-else-if="status === 'no_results'" class="state-text" data-testid="search-no-results">
            {{ noResultsMessage }}
          </p>

          <p v-else-if="status === 'offline'" class="state-text" data-testid="search-offline">
            {{ AddBoardgameSheetText.states.offline }}
          </p>

          <v-alert
            v-else-if="status === 'error'"
            color="error"
            :text="errorMessage"
            data-testid="search-error"
          ></v-alert>

          <div v-else-if="status === 'success'" class="results-list" data-testid="search-results-list">
            <BoardgameSearchResult
              v-for="game in results"
              :key="game.id"
              :game="game"
              :in-collection="isInCollection(game)"
              :adding="addingIds.has(game.id)"
              @add="handleAdd"
            />
          </div>
        </div>
      </v-container>
    </v-sheet>
  </v-bottom-sheet>
</template>

<style scoped>
/* Casi pantalla completa en el celular. El teclado achica dvh en Chrome de Android gracias a
   interactive-widget=resizes-content (meta viewport de index.html): la lista sigue a la vista. */
.search-sheet {
  height: 85dvh;
  display: flex;
  flex-direction: column;
}

.search-sheet-container {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding-top: 16px;
}

.sheet-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sheet-title {
  margin-top: 0 !important;
  margin-bottom: 16px !important;
}

.results-area {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  margin-top: 8px;
}

.state-text {
  text-align: center;
  color: rgba(var(--v-theme-on-surface), 0.6);
  padding: 24px 16px;
}

@media (min-width: 960px) {
  .search-sheet {
    height: 70vh;
    max-height: 640px;
  }
}
</style>