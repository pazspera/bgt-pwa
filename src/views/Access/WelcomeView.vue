<script setup lang="ts">
import DisplayTitle from '@/components/atoms/typography/DisplayTitle.vue';
import LeadText from '@/components/atoms/typography/LeadText.vue';
import AppButton from '@/components/atoms/buttons/AppButton.vue';
import { useDocumentTitle } from '@/composables/useDocumentTitle';
import { WELCOME } from '@/constants/ui_text/Access';
import { DOCUMENT_TITLES } from '@/constants/documentTitles';
import { login } from '@/utils/auth';

// Página pública de inicio: a quien no tiene sesión el router lo trae acá en vez de mandarlo directo al login, así
// tiene dónde crear la cuenta (el portal de Authelia no tiene registro).
defineOptions({ name: "WelcomeView" });

useDocumentTitle(DOCUMENT_TITLES.WELCOME);

// "Crear cuenta" queda deshabilitado hasta que exista el servicio de alta (verificación con Google + invitaciones).
const signupEnabled = false;
</script>

<template>
  <v-container class="my-4 my-md-6 my-lg-8">
    <v-row justify="center">
      <v-col cols="12" sm="8" md="6" class="text-center">
        <img src="/favicon.ico" alt="" class="welcome-logo mb-4" />
        <DisplayTitle>{{ WELCOME.TITLE }}</DisplayTitle>
        <div class="mb-6">
          <LeadText>{{ WELCOME.TEXT }}</LeadText>
        </div>
        <div class="d-flex flex-column ga-3">
          <AppButton size="large" :label="WELCOME.BTN_LOGIN" data-testid="welcome-login" @click="login()" />
          <AppButton
            size="large"
            variant="outlined"
            :label="WELCOME.BTN_SIGNUP"
            :disabled="!signupEnabled"
            data-testid="welcome-signup"
          />
          <p v-if="!signupEnabled" class="text-medium-emphasis text-body-2" data-testid="welcome-signup-soon">
            {{ WELCOME.SIGNUP_SOON }}
          </p>
        </div>
      </v-col>
    </v-row>
  </v-container>
</template>

<style scoped>
.welcome-logo {
  width: 96px;
  height: 96px;
}
</style>
