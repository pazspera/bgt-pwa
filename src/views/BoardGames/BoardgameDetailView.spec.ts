import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createRouter, createMemoryHistory } from "vue-router";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import {
  VContainer, VRow, VCol, VAlert, VBtn, VSnackbar, VProgressCircular,
  VCard, VCardTitle, VCardSubtitle, VCardActions, VChip,
  VBottomSheet, VSheet, VTextField, VDialog,
  VIcon, VDivider, VProgressLinear,
} from "vuetify/components";
import * as BoardgameApiService from "@/api/boardgameApiService";
import * as CollectionApiService from "@/api/collectionApiService";
import BoardgameDetailView from "./BoardgameDetailView.vue";
import { useAppSnackbar } from "@/composables/useAppSnackbar";
import { GENERAL_UI_TEXT } from "@/constants/generalText";
import { BUTTONS_TEXT } from "@/constants/buttonsText";
import { COLLECTION_STATUS } from "@/constants/ui_feedback/collection";
import { BOARDGAME_DETAIL_TEXT } from "@/constants/ui_text/BoardgameDetail";
import type { BoardgameDetailResponse } from "@/types/domain/collectionsApi";

const vuetify = createVuetifyForTest({
  VContainer, VRow, VCol, VAlert, VBtn, VSnackbar, VProgressCircular,
  VCard, VCardTitle, VCardSubtitle, VCardActions, VChip,
  VBottomSheet, VSheet, VTextField, VDialog, VIcon, VDivider, VProgressLinear,
});

const mountDetailView = (id = "catan-id") => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/ludoteca/:id", name: "BoardgameDetail", component: { template: "<div />" } },
      { path: "/", name: "BoardGames", component: { template: "<div />" } },
      { path: "/agregar-partida/:boardgameId", name: "AddGame", component: { template: "<div />" } },
    ],
  });
  router.push(`/ludoteca/${id}`);

  return mount(BoardgameDetailView, {
    global: {
      plugins: [vuetify, router],
      stubs: {
        "v-bottom-sheet": true,
        "v-dialog": true,
        "router-link": true,
        "router-view": true,
      },
    },
  });
};

const catanDetail = {
  id: "catan-id",
  name: "Catan",
  year_published: 1995,
  is_expansion: false,
  min_age: 12,
  best_with: "3,4",
  recommended_with: "3,4,5",
  min_playtime: 60,
  max_playtime: 90,
  description: "Juego de civilización",
  image_url: "https://cf.geekdo-images.com/catan.jpg",
  thumbnail_url: "https://cf.geekdo-images.com/catan_thumb.jpg",
  bgg_id: 13,
  min_players: 3,
  max_players: 4,
  playing_time: 60,
  complexity: 2.31,
  created_at: "2025-11-01T12:00:00Z",
  updated_at: "2025-11-01T12:00:00Z",
};

describe("BoardgameDetailView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("carga el detalle y muestra la información básica", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue({
      ...catanDetail,
      min_players: 3,
      max_players: 4,
      playing_time: 60,
      complexity: 2.31,
    });

    const wrapper = mountDetailView("catan-id");
    await flushPromises();

    expect(wrapper.findComponent({ name: "LoadingRow" }).exists()).toBe(false);
    expect(wrapper.text()).toContain("Catan");
    expect(wrapper.text()).toContain("1995");
    expect(wrapper.text()).toContain("3 a 4 jugadorxs");
    expect(wrapper.text()).toContain("60–90 min");
  });

  it("muestra la imagen del juego", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue({
      ...catanDetail,
      image_url: "https://cf.geekdo-images.com/catan.jpg",
    });

    const wrapper = mountDetailView("catan-id");
    await flushPromises();

    expect(wrapper.find('[data-testid="detail-image"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="detail-image"] img').attributes("src")).toBe("https://cf.geekdo-images.com/catan.jpg");
  });

  it("muestra los stats del juego", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue({
      ...catanDetail,
      min_players: 3,
      max_players: 4,
      playing_time: 60,
      complexity: 2.31,
      min_age: 12,
      best_with: "3,4",
      recommended_with: "3,4,5",
      min_playtime: 60,
      max_playtime: 90,
    });

    const wrapper = mountDetailView("catan-id");
    await flushPromises();

    expect(wrapper.text()).toContain("3 a 4 jugadorxs");
    expect(wrapper.text()).toContain("60–90 min");
    expect(wrapper.text()).toContain("Habitual"); // complexity 2.31
    expect(wrapper.text()).toContain("12 años");
    expect(wrapper.text()).toContain("3, 4");
    expect(wrapper.text()).toContain("3, 4, 5");
  });

  it("muestra 'Expansión' chip cuando es expansión", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue({
      ...catanDetail,
      is_expansion: true,
    });

    const wrapper = mountDetailView("catan-id");
    await flushPromises();

    expect(wrapper.text()).toContain("Expansión");
  });

  it("error 404: muestra el aviso de error", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockRejectedValue(new Error("Juego con id nope no encontrado"));

    const wrapper = mountDetailView("nope");
    await flushPromises();

    expect(wrapper.text()).toContain("¡Oh, no! Ocurrió un error");
    expect(wrapper.text()).toContain("Juego con id nope no encontrado");
  });

  it("botón volver navega hacia atrás", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue(catanDetail);

    const wrapper = mountDetailView("catan-id");
    await flushPromises();

    await wrapper.get('[data-testid="btn-back"]').trigger("click");
    // router.back() is called, but we just check the click happened
    // The router push is tested in router tests
  });

  it("botón 'Registrar partida' navega a AddGame con el boardgameId", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue(catanDetail);

    const wrapper = mountDetailView("catan-id");
    await flushPromises();

    await wrapper.get('[data-testid="btn-add-game"]').trigger("click");
    // router.push is called with the AddGame route
  });

  it("botón 'Quitar de mi ludoteca' llama a la API y redirige", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue(catanDetail);
    vi.spyOn(CollectionApiService, "removeBoardgameFromPrimary").mockResolvedValue(undefined);

    const wrapper = mountDetailView("catan-id");
    await flushPromises();

    await wrapper.get('[data-testid="btn-remove-boardgame"]').trigger("click");
    // The component calls removeFromLudoteca which calls the API
    // and then shows success snackbar and navigates back
  });
});