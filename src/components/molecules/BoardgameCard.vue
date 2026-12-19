<script setup lang="ts">
import { CollectionsApiResponse } from '../../types/domain/collectionsApi';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import { faPlus, faUserGroup, faClock } from "@fortawesome/free-solid-svg-icons";
import CardHeading from '@/components/atoms/typography/CardHeading.vue';
import AppButton from '@/components/atoms/buttons/AppButton.vue';
import { BUTTONS_TEXT } from '@/constants/buttonsText';
import DetailText from '../atoms/typography/DetailText.vue';
import { BOARDGAME_CARD_TEXT } from '@/constants/ui_text/BoardGameCard';
import { getBoardgameComplexity } from '@/utils/boardgame';
import CardInfo from '../atoms/typography/CardInfo.vue';
import BoardgameThumbnail from '@/components/atoms/BoardgameThumbnail.vue';

const props = defineProps<{
  boardgame: CollectionsApiResponse
}>();

defineOptions({ name: "BoardgamesCard" });

const emit = defineEmits<{
  "add-game": [ boardgame: CollectionsApiResponse ],
}>();

</script>

<template>
  <v-card
    data-testid="boardgame-card"
    class="boardgame-card"
    variant="elevated"
    hover
  >

    <BoardgameThumbnail
      class="mb-3"
      :url="boardgame.image_url || boardgame.thumbnail_url"
      :name="boardgame.name"
      fluid
      :height="120"
    />

    <div>
      <v-card-title class="ps-2">
        <CardHeading class="mb-n1">
          <!-- El link cubre toda la tarjeta (ver .card-link); el botón queda por encima -->
          <router-link
            :to="{ name: 'BoardgameDetail', params: { id: boardgame.id } }"
            class="card-link"
            data-testid="boardgame-detail-link"
          >{{ boardgame.name }}</router-link>
        </CardHeading>
      </v-card-title>

      <v-card-subtitle class="ps-2">
        <DetailText>{{ boardgame.description }}</DetailText>
      </v-card-subtitle>
    </div>

    <div class="ps-2 pt-3 pb-2 boardgame-card-info">
      <div v-if="boardgame.min_players != null && boardgame.max_players != null" class="mb-1" data-testid="boardgame-players">
        <FontAwesomeIcon :icon="faUserGroup" class="me-1" />
        <CardInfo>{{ BOARDGAME_CARD_TEXT.MIN_MAX_PLAYERS(boardgame.min_players, boardgame.max_players) }}</CardInfo>
      </div>
      <div v-if="boardgame.playing_time != null" class="playtime-item" data-testid="boardgame-playtime">
        <FontAwesomeIcon :icon="faClock" class="me-1" />
        <CardInfo>{{ BOARDGAME_CARD_TEXT.PLAYING_TIME(boardgame.playing_time) }}</CardInfo>
      </div>
    </div>

    <div v-if="boardgame.complexity != null" class="ps-2 pb-3" data-testid="boardgame-complexity">
      <v-chip>
        <CardInfo>{{ getBoardgameComplexity(boardgame.complexity) }}</CardInfo>
      </v-chip>
    </div>

    <v-card-actions>
      <AppButton
        color="primary"
        variant="flat"
        :label="BUTTONS_TEXT.ADD_GAME"
        density="default"
        :icon="faPlus"
        class="card-action"
        @click="emit('add-game', boardgame)"
      >
      </AppButton>
    </v-card-actions>

  </v-card>
</template>

<style scoped>
.boardgame-card {
  display: flex;
  flex-direction: column;
  align-items: self-start;
  padding: 12px;
}

.card-link {
  color: inherit;
  text-decoration: none;
}

/* Tocar cualquier parte de la tarjeta abre el detalle */
.card-link::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
}

.card-link:focus-visible::after {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}

.card-action {
  position: relative;
  z-index: 2;
}

.boardgame-card-info {
  display: flex;
  flex-direction: column;
}



@media (min-width: 750px) {
  .boardgame-card-info {
    flex-direction: row;
  }

  .playtime-item {
    margin-left: 16px;
  }
}

@media (min-width: 1146px) {
  .playtime-item {
    margin-left: 24px;
  }
}

:deep(.v-card--hover) {
  cursor: default;
}

</style>