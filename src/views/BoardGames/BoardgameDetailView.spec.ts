import { describe, it, expect, vi, beforeEach, afterEach, afterAll } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createRouter, createMemoryHistory, RouterView } from "vue-router";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import {
  VContainer, VRow, VCol, VAlert, VBtn, VSnackbar, VProgressCircular,
  VCard, VCardTitle, VCardSubtitle, VCardActions, VChip,
  VBottomSheet, VSheet, VTextField, VDialog,
  VIcon, VDivider, VProgressLinear, VSpacer,
} from "vuetify/components";
import * as BoardgameApiService from "@/api/boardgameApiService";
import * as CollectionApiService from "@/api/collectionApiService";
import AppSnackbar from "@/components/molecules/AppSnackbar.vue";
import LoadingRow from "@/components/molecules/LoadingRow.vue";
import AddGameDialog from "@/components/organisms/AddGameDialog.vue";
import { takeFlashMessage } from "@/composables/useFlashMessage";
// Las rutas reales: un nombre de ruta que no existe tiene que hacer fallar el test.
import { routes } from "@/router";
import BoardgameDetailView from "./BoardgameDetailView.vue";
import { COLLECTION_STATUS } from "@/constants/ui_feedback/collection";

const vuetify = createVuetifyForTest({
  VContainer, VRow, VCol, VAlert, VBtn, VSnackbar, VProgressCircular,
  VCard, VCardTitle, VCardSubtitle, VCardActions, VChip,
  VBottomSheet, VSheet, VTextField, VDialog, VIcon, VDivider, VProgressLinear, VSpacer,
});

const mountDetailView = async (id = "catan-id") => {
  // La ludoteca no se dibuja: se prueba en su propio spec.
  const testRoutes = routes.map((route) =>
    route.name === "BoardGames" ? { path: route.path, name: route.name, component: { template: "<div />" } } : route);
  const router = createRouter({ history: createMemoryHistory(), routes: testRoutes });
  await router.push(`/ludoteca/${id}`);

  // Dentro de un router-view: si no, onBeforeRouteLeave no se registra.
  const wrapper = mount({ components: { RouterView }, template: "<RouterView />" }, {
    global: {
      plugins: [vuetify, router],
      stubs: {
        RouterView: false,
        AppSnackbar: true,
        AddGameDialog: true,
        // En jsdom el contenido del diálogo se teletransporta: se dibuja en el lugar.
        "v-dialog": { props: ["modelValue"], template: `<div v-if="modelValue"><slot /></div>` },
        VDialog: { props: ["modelValue"], template: `<div v-if="modelValue"><slot /></div>` },
      },
    },
  });
  return { wrapper, router };
};

