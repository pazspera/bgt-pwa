<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import DisplayTitle from '@/components/atoms/typography/DisplayTitle.vue';
import SectionTitle from '@/components/atoms/typography/SectionTitle.vue';
import BodyText from '@/components/atoms/typography/BodyText.vue';
import AppButton from '@/components/atoms/buttons/AppButton.vue';
import { useDocumentTitle } from '@/composables/useDocumentTitle';
import { useCurrentUser } from '@/composables/useCurrentUser';
import { useAuthStore } from '@/stores/AuthStore';
import { apiClient } from '@/utils/apiClient';
import { ACCOUNT, ACCOUNT_ADMIN } from '@/constants/ui_text/Account';
import { DOCUMENT_TITLES } from '@/constants/documentTitles';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// "Mi cuenta": datos del usuario y la baja de BGT (DELETE /v1/users/me, borrado lógico en la API). Después de la baja
// se cierra la sesión; si vuelve a entrar, la API responde 403 y la app muestra /cuenta-de-baja.
// A los admins (is_admin de /users/me) además les muestra quién se dio de baja (GET /v1/users/deactivated), para pasarle
// la lista a soporte del lab. La API vuelve a chequear que sea admin.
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

type DeactivatedUser = { username: string; name: string; deactivated_at: string };
const deactivatedUsers = ref<DeactivatedUser[] | null>(null);
const deactivatedError = ref("");

async function loadDeactivated() {
  deactivatedError.value = "";
  try {
    const res = await apiClient(`${API_BASE_URL}v1/users/deactivated`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    deactivatedUsers.value = await res.json();
  } catch {
    deactivatedError.value = ACCOUNT_ADMIN.DEACTIVATED_ERROR;
  }
}

watch(() => user.value?.is_admin === true, (isAdmin) => {
  if (isAdmin) loadDeactivated();
}, { immediate: true });

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("es-AR");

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

        <section v-if="user?.is_admin" class="mb-8" data-testid="account-admin-deactivated">
          <SectionTitle>{{ ACCOUNT_ADMIN.DEACTIVATED_TITLE }}</SectionTitle>
          <BodyText>{{ ACCOUNT_ADMIN.DEACTIVATED_TEXT }}</BodyText>
          <p v-if="deactivatedError" class="text-error mt-3" role="alert">{{ deactivatedError }}</p>
          <template v-else-if="deactivatedUsers">
            <p v-if="deactivatedUsers.length === 0" class="mt-3">{{ ACCOUNT_ADMIN.DEACTIVATED_EMPTY }}</p>
            <table v-else class="deactivated mt-3">
              <thead>
                <tr>
                  <th>{{ ACCOUNT_ADMIN.COL_USERNAME }}</th>
                  <th>{{ ACCOUNT_ADMIN.COL_NAME }}</th>
                  <th>{{ ACCOUNT_ADMIN.COL_DATE }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="u in deactivatedUsers" :key="u.username">
                  <td>{{ u.username }}</td>
                  <td>{{ u.name }}</td>
                  <td>{{ formatDate(u.deactivated_at) }}</td>
                </tr>
              </tbody>
            </table>
          </template>
        </section>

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

.deactivated {
  border-collapse: collapse;
}

.deactivated th,
.deactivated td {
  text-align: left;
  padding: 0.25rem 1.5rem 0.25rem 0;
}
</style>
