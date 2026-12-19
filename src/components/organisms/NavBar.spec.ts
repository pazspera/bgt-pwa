import { it, describe, beforeEach, expect, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { router } from "@/tests/utils/createRouterMock";
import { nextTick } from "vue";
import { createVuetifyForTest } from "@/tests/utils/createVuetifyForTest";
import { mockViewportForVueUse } from "@/tests/utils/mockViewportForVueUse";
import { expectNavigationLinks } from "@/tests/utils/expectNavigationLinks";
import { NavigationLinkStub } from "@/tests/utils/stubNavigationLink";
import { VAppBar, VNavigationDrawer, VBtn, VRow, VContainer, VList, VTooltip, VChip } from "vuetify/components";
import { createPinia, setActivePinia } from "pinia";
import NavBar from "./NavBar.vue";
import { faBars } from "@fortawesome/free-solid-svg-icons";


const vuetify = createVuetifyForTest({ VAppBar, VNavigationDrawer, VBtn, VRow, VContainer, VList, VTooltip, VChip });
const faBarsText = faBars.iconName;

const pinia = createPinia();

// Data to verify NavigationLinks
const expectedTo = [
  { name: "BoardGames" },
  { name: "Players" },
  { name: "Games" },
];
const expectedText = ["Ludoteca", "Jugadores", "Partidas"];

const mountNavbar = (compact = false) => {
  return mount(NavBar, {
    props: { compact },
    global: {
      plugins: [vuetify, pinia],
      stubs: {
        "v-app-bar": {
          template: `
            <div v-bind="$attrs">
              <slot/>
            </div>
          `
        },
        "v-navigation-drawer": {
          template: `
            <div v-bind="$attrs">
              <slot/>
            </div>
          `
        },
        NavigationLink: NavigationLinkStub,
        NotificationBell: true,
        UserMenu: { name: "UserMenu", template: `<div data-testid="user-menu" />` },
      }
    }
  })
}

const setupNavbarTest = (viewportWidth = 1200, compact = false) => {
  setActivePinia(pinia);
  mockViewportForVueUse(viewportWidth);
  const wrapper = mountNavbar(compact);
  const vAppBar = wrapper.find('[data-testid="app-bar"]');
  const vNavigationDrawer = wrapper.find('[data-testid="navigation-drawer"]');
  return { wrapper, vAppBar, vNavigationDrawer };
}

describe("NavBar Desktop", ()=> {
  let wrapper;
  let vAppBar;
  let vNavigationDrawer;

  beforeEach(()=> {
    ({ wrapper, vAppBar, vNavigationDrawer } = setupNavbarTest(1200));
  })

  it("renders desktop layout at (min-width: 1024px)", async ()=> {
    // checks desktop layout
    expect(window.innerWidth).toBeGreaterThanOrEqual(1024);
    await nextTick();
    // desktopNavLinks should be visible
    // nav-drawer-icons and vNavigationDrawers should not
    const desktopNavLinks = wrapper.find('[data-testid="desktop-nav-links"]');
    const navDrawerIcons = wrapper.find('[data-testid="nav-drawer-icons"]');

    expect(desktopNavLinks.exists()).toBe(true);
    expect(navDrawerIcons.exists()).toBe(false);
  });
  
  it("renders all navigation links in desktop layout (min-width: 1024px)", ()=> {
    expect(window.innerWidth).toBeGreaterThanOrEqual(1024);
    expectNavigationLinks(vAppBar, expectedTo, expectedText);
  });

  it("muestra el menú de usuario en escritorio", ()=> {
    expect(vAppBar.findAll('[data-testid="user-menu"]')).toHaveLength(1);
  });
})

describe("NavBar Mobile", ()=> {
  let wrapper;
  let vAppBar;
  let vNavigationDrawer;

  // has to be set at 769px, on 768px Navbar is not rendered
  beforeEach(()=> {
    ({ wrapper, vAppBar, vNavigationDrawer } = setupNavbarTest(769));
  })

  it("renders mobile/tablet layout when isDesktop is false (769px)", () => {
    // nav-drawer-icons and vNavigationDrawer should render
    // desktop-nav-links shouldn't
    const navDrawerIcons = vAppBar.find('[data-testid="nav-drawer-icons"]');

    expect(navDrawerIcons.exists()).toBe(true);
    expect(vNavigationDrawer.exists()).toBe(true);
    expect(vAppBar.find('[data-testid="desktop-nav-links"]').exists()).toBe(false);
  });

  it("mobile toggle is visible when isDesktop is false (769px))", ()=> {
    const mobileToggler = vAppBar.find('[data-testid="mobile-toggler"]');
    expect(mobileToggler.exists()).toBe(true);

    expect(window.innerWidth).toBeLessThanOrEqual(1023);
    expect(mobileToggler.exists()).toBe(true);
  });

  it("muestra el menú de usuario en tablet", ()=> {
    expect(vAppBar.findAll('[data-testid="user-menu"]')).toHaveLength(1);
  });
})

describe("NavBar compact (celular)", ()=> {
  it("muestra solo el logo y el menú de usuario, en una barra baja", ()=> {
    const { wrapper, vAppBar, vNavigationDrawer } = setupNavbarTest(390, true);

    expect(wrapper.findComponent({ name: "Logo" }).exists()).toBe(true);
    expect(vAppBar.findAll('[data-testid="user-menu"]')).toHaveLength(1);
    expect(vAppBar.attributes("height")).toBe("48");
    expect(wrapper.find('[data-testid="mobile-toggler"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="desktop-nav-links"]').exists()).toBe(false);
    expect(vNavigationDrawer.exists()).toBe(false);
    // Las secciones están en BottomNavigation: esta barra no es de navegación.
    expect(vAppBar.attributes("role")).toBeUndefined();
  });
})

describe("NavBar Drawer", ()=> {
  let wrapper;
  let vAppBar;
  let vNavigationDrawer;
  let mobileToggler;

  beforeEach(()=> {
    ({ wrapper, vAppBar, vNavigationDrawer } = setupNavbarTest(768));
    mobileToggler = vAppBar.find('[data-testid="mobile-toggler"]');
  })

  it("toggles drawer open and close when mobile-toggler is clicked", async ()=> {
    // the attributes returns a string, it was causing the test to fail
    const isDrawerOpen = ()=> vNavigationDrawer.attributes("modelvalue") === "true"; 

    // initial state of drawer: closed
    expect(isDrawerOpen()).toBe(false);

    // click to open drawer
    await mobileToggler.trigger("click");
    await nextTick();
    expect(isDrawerOpen()).toBe(true);

    // click to close drawer
    await mobileToggler.trigger("click");
    await nextTick();
    expect(isDrawerOpen()).toBe(false);
  });
  
  it("renders all navigation links in drawer layout at (max-width: 768px)", ()=> {
    expect(window.innerWidth).toBeLessThanOrEqual(768);
    expectNavigationLinks(vNavigationDrawer, expectedTo, expectedText);
  });

  it("closes drawer when navigation link is clicked", async ()=> {
    const { wrapper, vNavigationDrawer } = setupNavbarTest(800);
    wrapper.vm.drawer = true;
    const allDrawerLinks = vNavigationDrawer.findAll('[data-testid="navigation-link"]');
    const boardGameLink = allDrawerLinks.find(w => w.text().includes("Ludoteca"));

    if (!boardGameLink.exists()) {
      throw new Error("No se encontró el link 'Ludoteca' en el drawer. Revisa el setup de mockViewport o el DOM.");
    }

    await boardGameLink.trigger("click");
    await nextTick();

    expect(wrapper.vm.drawer).toBe(false);
  });
})
 
describe("NavBar Shared", ()=> {
  let wrapper;
  let vAppBar;
  let vNavigationDrawer;

  beforeEach(()=> {
    ({ wrapper, vAppBar, vNavigationDrawer } = setupNavbarTest());
  })

  it("renders logo component", ()=> {
    const logo = wrapper.findComponent({ name: "Logo"});
    expect(logo.exists()).toBe(true);
  });

  it("navbar has role='navigation' and aria-label", ()=> {
    expect(vAppBar.attributes("role")).toBe("navigation");
    expect(vAppBar.attributes("aria-label")).toBe("Navegación principal");
  });
})



