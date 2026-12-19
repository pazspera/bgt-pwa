import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import { VContainer, VTextField, VBtn, VSheet, VAlert, VChip, VRow, VCol, VProgressCircular } from "vuetify/components";
import * as BoardgameApiService from "@/api/boardgameApiService";
import * as CollectionApiService from "@/api/collectionApiService";
import AddBoardgameSheet from "./AddBoardgameSheet.vue";
import { AddBoardgameSheetText } from "@/constants/ui_text/AddBoardgameSheet";
import type { BoardgameSearchResult } from "@/types/domain/collectionsApi";
import type { VueWrapper } from "@vue/test-utils";

const vuetify = createVuetifyForTest({ VContainer, VTextField, VBtn, VSheet, VAlert, VChip, VRow, VCol, VProgressCircular });

const catan: BoardgameSearchResult = {
  id: "catan-id",
  name: "Catan",
  year_published: 1995,
  is_expansion: false,
  created_at: "",
  updated_at: "",
};

const mountSheet = (options: Record<string, any> = {}) => mount(AddBoardgameSheet, {
  props: {
    modelValue: true,
    existingBoardgameIds: [],
    ...options.props || {},
  },
  global: {
    plugins: [vuetify],
    stubs: {
      "v-bottom-sheet": {
        template: `<div v-bind="$attrs"><slot/></div>`,
      },
      "v-text-field": {
        emits: ["update:modelValue"],
        props: ["modelValue", "label"],
        template: `
          <div class="v-text-field-stub" :data-testid="$attrs['data-testid']">
            <input type="text" :value="modelValue" @input="$emit('update:modelValue', $event.target.value)" />
          </div>
        `,
      },
      "v-btn": {
        emits: ["click"],
        template: `<button v-bind="$attrs" @click="$emit('click')"><slot/></button>`,
      },
    },
  },
});

const setSearchValue = async (wrapper: VueWrapper<any>, value: string) => {
  const input = wrapper.get('[data-testid="boardgame-search-input"] input');
  await input.setValue(value);
};

const buscar = async (wrapper: VueWrapper<any>, term: string) => {
  await setSearchValue(wrapper, term);
  await vi.advanceTimersByTimeAsync(300);
  await flushPromises();
};

