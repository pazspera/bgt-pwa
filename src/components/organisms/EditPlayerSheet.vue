<script lang="ts" setup>
import SubsectionTitle from '@/components/atoms/typography/SubsectionTitle.vue';
import AppButton from '@/components/atoms/buttons/AppButton.vue';
import { object, string } from "yup";
import { toTypedSchema } from '@vee-validate/yup';
import { useForm, useField } from 'vee-validate';
import { ref, computed, watch } from "vue";
import { VExpandTransition } from 'vuetify/components';
import { EditPlayerSheetText } from '@/constants/ui_text/EditPlayerSheet';
import { PlayerApiResponse } from "../../types/domain/playerApi"
import type { UserSearchResult } from "../../types/domain/userApi";
import MinorHeading from '@/components/atoms/typography/MinorHeading.vue';
import UserSearchResults from '@/components/molecules/UserSearchResults.vue';
import { useUserSearch } from '@/composables/useUserSearch';

const props = withDefaults(defineProps<{
  modelValue: boolean,
  errorMessage?: string,
  player: PlayerApiResponse | null,
  // Usuarios de BGT que ya están vinculados a un jugador de la lista.
  linkedUserIds?: string[],
  linking?: boolean,
}>(), { linkedUserIds: () => [] });
defineOptions({ name: "EditPlayerSheet" });

const validationSchema = toTypedSchema(
  object({
    playerName: string()
      .required(EditPlayerSheetText.errors.required)
      .trim()
      .min(3, EditPlayerSheetText.errors.minLength)
  })
)

const emit = defineEmits(["update:modelValue", "playerUpdated", "linkUser", "unlinkUser"]);

const { handleSubmit, resetForm } = useForm({
  validationSchema,
  initialValues: { playerName: "" }
})

const { 
  value: playerNameValue, 
  errorMessage: playerNameError,
  validate
} = useField<string>("playerName");

const { query: userQuery, results, status, errorMessage: searchError, setQuery } = useUserSearch();
const isSearchingUser = ref(false);

// Se mira el id y no el objeto: al vincular, el padre lo reemplaza y no hay que pisar un nombre a medio editar. Y se mira
// si está abierta: al reabrir el mismo jugador, el campo había quedado vacío.
watch([() => props.player?.id, () => props.modelValue], ([id, open]) => {
  isSearchingUser.value = false;
  setQuery("");
  if (id && open) {
    playerNameValue.value = props.player.name;
  } else {
    resetForm();
  }
}, { immediate: true });

// Vinculado o desvinculado: se cierra el buscador.
watch(() => props.player?.user_id, () => {
  isSearchingUser.value = false;
  setQuery("");
});

const accountText = computed(() => {
  if (!props.player?.is_registered) return EditPlayerSheetText.account.none;
  return props.player.username
    ? EditPlayerSheetText.account.linked(props.player.username)
    : EditPlayerSheetText.account.linkedInactive;
});

const selectUser = (user: UserSearchResult) => {
  emit("linkUser", { id: props.player.id, user });
}

const unlinkUser = () => {
  emit("unlinkUser", { id: props.player.id });
}

const isPersistent = computed(()=> playerNameValue.value?.length > 0);

const submitForm = handleSubmit(values => {
  if (!props.player) return;

  emit("playerUpdated", { 
    id: props.player.id,
    name: { name: values.playerName.trim() }
  });
})

const closeSheet = ()=> {
  emit("update:modelValue", false );
  resetForm();
}

const isNameChanged = computed(()=> {
  if(!props.player) return false;
  return playerNameValue.value.trim() !== props.player.name;
})

const canSubmit = computed(()=> {
  return isNameChanged.value && !playerNameError.value && playerNameValue.value.length >= 3;
})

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
        <SubsectionTitle class="title">{{ EditPlayerSheetText.title }}</SubsectionTitle>
        <form @submit.prevent="submitForm">
          <v-text-field 
            v-model="playerNameValue" 
            :label="EditPlayerSheetText.labels.playerName"
            :error-messages="playerNameError" 
            data-testid="input-player-name"
          ></v-text-field>
          <div class="sheet-buttons">
            <AppButton
              type="submit" 
              color="primary"
              @click="submitForm"
              variant="flat"
              density="default"
              :disabled="!isNameChanged"
              :label="EditPlayerSheetText.buttons.save"
              data-testid="btn-add-player"
            />
            <AppButton
              variant="text"
              density="default"
              @click="closeSheet" 
              data-testid="btn-cancel"
              :label="EditPlayerSheetText.buttons.cancel"
            />
          </div>
        </form>

        <section v-if="player" class="account" data-testid="player-account">
          <MinorHeading>{{ EditPlayerSheetText.account.title }}</MinorHeading>
          <p class="account-text" data-testid="player-account-text">{{ accountText }}</p>

          <AppButton
            v-if="player.is_registered"
            variant="outlined"
            density="default"
            :label="EditPlayerSheetText.account.unlink"
            :disabled="linking"
            data-testid="btn-unlink-user"
            @click="unlinkUser"
          />
          <AppButton
            v-else-if="!isSearchingUser"
            variant="outlined"
            density="default"
            :label="EditPlayerSheetText.account.link"
            data-testid="btn-link-user"
            @click="isSearchingUser = true"
          />
          <template v-else>
            <v-text-field
              :model-value="userQuery"
              @update:model-value="(value) => setQuery((value ?? '').replace(/^@/, ''))"
              :label="EditPlayerSheetText.labels.searchUser"
              autocomplete="off"
              autofocus
              hide-details
              data-testid="input-search-user"
            ></v-text-field>
            <UserSearchResults
              class="mt-2"
              :status="status"
              :results="results"
              :error-message="searchError"
              :linked-user-ids="linkedUserIds"
              :disabled="linking"
              @select="selectUser"
            />
          </template>
        </section>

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

.account {
  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.2);
  padding-top: 16px;
  margin-bottom: 16px;
}

.account-text {
  margin: 4px 0 12px;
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