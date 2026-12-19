<script setup lang="ts">
import { ref, computed } from 'vue';
import { faRightFromBracket, faUser, faSun, faMoon, faDownload } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { useTheme } from 'vuetify/lib/composables/theme';
import { useAuthStore } from '@/stores/AuthStore';
import { logout } from '@/utils/auth';
import { useInstallPrompt } from '@/composables/useInstallPrompt';
import { INSTALL_TEXT } from '@/constants/ui_text/Notifications';
import { USER_MENU } from '@/constants/ui_text/UserMenu';

// Avatar con el menú de la cuenta (tema, Mi cuenta, Cerrar sesión). Va en la barra de arriba, en todos los tamaños.
defineOptions({ name: "UserMenu" });

const authStore = useAuthStore();
const theme = useTheme();
const isDark = computed(() => theme.global.current.value.dark);

const menuOpen = ref(false);

const { installMode, install } = useInstallPrompt();

const handleInstall = () => {
  menuOpen.value = false;
  install();
}

const toggleTheme = () => {
  theme.change(isDark.value ? "lightTheme" : "darkTheme");
}

async function handleLogout() {
  menuOpen.value = false;
  await logout();
}

const displayName = computed<string>(() => authStore.user?.name || authStore.user?.username || "");
const initial = computed(() => displayName.value.charAt(0).toUpperCase() || "?");

// Color según el nombre: cada usuario tiene siempre el mismo.
const avatarColor = computed(() => {
  const name = displayName.value;
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return `hsl(${Math.abs(hash) % 360}, 65%, 45%)`;
});
</script>

<template>
  <v-menu v-model="menuOpen" :close-on-content-click="false" location="bottom end">
    <template v-slot:activator="{ props }">
      <v-btn
        v-bind="props"
        icon
        variant="text"
        :aria-label="USER_MENU.LABEL"
        data-testid="user-menu-btn"
      >
        <v-avatar size="32" :style="{ backgroundColor: avatarColor }" data-testid="user-avatar-circle">
          <span class="avatar-initial text-subtitle-2 font-weight-bold">{{ initial }}</span>
        </v-avatar>
      </v-btn>
    </template>

    <v-card min-width="240">
      <div class="d-flex align-center ga-3 px-4 py-3">
        <v-avatar size="40" :style="{ backgroundColor: avatarColor }">
          <span class="avatar-initial text-h6 font-weight-bold">{{ initial }}</span>
        </v-avatar>
        <div>
          <div class="text-h6">{{ displayName }}</div>
          <div class="text-caption">{{ authStore.user?.email }}</div>
        </div>
      </div>

      <v-divider></v-divider>

      <v-list nav>
        <!-- El tema no cierra el menú: se ve el cambio y se puede volver atrás. -->
        <v-list-item @click="toggleTheme" data-testid="menu-theme-toggler">
          <template v-slot:prepend>
            <FontAwesomeIcon :icon="isDark ? faSun : faMoon" class="menu-icon me-3" />
          </template>
          <v-list-item-title>{{ isDark ? USER_MENU.LIGHT_THEME : USER_MENU.DARK_THEME }}</v-list-item-title>
        </v-list-item>

        <v-list-item :to="{ name: 'Account' }" @click="menuOpen = false" data-testid="menu-account">
          <template v-slot:prepend>
            <FontAwesomeIcon :icon="faUser" class="menu-icon me-3" />
          </template>
          <v-list-item-title>{{ USER_MENU.ACCOUNT }}</v-list-item-title>
        </v-list-item>

        <!-- En iPhone no se puede abrir el instalador: solo los pasos. -->
        <v-list-item
          v-if="installMode"
          v-bind="installMode === 'button' ? { onClick: handleInstall } : {}"
          data-testid="menu-install"
        >
          <template v-slot:prepend>
            <FontAwesomeIcon :icon="faDownload" class="menu-icon me-3" />
          </template>
          <v-list-item-title>{{ INSTALL_TEXT.MENU }}</v-list-item-title>
          <div v-if="installMode === 'steps'" class="text-caption">{{ INSTALL_TEXT.STEPS }}</div>
        </v-list-item>

        <v-list-item @click="handleLogout" class="text-error" data-testid="menu-logout">
          <template v-slot:prepend>
            <FontAwesomeIcon :icon="faRightFromBracket" class="menu-icon me-3" />
          </template>
          <v-list-item-title>{{ USER_MENU.LOGOUT }}</v-list-item-title>
        </v-list-item>
      </v-list>
    </v-card>
  </v-menu>
</template>

<style scoped>
.avatar-initial {
  color: var(--white);
}

.menu-icon {
  width: 24px;
}
</style>
