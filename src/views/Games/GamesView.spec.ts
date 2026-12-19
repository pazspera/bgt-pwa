import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";
import * as vuetifyComponents from "vuetify/components";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import * as GameApiService from "@/api/gameApiService";
import { GENERAL_UI_TEXT } from "@/constants/generalText";
import { GAME_CARD_TEXT } from "@/constants/ui_text/GameCard";
import type { GameApiResponse } from "@/types/domain/gamesApi";
import GameDialog from "@/components/organisms/GameDialog.vue";
import EditButton from "@/components/atoms/buttons/EditButton.vue";
import GamesView from "./GamesView.vue";

const vuetify = createVuetifyForTest(vuetifyComponents);

const game: GameApiResponse = {
  id: "g1", boardgame_id: "catan", boardgame_name: "Catan", notes: "", start_date: "2024-05-10T21:30:00Z",
  players: [{ player_id: "ana", player_name: "Ana", is_winner: true }],
};

const mountView = async (data: GameApiResponse[]) => {
  const getGames = vi.spyOn(GameApiService, "getGames").mockResolvedValue({ total: data.length, limit: 12, offset: 0, data });
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/", component: GamesView }] });
  await router.push("/");
  const wrapper = mount(GamesView, { global: { plugins: [vuetify, router], stubs: { GameDialog: true, AppSnackbar: true } } });
  await flushPromises();
  return { wrapper, getGames };
};

describe("GamesView", () => {
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("Editar abre el diálogo con esa partida y al guardar recarga la lista", async () => {
    const { wrapper, getGames } = await mountView([game]);
    expect(wrapper.findComponent(GameDialog).exists()).toBe(false);

    await wrapper.getComponent(EditButton).trigger("click");
    const dialog = wrapper.getComponent(GameDialog);
    expect(dialog.props()).toMatchObject({ modelValue: true, game, boardgame: { id: "catan", name: "Catan" } });

    getGames.mockClear();
    dialog.vm.$emit("success", "listo");
    await flushPromises();
    expect(getGames).toHaveBeenCalledOnce();
    expect(wrapper.getComponent({ name: "AppSnackbar" }).props("message")).toBe("listo");
  });

  it("una partida sin ganador no rompe la lista", async () => {
    const { wrapper } = await mountView([{ ...game, players: [{ ...game.players[0], is_winner: false }] }]);

    expect(wrapper.text()).toContain(GAME_CARD_TEXT.WINNER_TEXT(GAME_CARD_TEXT.NO_WINNER));
  });

  it("sin partidas lo dice", async () => {
    const { wrapper } = await mountView([]);

    expect(wrapper.text()).toContain(GENERAL_UI_TEXT.NO_DATA_GAMES_TITLE);
  });
});
