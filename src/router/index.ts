import { createRouter, createWebHistory, type RouteRecordRaw } from "vue-router";
import BoardGamesView from "@/views/BoardGames/BoardGamesView.vue";
import CallbackView from "@/views/Callback/CallbackView.vue";
import { useAuthStore } from "@/stores/AuthStore";

export const routes: RouteRecordRaw[] = [
  {
    path: "/",
    name: "BoardGames",
    component: BoardGamesView,
  },
  {
    path: "/ludoteca/:id",
    name: "BoardgameDetail",
    component: () => import(/* webpackChunkName: "BoardgameDetail" */ "@/views/BoardGames/BoardgameDetailView.vue"),
  },
  {
    path: "/jugadores",
    name: "Players",
    component: () => import(/* webpackChunkName: "Players"*/ "@/views/Players/PlayersView.vue"),
  },
  {
    path: "/partidas",
    name: "Games",
    component: () => import(/*webpackChunkName: "Games" */ "@/views/Games/GamesView.vue"),
  },
  {
    path: "/tipografia",
    name: "Typography",
    component: () => import(/*webpackChunkName: "Tipografia" */"@/views/Typography.vue"),
  },
  {
    path: "/mi-cuenta",
    name: "Account",
    component: () => import(/*webpackChunkName: "Account" */"@/views/Account/AccountView.vue"),
  },
  {
    path: "/callback",
    name: "Callback",
    component: CallbackView,
    meta: { public: true, bare: true },
  },
  // Públicas y sin menú (bare): quien no tiene sesión o no tiene permiso no ve la app.
  {
    path: "/bienvenida",
    name: "Welcome",
    component: () => import(/*webpackChunkName: "Access" */"@/views/Access/WelcomeView.vue"),
    meta: { public: true, bare: true },
  },
  {
    path: "/sin-acceso",
    name: "AccessDenied",
    component: () => import(/*webpackChunkName: "Access" */"@/views/Access/AccessDeniedView.vue"),
    meta: { public: true, bare: true },
  },
  // Se dio de baja de BGT (la API responde 403 "Account deactivated"): sin menú, como "sin acceso".
  {
    path: "/cuenta-de-baja",
    name: "AccountDeactivated",
    component: () => import(/*webpackChunkName: "Account" */"@/views/Account/AccountDeactivatedView.vue"),
    meta: { public: true, bare: true },
  },
  {
    path: "/:catchAll(.*)*",
    name: "Not-Found",
    component: () => import(/*webpackChunkName: "Not-Found" */"@/views/NotFound.vue"),
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// Sin sesión: a la página de inicio (Entrar / Crear cuenta), recordando a dónde iba para volver después del login.
router.beforeEach((to) => {
  if (to.meta.public) return true;

  const authStore = useAuthStore();

  if (authStore.isAuthenticated) return true;

  sessionStorage.setItem('redirect_after_login', to.fullPath);
  return { name: "Welcome" };
});

export default router;
