<script setup lang="ts">
import type { UserSearchResult } from "../../types/domain/userApi";
import type { SearchStatus } from "../../composables/useDebouncedSearch";
import { findInitials } from "@/utils/generalUtils";
import { USER_SEARCH_TEXT } from "@/constants/ui_text/UserSearchResults";

// Usuarios de BGT encontrados, para vincular uno a un jugador. Los que ya están en la lista no se pueden elegir.
defineOptions({ name: "UserSearchResults" });

defineProps<{
  status: SearchStatus,
  results: UserSearchResult[],
  linkedUserIds: string[],
  errorMessage?: string | null,
  disabled?: boolean,
}>();

defineEmits<{ select: [user: UserSearchResult] }>();
</script>

<template>
  <div v-if="status !== 'idle'" class="user-results" aria-live="polite" data-testid="user-search-results">
    <p v-if="status === 'loading'" class="state-text">{{ USER_SEARCH_TEXT.SEARCHING }}</p>
    <p v-else-if="status === 'no_results'" class="state-text">{{ USER_SEARCH_TEXT.NO_RESULTS }}</p>
    <p v-else-if="status === 'offline'" class="state-text">{{ USER_SEARCH_TEXT.OFFLINE }}</p>
    <p v-else-if="status === 'error'" class="state-text text-error">{{ errorMessage }}</p>
    <ul v-else class="user-list" :aria-label="USER_SEARCH_TEXT.LIST_LABEL">
      <li v-for="user in results" :key="user.id">
        <button
          type="button"
          class="user-row"
          :disabled="disabled || linkedUserIds.includes(user.id)"
          data-testid="user-search-result"
          @click="$emit('select', user)"
        >
          <span class="user-initials" aria-hidden="true">{{ findInitials(user.name) }}</span>
          <span class="user-text">
            <span class="user-name">{{ user.name }}</span>
            <span class="user-detail">
              @{{ user.username }}<template v-if="linkedUserIds.includes(user.id)"> · {{ USER_SEARCH_TEXT.ALREADY_LINKED }}</template>
            </span>
          </span>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
/* Con el teclado abierto queda poco lugar: la lista scrollea y los botones siguen a la vista. */
.user-results {
  max-height: 30dvh;
  overflow-y: auto;
}

.user-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.user-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 52px;
  padding: 6px 8px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.user-row:hover:not(:disabled),
.user-row:focus-visible {
  background: rgba(var(--v-theme-on-surface), 0.08);
}

.user-row:disabled {
  opacity: 0.6;
  cursor: default;
}

.user-initials {
  flex: none;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
}

.user-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow-wrap: anywhere;
}

.user-name {
  font-weight: 600;
}

.user-detail,
.state-text {
  font-size: var(--font-size-sm);
  opacity: 0.8;
}

.state-text {
  margin: 0;
  padding: 8px;
}
</style>
