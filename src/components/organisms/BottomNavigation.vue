<script setup lang="ts">
import { ref } from 'vue';
import { faDice, faUsers, faBoxArchive, faRightFromBracket, faUser, faSun, faMoon, faCog } from "@fortawesome/free-solid-svg-icons";
import { NavButton } from "../../types/navigation";
import BottomNavButton from '@/components/atoms/buttons/BottomNavButton.vue';
import ThemeToggler from '@/components/molecules/ThemeToggler.vue';
import { NAVIGATION_TEXT } from "@/constants/navigationText";
import { useAuthStore } from '@/stores/AuthStore';
import { logout } from '@/utils/auth';
import { useTheme } from 'vuetify/lib/composables/theme';
import { computed } from 'vue';
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

defineOptions({ name: "BottomNavigation" });

const authStore = useAuthStore();
const theme = useTheme();
const isDark = computed(() => theme.global.current.value.dark);

const menuOpen = ref(false);

const toggleTheme = () => {
  theme.change(isDark.value ? "lightTheme" : "darkTheme");
}

async function handleLogout() {
  await logout();
}

const getUserInitial = () => {
  if (authStore.user?.name) return authStore.user.name.charAt(0).toUpperCase();
  if (authStore.user?.username) return authStore.user.username.charAt(0).toUpperCase();
  return "?";
}

const getUserColor = () => {
  // Color basado en el nombre de usuario para consistencia visual
  const name = authStore.user?.name || authStore.user?.username || "";
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 65%, 45%)`;
}

const toggleMenu = () => {
  menuOpen.value = !menuOpen.value;
}

const closeMenu = () => {
  menuOpen.value = false;
}

const handleMenuAction = async (action: string) => {
  closeMenu();
  if (action === 'logout') {
    await logout();
  } else if (action === 'account') {
    // Navegar a mi cuenta
    // router.push({ name: 'Account' });
  }
}

</script>

<template>
  <v-bottom-navigation tag="div" class="bottom-nav" grow role="navigation" aria-label="Navegación móvil">
    <BottomNavButton v-for="button in BottomNav" v-bind="button" :key="button.value" />
    
    <!-- Menú de usuario -->
    <v-menu
      v-model="menuOpen"
      :close-on-content-click="false"
      :nudge-right="12"
      :nudge-bottom="12"
      transition="scale-transition"
      offset-y
    >
      <template v-slot:activator="{ props }">
        <v-btn
          v-bind="props"
          variant="tonal"
          rounded="full"
          size="large"
          class="user-avatar-btn"
          :style="{ backgroundColor: getUserColor() }"
          aria-label="Menú de usuario"
          data-testid="user-menu-btn"
        >
          <span class="user-initial">{{ getUserInitial() }}</span>
        </v-btn>
      </template>

          <v-card class="user-menu" min-width="240">
        <v-card-title class="px-4 py-3">
          <div class="d-flex align-center gap-3">
            <v-avatar size="40" :style="{ backgroundColor: getUserColor() }">
              <span class="text-h6 font-weight-bold">{{ getUserInitial() }}</span>
            </v-avatar>
            <div>
              <div class="text-h6">{{ authStore.user?.name || authStore.user?.username }}</div>
              <div class="text-caption text-body-2">{{ authStore.user?.email }}</div>
            </div>
          </div>
        </v-card-title>
        
        <v-divider></v-divider>

          <v-list nav>
            <v-list-item
              @click="toggleTheme"
              data-testid="menu-theme-toggler"
            >
              <template v-slot:prepend>
                <FontAwesomeIcon :icon="isDark ? faSun : faMoon" class="me-3" style="width: 24px;" />
              </template>
              <v-list-item-title>
                {{ isDark ? 'Modo claro' : 'Modo oscuro' }}
              </v-list-item-title>
            </v-list-item>

            <v-list-item
              to="/mi-cuenta"
              data-testid="menu-account"
            >
              <template v-slot:prepend>
                <FontAwesomeIcon :icon="faUser" class="me-3" style="width: 24px;" />
              </template>
              <v-list-item-title>Mi cuenta</v-list-item-title>
            </v-list-item>

            <v-list-item
              @click="handleLogout"
              data-testid="menu-logout"
            >
              <template v-slot:prepend>
                <FontAwesomeIcon :icon="faRightFromBracket" class="me-3" style="width: 24px; color: var(--v-theme-error);" />
              </template>
              <v-list-item-title class="text-error">Cerrar sesión</v-list-item-title>
            </v-list-item>
          </v-list>
        </v-card>
      </v-menu>

    <!-- ThemeToggler solo para desktop (se oculta en móvil) -->
    <ThemeToggler 
      class="d-none d-md-flex" 
      icon-size="var(--font-size-xl)" 
    />
  </v-bottom-navigation>
</template>

<style scoped>

.bottom-nav {
  height: 72px !important;
  max-width: 100%;
  padding: 0 !important;
  z-index: 1;
  position: static !important;
}

.nav-link {
  margin-bottom: var(--font-size-5xl);
}

</style>
