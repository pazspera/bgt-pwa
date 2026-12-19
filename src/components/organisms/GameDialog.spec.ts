import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { VAlert, VBtn, VCard, VCardActions, VCardItem, VCardSubtitle, VCardText, VCardTitle, VCol, VForm, VRow, VSelect, VTextarea } from "vuetify/components";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import * as PlayerApiService from "@/api/playerApiService";
import * as GameApiService from "@/api/gameApiService";
import * as BoardgameApiService from "@/api/boardgameApiService";
import { GameDialogText } from "@/constants/ui_text/GameDialog";
import { GAME_STATUS } from "@/constants/ui_feedback/games";
import type { GameApiResponse } from "@/types/domain/gamesApi";
import type { BoardgameDetailResponse } from "@/types/domain/collectionsApi";
import GameDialog from "./GameDialog.vue";

const vuetify = createVuetifyForTest({
  VAlert, VBtn, VCard, VCardActions, VCardItem, VCardSubtitle, VCardText, VCardTitle, VCol, VForm, VRow, VSelect, VTextarea,
});

const player = (id: string, name: string) => ({ id, name, is_registered: false, created_at: "", updated_at: "" });
const ana = player("ana", "Ana");
const beto = player("beto", "Beto");
const carla = player("carla", "Carla");

const catan = { id: "catan", name: "Catan", min_players: 2, max_players: 3 };
// Beto ya no está en la lista de jugadores.
const game: GameApiResponse = {
  id: "g1",
  boardgame_id: "catan",
  boardgame_name: "Catan",
  notes: "Final reñido",
  start_date: new Date(2024, 4, 10, 21, 30).toISOString(),
  end_date: new Date(2024, 4, 10, 23, 45).toISOString(),
  players: [
    { player_id: "ana", player_name: "Ana", is_winner: false },
    { player_id: "beto", player_name: "Beto", is_winner: true },
  ],
};

const mountDialog = async (props = {}) => {
  const wrapper = mount(GameDialog, {
    props: { modelValue: true, boardgame: { id: "catan", name: "Catan" }, game, ...props },
    global: {
      plugins: [vuetify],
      stubs: {
        "v-dialog": { template: "<div><slot/></div>" },
        "v-date-input": { name: "DateInput", props: ["modelValue", "errorMessages"], emits: ["update:modelValue"], template: "<div/>" },
      },
    },
  });
  await flushPromises();
  return wrapper;
};

type Wrapper = Awaited<ReturnType<typeof mountDialog>>;
const selects = (wrapper: Wrapper) => wrapper.findAllComponents(VSelect);
const names = (value: unknown) => [value].flat().map((p: any) => p?.name);
const submit = async (wrapper: Wrapper) => {
  await wrapper.findAllComponents(VBtn).find((btn) => btn.text().includes(GameDialogText.buttons.save))!.trigger("click");
  // la validación necesita timers reales
  await new Promise((resolve) => setTimeout(resolve, 20));
  await flushPromises();
};

