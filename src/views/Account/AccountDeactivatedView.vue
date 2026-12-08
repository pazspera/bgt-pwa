<script setup lang="ts">
import DisplayTitle from '@/components/atoms/typography/DisplayTitle.vue';
import LeadText from '@/components/atoms/typography/LeadText.vue';
import AppButton from '@/components/atoms/buttons/AppButton.vue';
import { useDocumentTitle } from '@/composables/useDocumentTitle';
import { useAuthStore } from '@/stores/AuthStore';
import { ACCOUNT_DEACTIVATED } from '@/constants/ui_text/Account';
import { DOCUMENT_TITLES } from '@/constants/documentTitles';

// La cuenta se dio de baja de BGT: la API responde 403 "Account deactivated" y /callback trae acá. Sin menú.
defineOptions({ name: "AccountDeactivatedView" });

useDocumentTitle(DOCUMENT_TITLES.ACCOUNT_DEACTIVATED);

const authStore = useAuthStore();
</script>

<template>
  <v-container class="my-4 my-md-6 my-lg-8">
    <v-row justify="center">
      <v-col cols="12" sm="8" md="6" class="text-center">
        <DisplayTitle>{{ ACCOUNT_DEACTIVATED.TITLE }}</DisplayTitle>
        <div class="mb-6">
          <LeadText>{{ ACCOUNT_DEACTIVATED.TEXT }}</LeadText>
          <LeadText>{{ ACCOUNT_DEACTIVATED.TEXT_HELP }}</LeadText>
        </div>
        <!-- Revoca el refresh token, cierra la sesión de Authelia y vuelve a la página de inicio -->
        <AppButton
          size="large"
          :label="ACCOUNT_DEACTIVATED.BTN_OTHER_ACCOUNT"
          data-testid="account-deactivated-other-account"
          @click="authStore.logout()"
        />
      </v-col>
    </v-row>
  </v-container>
</template>
