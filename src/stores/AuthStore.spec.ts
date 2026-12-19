import { describe, it, expect, beforeEach } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useAuthStore } from "@/stores/AuthStore";

const testUser = {
  name: "Ana Pérez",
  username: "ana",
  email: "ana@example.com",
};

beforeEach(() => {
  localStorage.clear();
  // Pinia nuevo por test: el store setup se ejecuta una vez por instancia,
  // así un store nuevo simula la recarga de la app.
  setActivePinia(createPinia());
});

describe("AuthStore: persistencia del usuario", () => {
  it("setUser guarda el usuario en localStorage", () => {
    const store = useAuthStore();

    store.setUser(testUser);

    expect(JSON.parse(localStorage.getItem("user")!)).toEqual(testUser);
  });

  it("un store nuevo (simulando recarga) lee el usuario de localStorage", () => {
    useAuthStore().setUser(testUser);

    setActivePinia(createPinia());
    const store = useAuthStore();

    expect(store.user).toEqual(testUser);
  });

  it("setUser(null) borra el usuario de localStorage", () => {
    const store = useAuthStore();
    store.setUser(testUser);

    store.setUser(null);

    expect(store.user).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
  });

  it("clearTokens borra el usuario del store y de localStorage", () => {
    const store = useAuthStore();
    store.setUser(testUser);

    store.clearTokens();

    expect(store.user).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
  });

  it("un JSON corrupto en localStorage no rompe: usuario null", () => {
    localStorage.setItem("user", "{no-es-json");

    const store = useAuthStore();

    expect(store.user).toBeNull();
  });
});
