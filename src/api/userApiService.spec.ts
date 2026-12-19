import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useAuthStore } from "@/stores/AuthStore";
import { API_ERROR_MESSAGES } from "@/constants/apiErrorMessages";
import { searchUsers } from "./userApiService";
import { linkPlayer, unlinkPlayer, createPlayer } from "./playerApiService";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const respond = (body: unknown, status = 200) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

beforeEach(() => {
  setActivePinia(createPinia());
  const authStore = useAuthStore();
  authStore.accessToken = "test-token";
  authStore.tokenExpiry = Date.now() + 60 * 60 * 1000;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("searchUsers", () => {
  it("busca con el texto codificado y devuelve los usuarios", async () => {
    const nico = { id: "u1", name: "Nico Prueba", username: "nico" };
    const fetchSpy = respond([nico]);

    expect(await searchUsers("ni&co")).toEqual([nico]);
    expect(fetchSpy.mock.calls[0][0]).toBe(`${API_BASE_URL}v1/users/search?q=ni%26co`);
  });

  it("avisa si falla, y deja pasar la cancelación", async () => {
    respond({}, 500);
    await expect(searchUsers("nico")).rejects.toThrow(API_ERROR_MESSAGES.SEARCH_USERS_FAILED(500));

    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new DOMException("cancelada", "AbortError"));
    await expect(searchUsers("nico")).rejects.toMatchObject({ name: "AbortError" });
  });
});

describe("vincular jugadores", () => {
  it("linkPlayer manda el user_id y devuelve el jugador", async () => {
    const linked = { id: "p1", name: "Papá", user_id: "u1", username: "nico", is_registered: true };
    const fetchSpy = respond(linked);

    expect(await linkPlayer("p1", "u1")).toEqual(linked);
    const [url, options] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}v1/players/p1/user`);
    expect(options).toMatchObject({ method: "PUT", body: JSON.stringify({ user_id: "u1" }) });
  });

  it("unlinkPlayer usa DELETE", async () => {
    const fetchSpy = respond({ id: "p1", name: "Papá", is_registered: false });

    await unlinkPlayer("p1");
    expect(fetchSpy.mock.calls[0][1]).toMatchObject({ method: "DELETE" });
  });

  it("un 409 dice que ese usuario ya tiene un jugador, al vincular y al crear", async () => {
    respond({}, 409);
    await expect(linkPlayer("p1", "u1")).rejects.toThrow(API_ERROR_MESSAGES.PLAYER_USER_TAKEN);

    respond({}, 409);
    await expect(createPlayer({ name: "Nico", user_id: "u1" })).rejects.toThrow(API_ERROR_MESSAGES.PLAYER_USER_TAKEN);
  });
});
