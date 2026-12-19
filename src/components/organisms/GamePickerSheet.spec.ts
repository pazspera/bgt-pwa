import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { VBtn, VSheet } from "vuetify/components";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import { GAME_PICKER_TEXT } from "@/constants/ui_text/GamePicker";
import type { CollectionsApiResponse } from "@/types/domain/collectionsApi";
import GamePickerSheet from "./GamePickerSheet.vue";

const vuetify = createVuetifyForTest({ VBtn, VSheet });

const base = { is_expansion: false, playing_time: 60, complexity: 2.5, created_at: "", updated_at: "" };
const ikki: CollectionsApiResponse = { ...base, id: "ikki", name: "Ikki", min_players: 1, max_players: 4 };
const catan: CollectionsApiResponse = { ...base, id: "catan", name: "Catan", min_players: 3, max_players: 4 };

const mountSheet = async () => {
  const wrapper = mount(GamePickerSheet, {
    props: { modelValue: false, games: [ikki, catan], "onUpdate:modelValue": (value: boolean) => wrapper.setProps({ modelValue: value }) },
    global: { plugins: [vuetify], stubs: { "v-bottom-sheet": { props: ["modelValue"], template: `<div v-if="modelValue"><slot/></div>` } } },
  });
  await wrapper.setProps({ modelValue: true });
  return wrapper;
};
type Wrapper = Awaited<ReturnType<typeof mountSheet>>;
const click = (wrapper: Wrapper, id: string) => wrapper.get(`[data-testid="${id}"]`).trigger("click");
const diceLabel = (wrapper: Wrapper) => wrapper.get('[data-testid="dice-label"]').text();
const roll = async (wrapper: Wrapper) => {
  await click(wrapper, "btn-roll");
  await vi.advanceTimersByTimeAsync(700);
};

describe("GamePickerSheet", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    // Como en el navegador, el aviso de "atrás" llega después (el historial de jsdom no convive con los timers falsos).
    vi.spyOn(window.history, "back").mockImplementation(() => {
      setTimeout(() => window.dispatchEvent(new PopStateEvent("popstate")));
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("los filtros cambian entre cuántos se sortea, y tocar la opción elegida la saca", async () => {
    const wrapper = await mountSheet();
    expect(diceLabel(wrapper)).toBe(GAME_PICKER_TEXT.ROLL(2));

    await click(wrapper, "filter-players-1");
    expect(diceLabel(wrapper)).toBe(GAME_PICKER_TEXT.ROLL(1));
    await click(wrapper, "filter-players-5");
    expect(diceLabel(wrapper)).toBe(GAME_PICKER_TEXT.NO_GAMES);
    expect(wrapper.get('[data-testid="btn-roll"]').attributes("disabled")).toBeDefined();
    await click(wrapper, "filter-players-5");
    expect(diceLabel(wrapper)).toBe(GAME_PICKER_TEXT.ROLL(2));
  });

  it("el dado rueda y recién después muestra el juego; Otro da uno distinto", async () => {
    const wrapper = await mountSheet();

    await click(wrapper, "btn-roll");
    expect(wrapper.find(".dice.rolling").exists()).toBe(true);
    expect(wrapper.find('[data-testid="picker-result"]').exists()).toBe(false);
    await vi.advanceTimersByTimeAsync(700);
    expect(wrapper.find(".dice.rolling").exists()).toBe(false);
    const first = wrapper.get('[data-testid="picker-result"]').text().includes("Ikki") ? "Ikki" : "Catan";

    expect(diceLabel(wrapper)).toBe(GAME_PICKER_TEXT.ROLL_AGAIN);
    await roll(wrapper);
    expect(wrapper.get('[data-testid="picker-result"]').text()).toContain(first === "Ikki" ? "Catan" : "Ikki");
  });

  it("cerrar con el dado rodando cancela el sorteo", async () => {
    const wrapper = await mountSheet();
    await click(wrapper, "btn-roll");
    await click(wrapper, "btn-close-picker");
    await vi.advanceTimersByTimeAsync(1000);
    await wrapper.setProps({ modelValue: true });

    expect(wrapper.find('[data-testid="picker-result"]').exists()).toBe(false);
  });

  it.each([["picker-add-game", "add-game"], ["picker-detail", "detail"]])("%s cierra la hoja y después avisa", async (button, event) => {
    const wrapper = await mountSheet();
    await click(wrapper, "filter-players-1");
    await roll(wrapper);

    await click(wrapper, button);
    expect(wrapper.emitted("update:modelValue")).toEqual([[false]]);
    expect(wrapper.emitted(event)).toBeUndefined();
    await vi.advanceTimersByTimeAsync(10);
    expect(wrapper.emitted(event)).toEqual([[ikki]]);
  });

  it("atrás cierra la hoja", async () => {
    const wrapper = await mountSheet();
    window.dispatchEvent(new PopStateEvent("popstate"));
    await flushPromises();

    expect(wrapper.emitted("update:modelValue")).toEqual([[false]]);
  });
});
