import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { mockCollectionsListResponse } from "@/mocks/data/collectionsApi";
import { useAuthStore } from "@/stores/AuthStore";
import { saveCollection, loadSavedCollection } from "./savedCollection";

const signInAs = (sub: string) => localStorage.setItem("id_token", `h.${btoa(JSON.stringify({ sub }))}.f`);

describe("savedCollection", () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("devuelve la ludoteca guardada del mismo usuario", () => {
    signInAs("ana");
    saveCollection(mockCollectionsListResponse);

    expect(loadSavedCollection()?.data).toEqual(mockCollectionsListResponse);
  });

  it("no muestra la de otro usuario", () => {
    signInAs("ana");
    saveCollection(mockCollectionsListResponse);
    signInAs("beto");

    expect(loadSavedCollection()).toBeNull();
  });

  it("sin usuario no guarda nada", () => {
    saveCollection(mockCollectionsListResponse);

    expect(localStorage.length).toBe(0);
  });

  it("al soltar la sesión se borra", () => {
    signInAs("ana");
    saveCollection(mockCollectionsListResponse);

    useAuthStore().clearTokens();
    signInAs("ana");

    expect(loadSavedCollection()).toBeNull();
  });

  it("si no entra en el almacenamiento, no deja una copia vieja", () => {
    signInAs("ana");
    saveCollection(mockCollectionsListResponse);
    vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => { throw new DOMException("", "QuotaExceededError"); });

    saveCollection(mockCollectionsListResponse);

    expect(loadSavedCollection()).toBeNull();
  });
});