const catanDetail = {
  id: "catan-id",
  name: "Catan",
  year_published: 1995,
  is_expansion: false,
  min_age: 12,
  best_with: "Best with 4 players",
  recommended_with: "Recommended with 3–5 players",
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

// Vuetify deja animaciones pendientes: si jsdom se cierra antes de que corran, vitest falla con "reading '_location'".
afterAll(async () => {
  for (let i = 0; i < 3; i++) await new Promise((resolve) => requestAnimationFrame(resolve));
});

describe("BoardgameDetailView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    takeFlashMessage();
    vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue({ id: "ludoteca-id", games: [catanDetail] });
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

    const { wrapper } = await mountDetailView("catan-id");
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

    const { wrapper } = await mountDetailView("catan-id");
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
      min_playtime: 60,
      max_playtime: 90,
    });

    const { wrapper } = await mountDetailView("catan-id");
    await flushPromises();

    expect(wrapper.text()).toContain("3 a 4 jugadorxs");
    expect(wrapper.text()).toContain("60–90 min");
    expect(wrapper.text()).toContain("Habitual"); // complexity 2.31
    expect(wrapper.text()).toContain("12 años");
    expect(wrapper.text()).toContain("Mejor con:4");
    expect(wrapper.text()).toContain("Recomendado con:3–5");
    expect(wrapper.text()).not.toContain("players");
  });

  it("muestra 'Expansión' chip cuando es expansión", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue({
      ...catanDetail,
      is_expansion: true,
    });

    const { wrapper } = await mountDetailView("catan-id");
    await flushPromises();

    expect(wrapper.text()).toContain("Expansión");
  });

  it("error 404: muestra el aviso de error", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockRejectedValue(new Error("Juego con id nope no encontrado"));

    const { wrapper } = await mountDetailView("nope");
    await flushPromises();

    expect(wrapper.text()).toContain("¡Oh, no! Ocurrió un error");
    expect(wrapper.text()).toContain("Juego con id nope no encontrado");
  });

  it("mientras carga muestra el indicador", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockImplementation(() => new Promise(() => {}));

    const { wrapper } = await mountDetailView();

    expect(wrapper.findComponent(LoadingRow).exists()).toBe(true);
  });

  it("muestra la descripción como texto y el nombre en el título de la pestaña", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue(catanDetail);

    const { wrapper } = await mountDetailView();
    await flushPromises();

    expect(wrapper.get('[data-testid="detail-description"]').text()).toBe("Juego de civilización");
    expect(document.title).toBe("Catan - BGT");
  });

  it("un juego sin detalle muestra solo lo que hay", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue({
      id: "catan-id", name: "Catan", is_expansion: false, created_at: "", updated_at: "",
    });

    const { wrapper } = await mountDetailView();
    await flushPromises();

    expect(wrapper.text()).toContain("Catan");
    expect(wrapper.find('[data-testid="detail-stats"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="detail-description"]').exists()).toBe(false);
  });

  it("al cambiar el id de la ruta carga el otro juego", async () => {
    const spy = vi.spyOn(BoardgameApiService, "getBoardgame")
      .mockImplementation(async (id) => ({ ...catanDetail, id, name: `Juego ${id}` }));

    const { wrapper, router } = await mountDetailView("a");
    await flushPromises();
    await router.push("/ludoteca/b");
    await flushPromises();

    expect(wrapper.text()).toContain("Juego b");
    // Salir de la ruta no pide un juego sin id.
    await router.push("/");
    await flushPromises();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("botón volver: sin historial de la app va a la ludoteca", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue(catanDetail);

    const { wrapper, router } = await mountDetailView();
    await flushPromises();
    await wrapper.get('[data-testid="btn-back"]').trigger("click");
    await flushPromises();

    expect(router.currentRoute.value.name).toBe("BoardGames");
  });

  it("'Agregar partida' abre el diálogo con el juego y la ludoteca", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue(catanDetail);

    const { wrapper } = await mountDetailView();
    await flushPromises();
    await wrapper.get('[data-testid="btn-add-game"]').trigger("click");

    expect(wrapper.findComponent(AddGameDialog).props()).toMatchObject({
      modelValue: true, boardgame: catanDetail, collectionId: "ludoteca-id",
    });
  });

  it("un juego que no está en la ludoteca no ofrece quitarlo", async () => {
    vi.spyOn(CollectionApiService, "getCollections").mockResolvedValue({ id: "ludoteca-id", games: [] });
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue(catanDetail);

    const { wrapper } = await mountDetailView();
    await flushPromises();

    expect(wrapper.text()).toContain("Catan");
    expect(wrapper.find('[data-testid="btn-remove-boardgame"]').exists()).toBe(false);
  });

  it("quitar: pide confirmación, llama a la API, vuelve a la ludoteca y deja el aviso", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue(catanDetail);
    const removeSpy = vi.spyOn(CollectionApiService, "removeBoardgame").mockResolvedValue(undefined);

    const { wrapper, router } = await mountDetailView();
    await flushPromises();
    await wrapper.get('[data-testid="btn-remove-boardgame"]').trigger("click");
    expect(removeSpy).not.toHaveBeenCalled();

    await wrapper.get('[data-testid="btn-confirm-remove"]').trigger("click");
    await flushPromises();

    expect(removeSpy).toHaveBeenCalledExactlyOnceWith("ludoteca-id", "catan-id");
    expect(router.currentRoute.value.name).toBe("BoardGames");
    expect(takeFlashMessage()).toBe(COLLECTION_STATUS.BOARDGAME_REMOVED("Catan"));
  });

  it("atrás con la confirmación abierta cierra el diálogo y se queda en el detalle", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue(catanDetail);

    const { wrapper, router } = await mountDetailView();
    await flushPromises();
    await wrapper.get('[data-testid="btn-remove-boardgame"]').trigger("click");
    await router.push("/");
    await flushPromises();

    expect(router.currentRoute.value.name).toBe("BoardgameDetail");
    expect(wrapper.find('[data-testid="btn-confirm-remove"]').exists()).toBe(false);

    await router.push("/");
    expect(router.currentRoute.value.name).toBe("BoardGames");
  });

  it("si quitar falla muestra el error y se queda en el detalle", async () => {
    vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue(catanDetail);
    vi.spyOn(CollectionApiService, "removeBoardgame").mockRejectedValue(new Error("Error 500"));

    const { wrapper, router } = await mountDetailView();
    await flushPromises();
    await wrapper.get('[data-testid="btn-remove-boardgame"]').trigger("click");
    await wrapper.get('[data-testid="btn-confirm-remove"]').trigger("click");
    await flushPromises();

    expect(wrapper.findComponent(AppSnackbar).props()).toMatchObject({ visible: true, message: "Error 500" });
    expect(router.currentRoute.value.name).toBe("BoardgameDetail");
  });
});
