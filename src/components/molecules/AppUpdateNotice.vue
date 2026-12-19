<script setup lang="ts">
import { onScopeDispose } from "vue";
import { useRegisterSW } from "virtual:pwa-register/vue";
import { AppUpdateNoticeText } from "@/constants/ui_text/AppUpdateNotice";

// Registra el service worker y avisa cuando hay una versión nueva. No recarga sola: se perdería lo que
// la persona estuviera cargando.
defineOptions({ name: "AppUpdateNotice" });

const CHECK_INTERVAL_MS = 60 * 60 * 1000;

let registration: ServiceWorkerRegistration | undefined;
let lastCheck = Date.now();

const { needRefresh, updateServiceWorker } = useRegisterSW({
  onRegisteredSW(_url, newRegistration) {
    registration = newRegistration;
  },
});

// La app instalada puede quedar abierta días: al volver a ella se busca una versión nueva (una vez por hora).
const checkForUpdate = () => {
  if (document.visibilityState !== "visible" || !registration) return;
  if (Date.now() - lastCheck < CHECK_INTERVAL_MS) return;
  lastCheck = Date.now();
  // Sin conexión falla: se vuelve a intentar la próxima vez.
  registration.update().catch(() => {});
};

document.addEventListener("visibilitychange", checkForUpdate);
onScopeDispose(() => document.removeEventListener("visibilitychange", checkForUpdate));
</script>

<template>
  <!-- Arriba: abajo salen los avisos de las pantallas. close-on-back: ver AppSnackbar. -->
  <v-snackbar
    v-if="needRefresh"
    :model-value="true"
    :timeout="-1"
    :close-on-back="false"
    location="top center"
    color="primary"
    data-testid="app-update-notice"
  >
    {{ AppUpdateNoticeText.MESSAGE }}

    <template v-slot:actions>
      <v-btn variant="text" data-testid="app-update-later" @click="needRefresh = false">
        {{ AppUpdateNoticeText.BTN_LATER }}
      </v-btn>
      <v-btn variant="text" data-testid="app-update-now" @click="updateServiceWorker()">
        {{ AppUpdateNoticeText.BTN_UPDATE }}
      </v-btn>
    </template>
  </v-snackbar>
</template>
