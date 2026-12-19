import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mount } from "@vue/test-utils";
import { defineComponent, nextTick } from "vue";
import { createVuetify } from "vuetify";
import { useThemeColor } from "./useThemeColor";

const themeColor = () => document.querySelector('meta[name="theme-color"]')!.getAttribute("content");

beforeEach(() => {
  document.head.innerHTML = '<meta name="theme-color" content="#000000">';
});

afterEach(() => {
  document.head.innerHTML = "";
});

describe("useThemeColor", () => {
  it("usa el color de las barras de la app y sigue al tema", async () => {
    const vuetify = createVuetify({
      theme: {
        defaultTheme: "darkTheme",
        themes: {
          darkTheme: { dark: true, colors: { surface: "#36453D" } },
          lightTheme: { dark: false, colors: { surface: "#FCFFFE" } },
        },
      },
    });
    mount(defineComponent({ setup: () => { useThemeColor(); return () => null; } }), { global: { plugins: [vuetify] } });
    expect(themeColor()).toBe("#36453D");

    vuetify.theme.change("lightTheme");
    await nextTick();
    expect(themeColor()).toBe("#FCFFFE");
  });
});
