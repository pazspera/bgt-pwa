<script setup lang="ts">
import SubsectionTitle from "@/components/atoms/typography/SubsectionTitle.vue";
import { GENERAL_UI_TEXT } from "@/constants/generalText";

defineOptions({ name: "EmptyCollection" });
</script>

<template>
  <v-row data-testid="empty-collection">
    <v-col>
      <SubsectionTitle>{{ GENERAL_UI_TEXT.NO_DATA_BOARDGAMES_TEXT }}</SubsectionTitle>
    </v-col>
  </v-row>
</template>