import { describe, it, expect, vi, beforeEach } from "vitest";
import { createPinia, setActivePinia } from "pinia";

vi.mock("@/utils/apiClient", () => ({ apiClient: vi.fn() }));

import { apiClient } from "@/utils/apiClient";
import { useAuthStore } from "@/stores/AuthStore";
import { refreshUser } from "./refreshUser";

const ana = { username: "ana", name: "Ana", email: "ana@example.com", is_admin: false };
const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  setActivePinia(createPinia());
  useAuthStore().setTokens({ access_token: "at", refresh_token: "rt", id_token: "it", expires_in: 3600 });
});

describe("refreshUser", () => {
  it("completa el usuario de una sesión que no lo tenía guardado", async () => {
    vi.mocked(apiClient).mockResolvedValue(respond(ana));

    await refreshUser();

    expect(useAuthStore().user).toEqual(ana);
    expect(JSON.parse(localStorage.getItem("user")!)).toEqual(ana);
  });

  it("actualiza is_admin si cambió desde el último login", async () => {
    useAuthStore().setUser(ana);
    vi.mocked(apiClient).mockResolvedValue(respond({ ...ana, is_admin: true }));

    await refreshUser();

    expect(useAuthStore().user.is_admin).toBe(true);
  });

  it("sin conexión o con la API caída conserva el usuario guardado", async () => {
    useAuthStore().setUser(ana);

    vi.mocked(apiClient).mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await refreshUser();
    expect(useAuthStore().user).toEqual(ana);

    vi.mocked(apiClient).mockResolvedValueOnce(respond("boom", 500));
    await refreshUser();
    expect(useAuthStore().user).toEqual(ana);
  });

  it("si la sesión se cerró mientras esperaba, no vuelve a guardar el usuario", async () => {
    vi.mocked(apiClient).mockImplementation(async () => {
      useAuthStore().clearTokens();
      return respond(ana);
    });

    await refreshUser();

    expect(useAuthStore().user).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
  });
});
