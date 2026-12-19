<script setup lang="ts">
import { ref, watch } from "vue";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { faBell, faXmark } from "@fortawesome/free-solid-svg-icons";
import NotificationList from "@/components/molecules/NotificationList.vue";
import SubsectionTitle from "@/components/atoms/typography/SubsectionTitle.vue";
import { useNotifications } from "@/composables/useNotifications";
import { useSheetBackButton } from "@/composables/useSheetBackButton";
import { NOTIFICATIONS_TEXT } from "@/constants/ui_text/Notifications";

// Campana de la barra de arriba. compact (celular): la lista se abre en una hoja desde abajo; si no, en un menú.
const props = defineProps<{ compact?: boolean }>();
defineOptions({ name: "NotificationBell" });

const { notifications, hasUnread, markAllRead, dismissInstall } = useNotifications();

const open = ref(false);
const close = () => { open.value = false; }

watch(open, (isOpen) => {
  if (isOpen) markAllRead();
});
// Al girar el teléfono cambia de hoja a menú: se cierra para no dejar el historial a medias.
watch(() => props.compact, close, { flush: "sync" });
useSheetBackButton(() => open.value && props.compact, close);
</script>

<template>
  <v-menu v-model="open" :disabled="compact" :close-on-content-click="false" location="bottom end">
    <template v-slot:activator="{ props: activator }">
      <v-btn
        v-bind="compact ? {} : activator"
        icon
        variant="text"
        :aria-label="hasUnread ? NOTIFICATIONS_TEXT.OPEN_UNREAD : NOTIFICATIONS_TEXT.OPEN"
        data-testid="notifications-btn"
        @click="compact && (open = true)"
      >
        <span class="bell">
          <FontAwesomeIcon :icon="faBell" aria-hidden="true" />
          <span v-if="hasUnread" class="unread" data-testid="notifications-unread"></span>
        </span>
      </v-btn>
    </template>

    <v-card v-if="!compact" width="360" class="pa-4" data-testid="notifications-menu">
      <SubsectionTitle class="title mb-3">{{ NOTIFICATIONS_TEXT.TITLE }}</SubsectionTitle>
      <NotificationList :notifications="notifications" @dismiss-install="dismissInstall" @done="close" />
    </v-card>
  </v-menu>

  <v-bottom-sheet v-if="compact" v-model="open">
    <v-sheet color="surface" class="sheet" data-testid="notifications-sheet">
      <div class="header">
        <SubsectionTitle class="title">{{ NOTIFICATIONS_TEXT.TITLE }}</SubsectionTitle>
        <v-btn icon variant="text" :aria-label="NOTIFICATIONS_TEXT.CLOSE" data-testid="btn-close-notifications" @click="close">
          <FontAwesomeIcon :icon="faXmark" aria-hidden="true" />
        </v-btn>
      </div>
      <NotificationList :notifications="notifications" @dismiss-install="dismissInstall" @done="close" />
    </v-sheet>
  </v-bottom-sheet>
</template>

<style scoped>
.bell {
  position: relative;
  font-size: 20px;
  line-height: 1;
}

.unread {
  position: absolute;
  top: -3px;
  right: -4px;
  width: 11px;
  height: 11px;
  border: 2px solid rgb(var(--v-theme-surface));
  border-radius: 50%;
  background: rgb(var(--v-theme-secondary));
}

.sheet {
  max-height: 85dvh;
  overflow-y: auto;
  padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.title {
  margin-top: 0 !important;
  margin-bottom: 0;
}
</style>
