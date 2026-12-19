import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mount } from "@vue/test-utils";
import { VContainer, VTextField, VBtn, VSheet, VAlert } from "vuetify/components";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import * as UserApiService from "@/api/userApiService";
import { EditPlayerSheetText } from "@/constants/ui_text/EditPlayerSheet";
import type { PlayerApiResponse } from "@/types/domain/playerApi";
import EditPlayerSheet from "./EditPlayerSheet.vue";

const vuetify = createVuetifyForTest({ VContainer, VTextField, VBtn, VSheet, VAlert });

const papa: PlayerApiResponse = { id: "p1", name: "Papá", is_registered: false, created_at: "", updated_at: "" };
const linked: PlayerApiResponse = { ...papa, is_registered: true, user_id: "u1", username: "nico" };
const nico = { id: "u1", name: "Nico Prueba", username: "nico" };

const mountSheet = (props = {}) => mount(EditPlayerSheet, {
  props: { modelValue: true, player: papa, ...props },
  global: { plugins: [vuetify], stubs: { "v-bottom-sheet": { template: "<div><slot/></div>" } } },
});

type Wrapper = ReturnType<typeof mountSheet>;
const nameInput = (wrapper: Wrapper) => wrapper.get<HTMLInputElement>('[data-testid="input-player-name"] input');
const accountText = (wrapper: Wrapper) => wrapper.get('[data-testid="player-account-text"]').text();

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("EditPlayerSheet: cuenta de BGT", () => {
  it("sin vincular: busca un usuario y emite linkUser", async () => {
    const spy = vi.spyOn(UserApiService, "searchUsers").mockResolvedValue([nico]);
    const wrapper = mountSheet();
    expect(accountText(wrapper)).toBe(EditPlayerSheetText.account.none);

    await wrapper.get('[data-testid="btn-link-user"]').trigger("click");
    await wrapper.get('[data-testid="input-search-user"] input').setValue("@nico");
    await vi.advanceTimersByTimeAsync(300);
    expect(spy.mock.calls[0][0]).toBe("nico");

    await wrapper.get('[data-testid="user-search-result"]').trigger("click");
    expect(wrapper.emitted("linkUser")).toEqual([[{ id: "p1", user: nico }]]);
  });

  it("vinculado: muestra el usuario y permite desvincular", async () => {
    const wrapper = mountSheet({ player: linked });
    expect(accountText(wrapper)).toBe(EditPlayerSheetText.account.linked("nico"));

    await wrapper.get('[data-testid="btn-unlink-user"]').trigger("click");
    expect(wrapper.emitted("unlinkUser")).toEqual([[{ id: "p1" }]]);
  });

  it("vinculado a una cuenta dada de baja lo aclara", () => {
    const wrapper = mountSheet({ player: { ...linked, username: undefined } });

    expect(accountText(wrapper)).toBe(EditPlayerSheetText.account.linkedInactive);
  });

  it("al quedar vinculado cierra el buscador y no pisa el nombre que se estaba editando", async () => {
    const wrapper = mountSheet();
    await nameInput(wrapper).setValue("Papá nuevo");
    await wrapper.get('[data-testid="btn-link-user"]').trigger("click");

    await wrapper.setProps({ player: linked });

    expect(wrapper.find('[data-testid="input-search-user"]').exists()).toBe(false);
    expect(accountText(wrapper)).toBe(EditPlayerSheetText.account.linked("nico"));
    expect(nameInput(wrapper).element.value).toBe("Papá nuevo");
  });

  it("al reabrir el mismo jugador vuelve a mostrar su nombre", async () => {
    const wrapper = mountSheet();
    await wrapper.get('[data-testid="btn-cancel"]').trigger("click");
    await wrapper.setProps({ modelValue: false });
    await wrapper.setProps({ modelValue: true });

    expect(nameInput(wrapper).element.value).toBe("Papá");
  });
});
