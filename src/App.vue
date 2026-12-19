<script setup lang="ts">
import BottomNavigation from "@/components/organisms/BottomNavigation.vue";
import NavBar from "@/components/organisms/NavBar.vue";
import { useWindowSize } from "@vueuse/core";
import { useRoute, useRouter } from "vue-router";
import AppSnackbar from "@/components/molecules/AppSnackbar.vue";
import AppUpdateNotice from "@/components/molecules/AppUpdateNotice.vue";
import { onMounted, watch } from "vue";
import { useServerTime } from "@/composables/useServerTime";
import { useCheckDbHealth } from "@/composables/useCheckDbHealth";
import { useAppSnackbar } from "@/composables/useAppSnackbar";
import { useThemeColor } from "@/composables/useThemeColor";
import { refreshUser } from "@/utils/refreshUser";

defineOptions({ name: "App" });

const { width } = useWindowSize();
// Páginas públicas (inicio, sin acceso, callback): sin menú ni navegación.
const route = useRoute();
const router = useRouter();

useThemeColor();

const { timeOffset } = useServerTime();
const { checkHealth, statusMessage } = useCheckDbHealth();
const { isSnackbarVisible, message, color, timeout, hide, error } = useAppSnackbar();

onMounted(async ()=> {
  const healthOk = await checkHealth();
  if(!healthOk) {
    error(statusMessage.value);
  }
})

// Recién con la primera navegación resuelta se sabe si hay sesión: sin ella el router lleva a una página pública.
onMounted(async () => {
  await router.isReady();
  if (!route.meta.public) refreshUser();
})

watch(timeOffset, (newVal)=> {
  console.log(`Cambio en timeOffset: ${newVal}`)
})

</script>

<template>
  <v-app>
    <NavBar v-if="!route.meta.bare" :compact="width <= 768" />
    <v-main>
      <v-container class="container-padding">
        <router-view />
        <AppSnackbar 
          :visible="isSnackbarVisible"
          :message="message"
          :color="color"
          :timeout="timeout"
          @close="hide()"
        />
        <AppUpdateNotice />
      </v-container>
    </v-main>
    <v-footer app v-if="width <= 768 && !route.meta.bare" height="72">
      <BottomNavigation  />
    </v-footer>
  </v-app>
</template>

<style scoped>
#app {
  text-align: center;
  background-color: var(--gray-light);
}

.v-main {
  min-height: calc(100dvh - 72px);
}

.v-footer {
  height: 72px !important;
  padding: 0 !important;
  overflow: hidden;
  display: flex;
  align-items: flex;
  justify-content: flex;
}

</style>
