<script lang="ts" setup>
import SubsectionTitle from '@/components/atoms/typography/SubsectionTitle.vue';
import AppButton from '@/components/atoms/buttons/AppButton.vue';
import { object, string } from "yup";
import { toTypedSchema } from '@vee-validate/yup';
import { useForm, useField } from 'vee-validate';
import { computed, watch } from "vue";
import { VExpandTransition } from 'vuetify/components';
import { AddPlayerSheetText } from '@/constants/ui_text/AddPlayerSheet';
import UserSearchResults from '@/components/molecules/UserSearchResults.vue';
import { useUserSearch } from '@/composables/useUserSearch';
import type { UserSearchResult } from "../../types/domain/userApi";

const props = withDefaults(defineProps<{
  modelValue: boolean,
  errorMessage?: string,
  // Usuarios de BGT que ya están vinculados a un jugador de la lista.
  linkedUserIds?: string[],
  // La cuenta propia: no se ofrece como jugador.
  currentUserId?: string,
  saving?: boolean,
}>(), { linkedUserIds: () => [] })
defineOptions({ name: "AddPlayerSheet" });

const validationSchema = toTypedSchema(
  object({
    playerName: string()
      .required(AddPlayerSheetText.errors.required)
      .trim()
      .min(3, AddPlayerSheetText.errors.minLength)
  })
)

const emit = defineEmits(["update:modelValue", "playerAdded"]);

const { handleSubmit, resetForm } = useForm({
  validationSchema,
  initialValues: { playerName: "" }
})

const { 
  value: playerNameValue, 
  errorMessage: playerNameError,
  validate
} = useField<string>("playerName");

// El mismo campo sirve para el nombre y para buscar entre los usuarios de BGT ("@" adelante es opcional).
const { results, status, errorMessage: searchError, setQuery } = useUserSearch();
watch(playerNameValue, (name) => setQuery((name ?? "").trim().replace(/^@/, "")));

const otherUsers = computed(() => results.value.filter(user => user.id !== props.currentUserId));
const searchStatus = computed(() => status.value === "success" && !otherUsers.value.length ? "no_results" : status.value);

// Al abrir, siempre vacío: si el alta anterior salió bien, el padre cierra la hoja sin pasar por closeSheet.
watch(() => props.modelValue, (open) => {
  if (open) resetForm();
});

const selectUser = (user: UserSearchResult) => {
  emit("playerAdded", { name: user.name, user_id: user.id });
}

const isPersistent = computed(()=> playerNameValue.value?.length > 0);

const submitForm = handleSubmit(values => {
  emit("playerAdded", { name: values.playerName });
})

const closeSheet = ()=> {
  emit("update:modelValue", false );
  resetForm();
}

defineExpose({
  validatePlayerName: validate
})

</script>

<template>
  <v-bottom-sheet
    :model-value="modelValue"
    @update:model-value="emit('update:modelValue', $event)"
    :persistent="isPersistent"
    data-testid="bottom-sheet"
  >
    <v-sheet color="surface">
      <v-container class="bottom-sheet-container">
        <SubsectionTitle class="title">{{ AddPlayerSheetText.title }}</SubsectionTitle>
        <form @submit.prevent="submitForm">
          <v-text-field 
            v-model="playerNameValue" 
            :label="AddPlayerSheetText.labels.playerName"
            :error-messages="playerNameError" 
            :hint="AddPlayerSheetText.hints.account"
            persistent-hint
            autocomplete="off"
            data-testid="input-player-name"
          ></v-text-field>
          <UserSearchResults
            class="mt-2"
            :status="searchStatus"
            :results="otherUsers"
            :error-message="searchError"
            :linked-user-ids="linkedUserIds"
            :disabled="saving"
            @select="selectUser"
          />
          <div class="sheet-buttons">
            <AppButton
              type="submit" 
              color="primary"
              variant="flat"
              density="default"
              @click="submitForm"
              data-testid="btn-add-player"
              :label="AddPlayerSheetText.buttons.add"
            />
            <AppButton
              variant="text"
              density="default"
              @click="closeSheet" 
              data-testid="btn-cancel"
              :label="AddPlayerSheetText.buttons.cancel"
            />
          </div>
        </form>

        <v-expand-transition>
          <div v-if="errorMessage">
            <v-alert
                color="error"
                :text="errorMessage"
                data-testid="error-message"
              >
            </v-alert>
          </div>
        </v-expand-transition>
      </v-container>
    </v-sheet>
  </v-bottom-sheet>
</template>

<style scoped>
.title {
  margin-top: 0 !important;
  margin-bottom: 16px !important;
}

.sheet-buttons {
  display: flex;
  gap: 8px;
  margin-bottom: 16px; 
  margin-top: 24px;
}

@media(min-width: 960px){
  .container {
    padding: 48px 0;
  }
}
</style>