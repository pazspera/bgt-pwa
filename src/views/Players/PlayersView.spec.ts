import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import { createPinia, setActivePinia } from "pinia";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import { VContainer, VRow, VCol, VAlert, VBtn, VProgressCircular, VPagination, VSnackbar, VDialog, VCard, VSpacer } from "vuetify/components";
import * as PlayerApiService from "@/api/playerApiService";
import CardGrid from "@/components/organisms/CardGrid.vue";
import AppSnackbar from "@/components/molecules/AppSnackbar.vue";
import AddPlayerSheet from "@/components/organisms/AddPlayerSheet.vue";
import EditPlayerSheet from "@/components/organisms/EditPlayerSheet.vue";
import { routes } from "@/router";
import { useAuthStore } from "@/stores/AuthStore";
import { PLAYER_STATUS, CONFIRM_DELETE_PLAYER } from "@/constants/ui_feedback/players";
import type { PlayerApiResponse } from "@/types/domain/playerApi";
import PlayersView from "./PlayersView.vue";

// VOverlay (aviso y diálogo) necesita visualViewport para calcular posiciones y jsdom no lo tiene.
globalThis.visualViewport = {
  width: 1024, height: 768, offsetLeft: 0, offsetTop: 0, pageLeft: 0, pageTop: 0, scale: 1,
  addEventListener: vi.fn(), removeEventListener: vi.fn(),
} as unknown as VisualViewport;

const vuetify = createVuetifyForTest({ VContainer, VRow, VCol, VAlert, VBtn, VProgressCircular, VPagination, VSnackbar, VDialog, VCard, VSpacer });

const player = (n: number): PlayerApiResponse => ({
  id: `id-${n}`,
  name: `Jugador ${n}`,
  is_registered: false,
  created_at: new Date(2026, 0, n).toISOString(),
  updated_at: "",
});

const mountView = async (total: number, path = "/jugadores") => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  vi.spyOn(PlayerApiService, "getPlayers").mockResolvedValue({
    total, limit: 100, offset: 0, data: Array.from({ length: total }, (_, i) => player(i + 1)),
  });
  const router = createRouter({ history: createMemoryHistory(), routes });
  await router.push(path);

  const wrapper = mount(PlayersView, {
    global: {
      plugins: [vuetify, router],
      stubs: { CardGrid: true, AddPlayerSheet: true, EditPlayerSheet: true },
    },
  });
  await flushPromises();

  const names = () => wrapper.getComponent(CardGrid).props("data").map((p: PlayerApiResponse) => p.name);
  const pagination = () => wrapper.findComponent(VPagination);
  return { wrapper, router, names, pagination };
};

beforeEach(() => {
  localStorage.clear();
  setActivePinia(createPinia());
});

describe("PlayersView: paginación", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("hasta 12 jugadores no muestra la paginación", async () => {
    const { names, pagination } = await mountView(12);

    expect(names()).toHaveLength(12);
    expect(pagination().exists()).toBe(false);
  });

  it("muestra 12 por página y la página queda en la url", async () => {
    const { names, pagination, router } = await mountView(14);
    expect(names()).toHaveLength(12);

    pagination().vm.$emit("update:modelValue", 2);

    // el diálogo de Vuetify demora la navegación con un setTimeout: flushPromises no alcanza
    await vi.waitFor(() => expect(names()).toEqual(["Jugador 13", "Jugador 14"]));
    expect(router.currentRoute.value.fullPath).toBe("/jugadores?page=2");
  });

  it("una página fuera de rango muestra la última", async () => {
    const { names } = await mountView(14, "/jugadores?page=99");

    expect(names()).toEqual(["Jugador 13", "Jugador 14"]);
  });

  it("al crear un jugador va a la página donde quedó", async () => {
    const { wrapper, names } = await mountView(12);
    vi.spyOn(PlayerApiService, "createPlayer").mockResolvedValue(player(13));

    wrapper.getComponent(AddPlayerSheet).vm.$emit("playerAdded", { name: "Jugador 13" });

    await vi.waitFor(() => expect(names()).toEqual(["Jugador 13"]));
  });
});

