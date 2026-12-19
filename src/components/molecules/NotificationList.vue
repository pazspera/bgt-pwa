<script setup lang="ts">
import type { AppNotification } from "@/composables/useNotifications";
import { useInstallPrompt } from "@/composables/useInstallPrompt";
import AppButton from "@/components/atoms/buttons/AppButton.vue";
import DetailText from "@/components/atoms/typography/DetailText.vue";
import MinorHeading from "@/components/atoms/typography/MinorHeading.vue";
import { INSTALL_TEXT, NOTIFICATIONS_TEXT } from "@/constants/ui_text/Notifications";

defineProps<{ notifications: AppNotification[] }>();
defineOptions({ name: "NotificationList" });

const emit = defineEmits<{
  "dismiss-install": [],
  // Se tocó una acción que termina con la lista.
  done: [],
}>();

const { installMode, install } = useInstallPrompt();

const handleInstall = async () => {
  await install();
  emit("done");
}
</script>

<template>
  <p v-if="notifications.length === 0" class="empty" data-testid="notifications-empty">{{ NOTIFICATIONS_TEXT.EMPTY }}</p>

  <ul v-else class="list">
    <li v-for="notification in notifications" :key="notification.id" :data-testid="`notification-${notification.type}`">
      <MinorHeading>{{ INSTALL_TEXT.TITLE }}</MinorHeading>
      <DetailText class="d-block mt-1">{{ INSTALL_TEXT.TEXT }}</DetailText>
      <DetailText v-if="installMode === 'steps'" class="d-block mt-2" data-testid="install-steps">{{ INSTALL_TEXT.STEPS }}</DetailText>
      <div class="actions">
        <AppButton
          v-if="installMode === 'button'"
          variant="flat"
          density="default"
          :label="INSTALL_TEXT.INSTALL"
          data-testid="btn-install"
          @click="handleInstall"
        />
        <AppButton
          variant="text"
          density="default"
          :label="INSTALL_TEXT.DISMISS"
          data-testid="btn-dismiss-install"
          @click="emit('dismiss-install')"
        />
      </div>
    </li>
  </ul>
</template>

<style scoped>
.empty {
  padding: 24px 0;
  text-align: center;
}

.list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.actions :deep(.v-btn) {
  height: 44px;
}
</style>
