<script setup lang="ts">
import DisplayTitle from '@/components/atoms/typography/DisplayTitle.vue';
import LeadText from '@/components/atoms/typography/LeadText.vue';
import AppButton from '@/components/atoms/buttons/AppButton.vue';
import { useDocumentTitle } from '@/composables/useDocumentTitle';
import { ACCESS_DENIED } from '@/constants/ui_text/Access';
import { DOCUMENT_TITLES } from '@/constants/documentTitles';
import { logout } from '@/utils/auth';

// Authelia autenticó al usuario pero no le dio token para BGT (no está en app-bgt-user-<entorno>): llega acá desde
// /callback?error=access_denied. Sin menú (no hay token: la app no puede mostrar nada).
defineOptions({ name: "AccessDeniedView" });

useDocumentTitle(DOCUMENT_TITLES.ACCESS_DENIED);

// "Solicitar acceso" queda deshabilitado hasta que exista el pedido de acceso (infra/docs/acceso-y-alta.md).
const requestEnabled = false;
</script>

<template>
  <v-container class="my-4 my-md-6 my-lg-8">
    <v-row justify="center">
      <v-col cols="12" sm="8" md="6" class="text-center">
        <DisplayTitle>{{ ACCESS_DENIED.TITLE }}</DisplayTitle>
        <div class="mb-6">
          <LeadText>{{ ACCESS_DENIED.TEXT }}</LeadText>
          <LeadText>{{ ACCESS_DENIED.TEXT_REQUEST }}</LeadText>
        </div>
        <div class="d-flex flex-column ga-3">
          <!-- Cierra la sesión de Authelia (no hay token que revocar) y vuelve a la página de inicio -->
          <AppButton
            size="large"
            :label="ACCESS_DENIED.BTN_OTHER_ACCOUNT"
            data-testid="access-denied-other-account"
            @click="logout()"
          />
          <AppButton
            size="large"
            variant="outlined"
            :label="ACCESS_DENIED.BTN_REQUEST"
            :disabled="!requestEnabled"
            data-testid="access-denied-request"
          />
          <p v-if="!requestEnabled" class="text-medium-emphasis text-body-2">{{ ACCESS_DENIED.REQUEST_SOON }}</p>
        </div>
      </v-col>
    </v-row>
  </v-container>
</template>