describe("PlayersView: avisos", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  const notice = (wrapper: Awaited<ReturnType<typeof mountView>>["wrapper"]) => {
    const { visible, message, color } = wrapper.getComponent(AppSnackbar).props();
    return { visible, message, color };
  };

  const confirmDelete = async (wrapper: Awaited<ReturnType<typeof mountView>>["wrapper"]) => {
    wrapper.getComponent(CardGrid).vm.$emit("delete-player", player(1));
    await flushPromises();
    const button = [...document.querySelectorAll("button")].find(b => b.textContent?.includes(CONFIRM_DELETE_PLAYER.CONFIRM_BTN_TEXT));
    button!.click();
    await flushPromises();
  };

  it("crear: avisa si salió bien y si falló", async () => {
    const { wrapper } = await mountView(1);
    const create = vi.spyOn(PlayerApiService, "createPlayer").mockRejectedValueOnce(new Error("500"));

    wrapper.getComponent(AddPlayerSheet).vm.$emit("playerAdded", { name: "Ana" });
    await flushPromises();
    expect(notice(wrapper)).toEqual({ visible: true, message: PLAYER_STATUS.ERROR.CREATE, color: "error" });

    create.mockResolvedValueOnce({ ...player(2), name: "Ana" });
    wrapper.getComponent(AddPlayerSheet).vm.$emit("playerAdded", { name: "Ana" });
    await flushPromises();
    expect(notice(wrapper)).toEqual({ visible: true, message: PLAYER_STATUS.CREATED("Ana"), color: "success" });
  });

  it("editar: avisa si falló", async () => {
    const { wrapper } = await mountView(1);
    vi.spyOn(PlayerApiService, "updatePlayer").mockRejectedValueOnce(new Error("No se pudo"));

    wrapper.getComponent(EditPlayerSheet).vm.$emit("playerUpdated", { id: "id-1", name: { name: "Ana" } });
    await flushPromises();

    expect(notice(wrapper)).toEqual({ visible: true, message: "No se pudo", color: "error" });
  });

  it("borrar: avisa si falló y el jugador sigue en la lista", async () => {
    const { wrapper, names } = await mountView(1);
    vi.spyOn(PlayerApiService, "deletePlayer").mockRejectedValueOnce(new Error("500"));

    await confirmDelete(wrapper);

    expect(notice(wrapper)).toEqual({ visible: true, message: PLAYER_STATUS.ERROR.DELETE("Jugador 1"), color: "error" });
    expect(names()).toEqual(["Jugador 1"]);
  });
});

describe("PlayersView: usuarios de BGT", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const nico = { id: "u1", name: "Nico DJ", username: "nico" };
  const linked = { ...player(1), user_id: "u1", username: "nico", is_registered: true };

  it("agrega un usuario con el nombre tal cual y lo marca como ya agregado", async () => {
    const { wrapper } = await mountView(1);
    const create = vi.spyOn(PlayerApiService, "createPlayer").mockResolvedValue({ ...player(2), ...linked, id: "id-2" });

    wrapper.getComponent(AddPlayerSheet).vm.$emit("playerAdded", { name: "Nico DJ", user_id: "u1" });
    await flushPromises();

    expect(create).toHaveBeenCalledWith({ name: "Nico DJ", user_id: "u1" });
    expect(wrapper.getComponent(AddPlayerSheet).props("linkedUserIds")).toEqual(["u1"]);
  });

  it.each([{ name: "Nico DJ", user_id: "u1" }, { name: "@Nico" }])("no deja agregarse a uno mismo: %o", async (request) => {
    const { wrapper } = await mountView(1);
    useAuthStore().setUser({ ...nico, email: "" });
    const create = vi.spyOn(PlayerApiService, "createPlayer").mockResolvedValue(player(2));
    await flushPromises();

    expect(wrapper.getComponent(AddPlayerSheet).props("currentUserId")).toBe("u1");
    wrapper.getComponent(AddPlayerSheet).vm.$emit("playerAdded", request);
    await flushPromises();

    expect(create).not.toHaveBeenCalled();
    expect(wrapper.getComponent(AddPlayerSheet).props("errorMessage")).toBe(PLAYER_STATUS.ERROR.CREATE_SELF);
  });

  it("si ya hay un jugador con ese nombre, sugiere vincularlo y no crea otro", async () => {
    const { wrapper } = await mountView(1);
    const create = vi.spyOn(PlayerApiService, "createPlayer");

    wrapper.getComponent(AddPlayerSheet).vm.$emit("playerAdded", { name: "Jugador 1", user_id: "u1" });
    await flushPromises();

    expect(create).not.toHaveBeenCalled();
    expect(wrapper.getComponent(AddPlayerSheet).props("errorMessage")).toBe(PLAYER_STATUS.ERROR.CREATE_LINKED_NAME_EXISTS("Jugador 1"));
  });

  it("vincular y desvincular actualizan la lista y la hoja abierta", async () => {
    const { wrapper } = await mountView(1);
    vi.spyOn(PlayerApiService, "linkPlayer").mockResolvedValue(linked);
    vi.spyOn(PlayerApiService, "unlinkPlayer").mockResolvedValue(player(1));
    const sheet = wrapper.getComponent(EditPlayerSheet);
    const card = () => wrapper.getComponent(CardGrid).props("data")[0] as PlayerApiResponse;
    wrapper.getComponent(CardGrid).vm.$emit("edit-player", player(1));
    await flushPromises();

    sheet.vm.$emit("linkUser", { id: "id-1", user: nico });
    await flushPromises();
    expect(PlayerApiService.linkPlayer).toHaveBeenCalledWith("id-1", "u1");
    expect(card().username).toBe("nico");
    expect(sheet.props("player")).toEqual(linked);

    sheet.vm.$emit("unlinkUser", { id: "id-1" });
    await flushPromises();
    expect(card().is_registered).toBe(false);
  });

  it("si no se puede vincular muestra el motivo en la hoja", async () => {
    const { wrapper } = await mountView(1);
    vi.spyOn(PlayerApiService, "linkPlayer").mockRejectedValue(new Error("Ya tenés un jugador"));

    wrapper.getComponent(EditPlayerSheet).vm.$emit("linkUser", { id: "id-1", user: nico });
    await flushPromises();

    expect(wrapper.getComponent(EditPlayerSheet).props()).toMatchObject({ errorMessage: "Ya tenés un jugador", linking: false });
  });
});
