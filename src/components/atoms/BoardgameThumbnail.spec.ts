import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import BoardgameThumbnail from "./BoardgameThumbnail.vue";

const mountThumbnail = (props: Record<string, unknown> = {}) => mount(BoardgameThumbnail, {
  props: {
    url: "https://cf.geekdo-images.com/catan_thumb.jpg",
    name: "Catan",
    ...props,
  },
});

describe("BoardgameThumbnail", () => {
  it("renderiza la imagen con los atributos pedidos", () => {
    const wrapper = mountThumbnail();

    const img = wrapper.get('[data-testid="boardgame-thumbnail-image"]');
    expect(img.attributes("src")).toBe("https://cf.geekdo-images.com/catan_thumb.jpg");
    expect(img.attributes("alt")).toBe("Catan");
    expect(img.attributes("loading")).toBe("lazy");
    expect(img.attributes("decoding")).toBe("async");
    expect(img.attributes("referrerpolicy")).toBe("no-referrer");
  });

  it("tiene tamaño fijo (cuadrado de 56 px por defecto)", () => {
    const wrapper = mountThumbnail();

    const container = wrapper.get('[data-testid="boardgame-thumbnail"]');
    expect(container.attributes("style")).toContain("width: 56px");
    expect(container.attributes("style")).toContain("height: 56px");
  });

  it("en modo fluid ocupa todo el ancho con el alto pedido", () => {
    const wrapper = mountThumbnail({ fluid: true, height: 120 });

    const container = wrapper.get('[data-testid="boardgame-thumbnail"]');
    expect(container.attributes("style")).toContain("width: 100%");
    expect(container.attributes("style")).toContain("height: 120px");
  });

  it("sin url muestra el ícono de respaldo", () => {
    const wrapper = mountThumbnail({ url: undefined });

    expect(wrapper.find('[data-testid="boardgame-thumbnail-image"]').exists()).toBe(false);
    expect(wrapper.find("svg").exists()).toBe(true);
  });

  it("una url que no es https muestra el ícono de respaldo", () => {
    const wrapper = mountThumbnail({ url: "http://insecure.example.com/x.jpg" });

    expect(wrapper.find('[data-testid="boardgame-thumbnail-image"]').exists()).toBe(false);
    expect(wrapper.find("svg").exists()).toBe(true);
  });

  it("una imagen que falla al cargar se reemplaza por el respaldo", async () => {
    const wrapper = mountThumbnail();

    await wrapper.get('[data-testid="boardgame-thumbnail-image"]').trigger("error");

    expect(wrapper.find('[data-testid="boardgame-thumbnail-image"]').exists()).toBe(false);
    expect(wrapper.find("svg").exists()).toBe(true);
  });
});