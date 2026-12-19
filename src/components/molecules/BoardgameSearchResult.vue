<script setup lang="ts">
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { faCheck } from "@fortawesome/free-solid-svg-icons";
import BoardgameThumbnail from "@/components/atoms/BoardgameThumbnail.vue";
import AppButton from "@/components/atoms/buttons/AppButton.vue";
import type { BoardgameSearchResult } from "@/types/domain/collectionsApi";
import { AddBoardgameSheetText } from "@/constants/ui_text/AddBoardgameSheet";

defineProps<{
  game: BoardgameSearchResult;
  inCollection: boolean;
  adding?: boolean;
}>();

defineOptions({ name: "BoardgameSearchResult" });

const emit = defineEmits<{
  add: [game: BoardgameSearchResult];
}>();
</script>

<template>
  <div class="search-result-row" data-testid="boardgame-search-result">
    <BoardgameThumbnail :url="game.thumbnail_url" :name="game.name" :size="56" />

    <div class="result-info">
      <div class="result-name">
        {{ AddBoardgameSheetText.result.nameWithYear(game.name, game.year_published) }}
      </div>
      <v-chip
        v-if="game.is_expansion"
        size="x-small"
        variant="tonal"
        data-testid="expansion-chip"
      >
        {{ AddBoardgameSheetText.result.expansion }}
      </v-chip>
    </div>

    <div class="result-action">
      <span
        v-if="inCollection"
        class="in-collection-mark"
        data-testid="in-collection-mark"
      >
        <FontAwesomeIcon :icon="faCheck" class="me-1" aria-hidden="true" />
        {{ AddBoardgameSheetText.result.inCollection }}
      </span>
      <AppButton
        v-else
        :label="AddBoardgameSheetText.buttons.add"
        color="primary"
        variant="flat"
        density="default"
        :loading="adding"
        :disabled="adding"
        data-testid="btn-add-boardgame"
        @click="emit('add', game)"
      />
    </div>
  </div>
</template>

<style scoped>
/* Filas de al menos 56 px de alto, cómodas con el pulgar */
.search-result-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 72px;
  padding: 8px 0;
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.08);
}

.result-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.result-name {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.in-collection-mark {
  display: inline-flex;
  align-items: center;
  color: rgb(var(--v-theme-success));
  font-size: 0.875rem;
  white-space: nowrap;
}

.result-action :deep(button) {
  min-height: 48px;
}
</style>