describe("GameDialog", () => {
  let updateSpy: ReturnType<typeof vi.spyOn>;
  let createSpy: ReturnType<typeof vi.spyOn>;
  let boardgameSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.spyOn(PlayerApiService, "getPlayers").mockResolvedValue({ total: 2, limit: 10, offset: 0, data: [ana, carla] });
    boardgameSpy = vi.spyOn(BoardgameApiService, "getBoardgame").mockResolvedValue(catan as BoardgameDetailResponse);
    updateSpy = vi.spyOn(GameApiService, "updateGame").mockResolvedValue();
    createSpy = vi.spyOn(GameApiService, "createGame").mockResolvedValue({});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("al editar muestra los datos de la partida, con el jugador que ya no está en la lista", async () => {
    const wrapper = await mountDialog();
    const [playersSelect, winnerSelect] = selects(wrapper);

    expect(wrapper.text()).toContain(GameDialogText.titleEdit);
    expect(names(playersSelect.props("modelValue"))).toEqual(["Ana", "Beto"]);
    expect(names(playersSelect.props("items"))).toEqual(["Ana", "Carla", "Beto"]);
    expect(names(winnerSelect.props("modelValue"))).toEqual(["Beto"]);
    expect(wrapper.get("textarea").element.value).toBe("Final reñido");
    expect(wrapper.getComponent({ name: "DateInput" }).props("modelValue")).toEqual(new Date(2024, 4, 10));
  });

  it("guarda los cambios sin mandar la fecha si no se tocó", async () => {
    const wrapper = await mountDialog();
    const [playersSelect, winnerSelect] = selects(wrapper);

    await playersSelect.vm.$emit("update:modelValue", [ana, carla]);
    await flushPromises();
    // Beto, que había ganado, ya no está
    expect(winnerSelect.props("modelValue")).toBeNull();
    await winnerSelect.vm.$emit("update:modelValue", carla);
    await wrapper.get("textarea").setValue("");
    await submit(wrapper);

    expect(updateSpy).toHaveBeenCalledExactlyOnceWith("g1", {
      notes: "",
      players: [{ player_id: "ana", is_winner: false }, { player_id: "carla", is_winner: true }],
    });
    expect(createSpy).not.toHaveBeenCalled();
    expect(wrapper.emitted("success")).toEqual([[GAME_STATUS.UPDATED]]);
    expect(wrapper.emitted("update:modelValue")).toEqual([[false]]);
  });

  it("al cambiar el día conserva la hora y la duración", async () => {
    const wrapper = await mountDialog();

    await wrapper.getComponent({ name: "DateInput" }).vm.$emit("update:modelValue", new Date(2024, 4, 12));
    await submit(wrapper);

    expect(updateSpy.mock.calls[0][1]).toMatchObject({
      start_date: new Date(2024, 4, 12, 21, 30).toISOString(),
      end_date: new Date(2024, 4, 12, 23, 45).toISOString(),
    });
  });

  it("valida con el máximo del juego, también después de redibujarse la vista", async () => {
    vi.mocked(PlayerApiService.getPlayers).mockResolvedValue({ total: 4, limit: 10, offset: 0, data: [ana, beto, carla, player("dani", "Dani")] });
    const wrapper = await mountDialog();
    await wrapper.setProps({ boardgame: { id: "catan", name: "Catan" } });

    await selects(wrapper)[0].vm.$emit("update:modelValue", [ana, beto, carla, player("dani", "Dani")]);
    await submit(wrapper);

    expect(updateSpy).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain(GameDialogText.validationErrors.playersMax(3));
  });

  it("si no se pueden traer los datos del juego, reintentar los vuelve a pedir", async () => {
    boardgameSpy.mockRejectedValueOnce(new Error("500"));
    const wrapper = await mountDialog();

    await wrapper.findAllComponents(VBtn).find((btn) => btn.text() === GameDialogText.buttons.retryFirstTry)!.trigger("click");
    await flushPromises();

    expect(wrapper.findComponent(VAlert).exists()).toBe(false);
    expect(names(selects(wrapper)[0].props("modelValue"))).toEqual(["Ana", "Beto"]);
  });

  it("si falla al guardar avisa y no se cierra", async () => {
    updateSpy.mockRejectedValue(new Error("500"));
    const wrapper = await mountDialog();

    await submit(wrapper);

    expect(wrapper.emitted("error")).toEqual([[GAME_STATUS.ERROR.UPDATE]]);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("una partida nueva pide jugadores y ganador, y no acepta fechas futuras", async () => {
    const wrapper = await mountDialog({ game: null, boardgame: catan, collectionId: "ludoteca" });
    const tomorrow = new Date();
    tomorrow.setHours(24, 0, 0, 0);

    await wrapper.getComponent({ name: "DateInput" }).vm.$emit("update:modelValue", tomorrow);
    await submit(wrapper);

    expect(createSpy).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain(GameDialogText.validationErrors.playersMin(2));
    expect(wrapper.getComponent({ name: "DateInput" }).props("errorMessages")).toBe(GameDialogText.validationErrors.dateMax);

    // con jugadores pero sin ganador
    await wrapper.getComponent({ name: "DateInput" }).vm.$emit("update:modelValue", new Date(2024, 4, 12));
    await selects(wrapper)[0].vm.$emit("update:modelValue", [ana, carla]);
    await submit(wrapper);
    expect(createSpy).not.toHaveBeenCalled();
    expect(selects(wrapper)[1].props("errorMessages")).toBeTruthy();
  });

  it("sin partida crea una nueva, con la fecha de hoy", async () => {
    const wrapper = await mountDialog({ game: null, boardgame: catan, collectionId: "ludoteca" });
    expect(wrapper.text()).toContain(GameDialogText.title);
    expect(boardgameSpy).not.toHaveBeenCalled();

    await selects(wrapper)[0].vm.$emit("update:modelValue", [ana, carla]);
    await selects(wrapper)[1].vm.$emit("update:modelValue", ana);
    await submit(wrapper);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    expect(createSpy).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      boardgame_id: "catan",
      collection_id: "ludoteca",
      start_date: today.toISOString(),
      players: [{ player_id: "ana", is_winner: true }, { player_id: "carla", is_winner: false }],
    }));
    expect(updateSpy).not.toHaveBeenCalled();
    expect(wrapper.emitted("success")).toEqual([[GAME_STATUS.CREATED]]);
  });
});
