<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import DisplayTitle from '@/components/atoms/typography/DisplayTitle.vue';
import SectionTitle from '@/components/atoms/typography/SectionTitle.vue';
import BodyText from '@/components/atoms/typography/BodyText.vue';
import AppButton from '@/components/atoms/buttons/AppButton.vue';
import { useDocumentTitle } from '@/composables/useDocumentTitle';
import { useCurrentUser } from '@/composables/useCurrentUser';
import { useAuthStore } from '@/stores/AuthStore';
import { apiClient } from '@/utils/apiClient';
import { ACCOUNT } from '@/constants/ui_text/Account';
import { DOCUMENT_TITLES } from '@/constants/documentTitles';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// "Mi cuenta": datos del usuario y la baja de BGT (DELETE /v1/users/me, borrado lógico en la API). Después de la baja
// se cierra la sesión; si vuelve a entrar, la API responde 403 y la app muestra /cuenta-de-baja.
defineOptions({ name: "AccountView" });

useDocumentTitle(DOCUMENT_TITLES.ACCOUNT);

const authStore = useAuthStore();
const { user: currentUser, reload } = useCurrentUser();
const user = computed<any>(() => authStore.user ?? currentUser.value);

onMounted(() => {
  if (!user.value) reload();
});

const confirming = ref(false);
const deactivating = ref(false);
const error = ref("");

async function deactivate() {
  deactivating.value = true;
  error.value = "";
  try {
    const res = await apiClient(`${API_BASE_URL}v1/users/me`, { method: "DELETE" });
    if (!res.ok) throw new Error(`status ${res.status}`);
    await authStore.logout();
  } catch {
    error.value = ACCOUNT.ERROR;
  } finally {
    deactivating.value = false;
  }
}
</script>

<template>
  <v-container class="my-4 my-md-6 my-lg-8">
    <v-row justify="center">
      <v-col cols="12" sm="10" md="8" lg="6">
        <DisplayTitle>{{ ACCOUNT.TITLE }}</DisplayTitle>

        <dl v-if="user" class="account-data mb-8" data-testid="account-data">
          <dt>{{ ACCOUNT.USERNAME }}</dt><dd>{{ user.username }}</dd>
          <dt>{{ ACCOUNT.NAME }}</dt><dd>{{ user.name }}</dd>
          <dt>{{ ACCOUNT.EMAIL }}</dt><dd>{{ user.email }}</dd>
        </dl>

        <section class="deactivate">
          <SectionTitle>{{ ACCOUNT.DEACTIVATE_TITLE }}</SectionTitle>
          <BodyText>{{ ACCOUNT.DEACTIVATE_TEXT }}</BodyText>

          <div class="mt-4">
            <AppButton
              v-if="!confirming"
              color="error"
              variant="outlined"
              :label="ACCOUNT.BTN_DEACTIVATE"
              data-testid="account-deactivate"
              @click="confirming = true"
            />
            <div v-else class="d-flex flex-wrap align-center ga-3" data-testid="account-confirm">
              <BodyText>{{ ACCOUNT.CONFIRM_TEXT }}</BodyText>
              <AppButton
                color="error"
                :label="ACCOUNT.BTN_CONFIRM"
                :loading="deactivating"
                :disabled="deactivating"
                data-testid="account-confirm-yes"
                @click="deactivate"
              />
              <AppButton
                variant="text"
                :label="ACCOUNT.BTN_CANCEL"
                :disabled="deactivating"
                data-testid="account-confirm-cancel"
                @click="confirming = false"
              />
            </div>
            <p v-if="error" class="text-error mt-3" role="alert" data-testid="account-error">{{ error }}</p>
          </div>
        </section>
      </v-col>
    </v-row>
  </v-container>
</template>

<style scoped>
.account-data {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.25rem 1.5rem;
}

.account-data dt {
  font-weight: 600;
}
</style>
