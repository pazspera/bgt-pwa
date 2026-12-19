import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// El v-bottom-sheet (VOverlay) necesita visualViewport para calcular posiciones: sin él, jsdom falla
// al abrir la hoja. Mismo arreglo que usa AppSnackbar.spec.ts.
globalThis.visualViewport = {
  width: 1024,
  height: 768,
  scale: 1,
  offsetLeft: 0,
  offsetTop: 0,
  pageLeft: 0,
  pageTop: 0,
  addEventListener: () => {},
  removeEventListener: () => {},
  onresize: null,
  onscroll: null,
  dispatchEvent: (_event: Event) => true
};

import { mount, flushPromises } from "@vue/test-utils";
import { nextTick } from "vue";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import {
  VContainer, VRow, VCol, VAlert, VBtn, VSnackbar, VProgressCircular,
  VCard, VCardTitle, VCardSubtitle, VCardActions, VChip,
  VBottomSheet, VSheet, VTextField, VDialog,
} from "vuetify/components";
import * as CollectionApiService from "@/api/collectionApiService";
import { mockCollectionsListResponse, mockCollectionsNoCollectionResponse } from "@/mocks/data/collectionsApi";
import BoardGamesView from "./BoardGamesView.vue";
import AddBoardgameSheet from "@/components/organisms/AddBoardgameSheet.vue";
import AppSnackbar from "@/components/molecules/AppSnackbar.vue";
import { GENERAL_UI_TEXT } from "@/constants/generalText";
import { BUTTONS_TEXT } from "@/constants/buttonsText";
import type { BoardgameSearchResult } from "@/types/domain/collectionsApi";

const vuetify = createVuetifyForTest({
  VContainer, VRow, VCol, VAlert, VBtn, VSnackbar, VProgressCircular,
  VCard, VCardTitle, VCardSubtitle, VCardActions, VChip,
  VBottomSheet, VSheet, VTextField, VDialog,
});

const mountView = () => mount(BoardGamesView, {
  global: {
    plugins: [vuetify],
    stubs: { AppSnackbar: true },
  },
});

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("BoardGamesView", () => {
  it("ludoteca vacía (el usuario todavía no tiene): estado vacío con Agregar juego, sin errores", async () => {
    vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue(mockCollectionsNoCollectionResponse);

    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('[data-testid="empty-collection"]').exists()).toBe(true);
    expect(wrapper.text()).toContain("Todavía no agregaste juegos");
    expect(wrapper.find(".v-alert").exists()).toBe(false);
    expect(wrapper.get('[data-testid="btn-open-boardgame-search"]').text()).toContain(BUTTONS_TEXT.ADD_BOARDGAME);
  });

  it("ludoteca con juegos: muestra las tarjetas con su miniatura", async () => {
    vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue(mockCollectionsListResponse);

    const wrapper = mountView();
    await flushPromises();

    const cards = wrapper.findAll('[data-testid="boardgame-card"]');
    expect(cards).toHaveLength(2);
    expect(wrapper.text()).toContain("Carcassonne");
    expect(wrapper.text()).toContain("7 Wonders");
    expect(wrapper.findAll('[data-testid="boardgame-thumbnail"]').length).toBeGreaterThan(0);
  });

  it("error real de la API: muestra el aviso de error", async () => {
    vi.spyOn(CollectionApiService, "getCollections").mockRejectedValue(new Error("Error 500: No se pudo obtener la ludoteca"));

    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain(GENERAL_UI_TEXT.ALERT_ERROR);
    expect(wrapper.text()).toContain("Error 500: No se pudo obtener la ludoteca");
    expect(wrapper.find('[data-testid="empty-collection"]').exists()).toBe(false);
  });

  it("el botón Agregar juego abre el buscador", async () => {
    vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue(mockCollectionsNoCollectionResponse);

    const wrapper = mountView();
    await flushPromises();

    await wrapper.get('[data-testid="btn-open-boardgame-search"]').trigger("click");

    expect(wrapper.findComponent(AddBoardgameSheet).props("modelValue")).toBe(true);
  });

  it("al agregarse un juego muestra el aviso de éxito", async () => {
    vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue(mockCollectionsNoCollectionResponse);

    const wrapper = mountView();
    await flushPromises();

    const game: BoardgameSearchResult = {
      id: "catan-id",
      name: "Catan",
      is_expansion: false,
      created_at: "",
      updated_at: "",
    };
    wrapper.findComponent(AddBoardgameSheet).vm.$emit("added", game);
    await nextTick();

    expect(wrapper.findComponent(AppSnackbar).props("message")).toContain("Catan se agregó a tu ludoteca");
  });
});