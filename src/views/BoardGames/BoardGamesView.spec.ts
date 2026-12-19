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

import { mount, shallowMount, flushPromises, RouterLinkStub } from "@vue/test-utils";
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
import GamePickerSheet from "@/components/organisms/GamePickerSheet.vue";
import CardGrid from "@/components/organisms/CardGrid.vue";
import GameDialog from "@/components/organisms/GameDialog.vue";
import AppSnackbar from "@/components/molecules/AppSnackbar.vue";
import { useOfflineCopy } from "@/composables/useOfflineCopy";
import { saveCollection } from "@/utils/savedCollection";
import { setFlashMessage } from "@/composables/useFlashMessage";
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
    stubs: { AppSnackbar: true, RouterLink: RouterLinkStub },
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

  it("buscar filtra la ludoteca sin volver a pedirla, y limpiar la muestra entera", async () => {
    const getCollections = vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue(mockCollectionsListResponse);
    const wrapper = mountView();
    await flushPromises();
    const input = wrapper.get('[data-testid="collection-search-input"] input');
    const cards = () => wrapper.findAll('[data-testid="boardgame-card"]');

    await input.setValue("carca");
    expect(cards()).toHaveLength(1);
    expect(cards()[0].text()).toContain("Carcassonne");

    await input.setValue("ikki");
    expect(cards()).toHaveLength(0);
    expect(wrapper.get('[data-testid="collection-no-results"]').text()).toContain("ikki");
    expect(wrapper.find('[data-testid="empty-collection"]').exists()).toBe(false);

    // el botón de limpiar de Vuetify manda null
    await wrapper.getComponent('[data-testid="collection-search-input"]').findComponent(VTextField).vm.$emit("update:modelValue", null);
    expect(cards()).toHaveLength(2);
    expect(getCollections).toHaveBeenCalledOnce();
  });

  it("¿Qué jugamos? sortea entre toda la ludoteca, aunque haya una búsqueda, y abre la partida del que salió", async () => {
    vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue(mockCollectionsListResponse);
    const wrapper = mountView();
    expect(wrapper.find('[data-testid="btn-open-picker"]').exists()).toBe(false);
    await flushPromises();
    await wrapper.get('[data-testid="collection-search-input"] input').setValue("carca");

    await wrapper.get('[data-testid="btn-open-picker"]').trigger("click");
    const picker = wrapper.getComponent(GamePickerSheet);
    expect(picker.props()).toMatchObject({ modelValue: true, games: mockCollectionsListResponse.games });

    const game = mockCollectionsListResponse.games![1];
    picker.vm.$emit("add-game", game);
    await nextTick();
    expect(wrapper.getComponent(GameDialog).props()).toMatchObject({ modelValue: true, boardgame: game });
  });

  it("al agregar un juego se limpia la búsqueda", async () => {
    vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue(mockCollectionsListResponse);
    const wrapper = mountView();
    await flushPromises();
    await wrapper.get('[data-testid="collection-search-input"] input').setValue("carca");

    wrapper.getComponent(AddBoardgameSheet).vm.$emit("added", { id: "ikki", name: "Ikki" } as BoardgameSearchResult);
    await flushPromises();

    expect(wrapper.findAll('[data-testid="boardgame-card"]')).toHaveLength(2);
  });

  it("error real de la API: muestra el aviso de error", async () => {
    vi.spyOn(CollectionApiService, "getCollections").mockRejectedValue(new Error("Error 500: No se pudo obtener la ludoteca"));

    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain(GENERAL_UI_TEXT.ALERT_ERROR);
    expect(wrapper.text()).toContain("Error 500: No se pudo obtener la ludoteca");
    expect(wrapper.find('[data-testid="empty-collection"]').exists()).toBe(false);
  });

  it("sin conexión muestra la copia guardada; al reintentar o volver la red se actualiza", async () => {
    localStorage.setItem("id_token", `h.${btoa(JSON.stringify({ sub: "ana" }))}.f`);
    saveCollection(mockCollectionsListResponse);
    const offlineCopy = useOfflineCopy();
    const offline = () => new Error("Error", { cause: new TypeError("Failed to fetch") });
    const getCollections = vi.spyOn(CollectionApiService, "getCollections").mockRejectedValue(offline());

    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.findAll('[data-testid="boardgame-card"]')).toHaveLength(2);
    expect(offlineCopy.value).not.toBeNull();

    await offlineCopy.value!.retry();
    expect(getCollections).toHaveBeenCalledTimes(2);
    expect(offlineCopy.value).not.toBeNull();

    getCollections.mockResolvedValue(mockCollectionsListResponse);
    window.dispatchEvent(new Event("online"));
    await flushPromises();
    expect(offlineCopy.value).toBeNull();

    wrapper.unmount();
    localStorage.clear();
  });

  it("al salir de la ludoteca se va el aviso de la copia guardada", async () => {
    localStorage.setItem("id_token", `h.${btoa(JSON.stringify({ sub: "ana" }))}.f`);
    saveCollection(mockCollectionsListResponse);
    vi.spyOn(CollectionApiService, "getCollections").mockRejectedValue(new Error("Error", { cause: new TypeError("Failed to fetch") }));
    const wrapper = mountView();
    await flushPromises();
    expect(useOfflineCopy().value).not.toBeNull();

    wrapper.unmount();
    expect(useOfflineCopy().value).toBeNull();
    localStorage.clear();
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

  const catan: BoardgameSearchResult = {
    id: "catan-id", name: "Catan", is_expansion: false, created_at: "", updated_at: "",
  };

  it("cerrar el buscador sin agregar nada no vuelve a pedir la ludoteca", async () => {
    const spy = vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue(mockCollectionsListResponse);
    const wrapper = mountView();
    await flushPromises();

    const sheet = wrapper.findComponent(AddBoardgameSheet);
    sheet.vm.$emit("update:modelValue", true);
    await nextTick();
    sheet.vm.$emit("update:modelValue", false);
    await flushPromises();

    expect(spy).toHaveBeenCalledOnce();
  });

  it("si la actualización falla, las tarjetas ya cargadas siguen a la vista", async () => {
    const spy = vi.spyOn(CollectionApiService, "getCollections")
      .mockResolvedValueOnce(mockCollectionsListResponse)
      .mockRejectedValueOnce(new Error("sin red"));
    const wrapper = mountView();
    await flushPromises();

    const sheet = wrapper.findComponent(AddBoardgameSheet);
    sheet.vm.$emit("update:modelValue", true);
    await nextTick();
    sheet.vm.$emit("added", catan);
    expect(spy).toHaveBeenCalledOnce();
    sheet.vm.$emit("update:modelValue", false);
    await flushPromises();

    expect(spy).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain("sin red");
    expect(wrapper.findAll('[data-testid="boardgame-card"]')).toHaveLength(2);
  });

  it("si el alta termina con el buscador cerrado, actualiza la ludoteca", async () => {
    const spy = vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue(mockCollectionsNoCollectionResponse);
    const wrapper = mountView();
    await flushPromises();

    wrapper.findComponent(AddBoardgameSheet).vm.$emit("added", catan);
    await flushPromises();

    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("un juego con datos incompletos se muestra, sin 'undefined'", async () => {
    vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue({ id: "ludoteca-id", games: [catan] });
    const wrapper = mountView();
    await flushPromises();

    const card = wrapper.get('[data-testid="boardgame-card"]');
    expect(card.text()).toContain("Catan");
    expect(card.text()).not.toContain("undefined");
    expect(card.find('[data-testid="boardgame-complexity"]').exists()).toBe(false);
  });

  it("le pasa al diálogo de partida el id de la ludoteca del usuario", async () => {
    vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue({ id: "ludoteca-id", games: [catan] });
    const wrapper = shallowMount(BoardGamesView, {
      global: { plugins: [vuetify], renderStubDefaultSlot: true },
    });
    await flushPromises();

    wrapper.findComponent(CardGrid).vm.$emit("add-game", catan);
    await nextTick();

    expect(wrapper.findComponent(GameDialog).props("collectionId")).toBe("ludoteca-id");
  });

  it("la tarjeta lleva al detalle del juego", async () => {
    vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue({ id: "ludoteca-id", games: [catan] });
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.getComponent(RouterLinkStub).props("to")).toEqual({ name: "BoardgameDetail", params: { id: "catan-id" } });
  });

  it("muestra una sola vez el aviso que dejó otra vista", async () => {
    vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue(mockCollectionsNoCollectionResponse);
    setFlashMessage("Catan se quitó de tu ludoteca");

    const first = mountView();
    await flushPromises();
    expect(first.findComponent(AppSnackbar).props("message")).toBe("Catan se quitó de tu ludoteca");

    const second = mountView();
    await flushPromises();
    expect(second.findComponent(AppSnackbar).props("visible")).toBe(false);
  });
});
