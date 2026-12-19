import { describe, it, expect, vi, afterEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import { VContainer, VRow, VCol, VAlert, VBtn, VProgressCircular, VPagination } from "vuetify/components";
import * as PlayerApiService from "@/api/playerApiService";
import CardGrid from "@/components/organisms/CardGrid.vue";
import AddPlayerSheet from "@/components/organisms/AddPlayerSheet.vue";
import { routes } from "@/router";
import type { PlayerApiResponse } from "@/types/domain/playerApi";
import PlayersView from "./PlayersView.vue";

const vuetify = createVuetifyForTest({ VContainer, VRow, VCol, VAlert, VBtn, VProgressCircular, VPagination });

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
      stubs: { CardGrid: true, AppSnackbar: true, AddPlayerSheet: true, EditPlayerSheet: true, "v-dialog": true },
    },
  });
  await flushPromises();

  const names = () => wrapper.getComponent(CardGrid).props("data").map((p: PlayerApiResponse) => p.name);
  const pagination = () => wrapper.findComponent(VPagination);
  return { wrapper, router, names, pagination };
};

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
    await flushPromises();

    expect(names()).toEqual(["Jugador 13", "Jugador 14"]);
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
    await flushPromises();

    expect(names()).toEqual(["Jugador 13"]);
  });
});
