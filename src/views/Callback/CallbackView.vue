<template>
  <div class="callback-container">
    <p v-if="error">Error: {{ error }}</p>
    <p v-else>Procesando login...</p>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { handleCallback } from '@/utils/auth';
import { useAuthStore } from '@/stores/AuthStore';
import { apiClient } from '@/utils/apiClient';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const router = useRouter();
const error = ref(null);
const authStore = useAuthStore();

onMounted(async () => {
  if (authStore.isAuthenticated) {
    await router.replace('/');
    return;
  }

  // Authelia autenticó pero el usuario no tiene el grupo de BGT: pantalla propia, sin menú.
  if (new URLSearchParams(window.location.search).get('error') === 'access_denied') {
    await router.replace({ name: 'AccessDenied' });
    return;
  }

  try {
    const tokens = await handleCallback();
    // Puede quedar guardado el usuario de una sesión anterior: si /users/me falla, no mostrar sus datos.
    authStore.setUser(null);
    authStore.setTokens(tokens);

    const userRes = await apiClient(`${API_BASE_URL}v1/users/me`, {
      method: "GET",
      headers: { "Accept": "application/json" },
    });
    if (userRes.ok) {
      authStore.setUser(await userRes.json());
    } else if (userRes.status === 403) {
      const text = await userRes.text();
      if (text.includes('Account deactivated')) {
        // Se dio de baja de BGT: no entra (la API no le vuelve a crear la cuenta).
        await router.replace({ name: 'AccountDeactivated' });
        return;
      }
      if (text.includes('No access')) {
        // Sin el grupo de BGT: apiClient ya soltó la sesión y fue a /sin-acceso; no pisar esa navegación.
        return;
      }
    }

    const redirect = sessionStorage.getItem('redirect_after_login') || '/';
    sessionStorage.removeItem('redirect_after_login');
    await router.replace(redirect);
  } catch (e) {
    error.value = e.message;
  }
});
</script>