describe("AddBoardgameSheet", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("al abrir muestra la invitación a escribir", () => {
    const wrapper = mountSheet();

    expect(wrapper.get('[data-testid="search-idle"]').text()).toBe(AddBoardgameSheetText.states.minChars);
  });

  it("con menos de 2 letras no busca", async () => {
    const spy = vi.spyOn(BoardgameApiService, "searchBoardgames");
    const wrapper = mountSheet();

    await setSearchValue(wrapper, "c");
    await vi.advanceTimersByTimeAsync(300);

    expect(spy).not.toHaveBeenCalled();
    expect(wrapper.find('[data-testid="search-idle"]').exists()).toBe(true);
  });

  it("busca desde 2 letras y muestra los resultados con nombre y año", async () => {
    vi.spyOn(BoardgameApiService, "searchBoardgames").mockResolvedValue([catan]);
    const wrapper = mountSheet();

    await buscar(wrapper, "catan");

    const row = wrapper.get('[data-testid="boardgame-search-result"]');
    expect(row.text()).toContain("Catan · 1995");
    expect(row.find('[data-testid="btn-add-boardgame"]').exists()).toBe(true);
  });

  it("sin resultados muestra el mensaje con el nombre buscado", async () => {
    vi.spyOn(BoardgameApiService, "searchBoardgames").mockResolvedValue([]);
    const wrapper = mountSheet();

    await buscar(wrapper, "zzz");

    expect(wrapper.get('[data-testid="search-no-results"]').text()).toBe(AddBoardgameSheetText.states.noResults("zzz"));
  });

  it("marca las expansiones", async () => {
    vi.spyOn(BoardgameApiService, "searchBoardgames").mockResolvedValue([
      { ...catan, id: "expansion-id", name: "Catan: Ciudades & Mercaderes", is_expansion: true },
    ]);
    const wrapper = mountSheet();

    await buscar(wrapper, "catan");

    expect(wrapper.get('[data-testid="expansion-chip"]').text()).toBe(AddBoardgameSheetText.result.expansion);
  });

  it("un juego ya en la ludoteca muestra 'En tu ludoteca' en vez de Agregar", async () => {
    vi.spyOn(BoardgameApiService, "searchBoardgames").mockResolvedValue([catan]);
    const wrapper = mountSheet({ props: { existingBoardgameIds: [catan.id] } });

    await buscar(wrapper, "catan");

    const row = wrapper.get('[data-testid="boardgame-search-result"]');
    expect(row.get('[data-testid="in-collection-mark"]').text()).toContain(AddBoardgameSheetText.result.inCollection);
    expect(row.find('[data-testid="btn-add-boardgame"]').exists()).toBe(false);
  });

  it("agregar un juego llama a la API, lo marca y emite 'added'", async () => {
    vi.spyOn(BoardgameApiService, "searchBoardgames").mockResolvedValue([catan]);
    const addSpy = vi.spyOn(CollectionApiService, "addBoardgameToPrimary").mockResolvedValue();
    const wrapper = mountSheet();

    await buscar(wrapper, "catan");
    await wrapper.get('[data-testid="btn-add-boardgame"]').trigger("click");
    await flushPromises();

    expect(addSpy).toHaveBeenCalledOnce();
    expect(addSpy).toHaveBeenCalledWith(catan.id);
    expect(wrapper.emitted("added")).toEqual([[catan]]);

    const row = wrapper.get('[data-testid="boardgame-search-result"]');
    expect(row.find('[data-testid="in-collection-mark"]').exists()).toBe(true);
    expect(row.find('[data-testid="btn-add-boardgame"]').exists()).toBe(false);
  });

  it("si agregar falla muestra el error y deja reintentar", async () => {
    vi.spyOn(BoardgameApiService, "searchBoardgames").mockResolvedValue([catan]);
    vi.spyOn(CollectionApiService, "addBoardgameToPrimary").mockRejectedValue(
      new Error("Error 500: No se pudo agregar el juego a la ludoteca"),
    );
    const wrapper = mountSheet();

    await buscar(wrapper, "catan");
    await wrapper.get('[data-testid="btn-add-boardgame"]').trigger("click");
    await flushPromises();

    expect(wrapper.get('[data-testid="add-error"]').text()).toContain("Error 500");
    expect(wrapper.find('[data-testid="in-collection-mark"]').exists()).toBe(false);
    expect(wrapper.emitted("added")).toBeUndefined();
    // el botón vuelve a estar habilitado para reintentar
    expect(wrapper.get('[data-testid="btn-add-boardgame"]').attributes("disabled")).toBeUndefined();
  });

  it("el botón cerrar emite update:modelValue false", async () => {
    const wrapper = mountSheet();

    await wrapper.get('[data-testid="btn-close-sheet"]').trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([[false]]);
  });

  it("deja agregar un segundo juego mientras el primero se está guardando", async () => {
    vi.spyOn(BoardgameApiService, "searchBoardgames").mockResolvedValue([
      catan,
      { ...catan, id: "carcassonne-id", name: "Carcassonne" },
    ]);
    const addSpy = vi.spyOn(CollectionApiService, "addBoardgameToPrimary").mockImplementation(() => new Promise(() => {}));
    const wrapper = mountSheet();

    await buscar(wrapper, "ca");
    const buttons = wrapper.findAll('[data-testid="btn-add-boardgame"]');
    await buttons[0].trigger("click");
    await buttons[1].trigger("click");

    expect(addSpy.mock.calls).toEqual([[catan.id], ["carcassonne-id"]]);
  });

  it("si el alta falla con la hoja ya cerrada emite 'add-failed'", async () => {
    vi.spyOn(BoardgameApiService, "searchBoardgames").mockResolvedValue([catan]);
    let fail: (err: Error) => void = () => {};
    vi.spyOn(CollectionApiService, "addBoardgameToPrimary").mockImplementation(
      () => new Promise((_, reject) => { fail = reject; }),
    );
    const wrapper = mountSheet();

    await buscar(wrapper, "catan");
    await wrapper.get('[data-testid="btn-add-boardgame"]').trigger("click");
    await wrapper.setProps({ modelValue: false });
    fail(new Error("Error 500"));
    await flushPromises();

    expect(wrapper.emitted("add-failed")).toEqual([["Error 500"]]);
  });
});
