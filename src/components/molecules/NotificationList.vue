<script setup lang="ts">
import { ref } from "vue";
import type { AppNotification, NotificationAction } from "@/composables/useNotifications";
import AppButton from "@/components/atoms/buttons/AppButton.vue";
import DetailText from "@/components/atoms/typography/DetailText.vue";
import MinorHeading from "@/components/atoms/typography/MinorHeading.vue";
import { NOTIFICATIONS_TEXT } from "@/constants/ui_text/Notifications";

defineProps<{ notifications: AppNotification[] }>();
defineOptions({ name: "NotificationList" });

const emit = defineEmits<{
  // Se tocó una acción que termina con la lista.
  done: [],
}>();

const running = ref<string | null>(null);

const runAction = async (action: NotificationAction) => {
  if (running.value) return;

  running.value = action.id;
  try {
    await action.run();
  } finally {
    running.value = null;
  }
  if (action.closes) emit("done");
}
</script>

<template>
  <p v-if="notifications.length === 0" class="empty" data-testid="notifications-empty">{{ NOTIFICATIONS_TEXT.EMPTY }}</p>

  <ul v-else class="list">
    <li v-for="{ id, type, title, text, actions } in notifications" :key="id" class="item" :data-testid="`notification-${type}`">
      <MinorHeading>{{ title }}</MinorHeading>
      <DetailText class="d-block mt-1">{{ text }}</DetailText>
      <div class="actions">
        <AppButton
          v-for="action in actions"
          :key="action.id"
          :variant="action.primary ? 'flat' : 'text'"
          density="default"
          :label="action.label"
          :loading="running === action.id"
          :data-testid="`btn-${action.id}`"
          @click="runAction(action)"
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

.item + .item {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.2);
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
