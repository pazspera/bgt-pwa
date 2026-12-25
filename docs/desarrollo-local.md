# Desarrollo local con login

Cómo correr el frontend en tu máquina (`npm run dev`, `http://localhost:3000`) con el login real de Authelia y la
API de desarrollo. Funciona desde la red del lab o conectado por WireGuard; desde otra red no.

## Cómo funciona

| Qué | Adónde va |
|---|---|
| Login y logout (el browser navega) | `https://auth.lonqui.local` |
| Pedido del token (`/auth/...`) | proxy de vite → `https://auth.lonqui.local` |
| API (`/api/...`) | proxy de vite → `https://bgt-api.lonqui.local`, o la de `DEV_API_TARGET` |

El token y la API pasan por el proxy de vite (`vite.config.ts`) porque Authelia solo acepta pedidos del browser
desde direcciones `https`, y `localhost:3000` es `http`.

## Requisitos

1. **Red del lab o WireGuard**, con el DNS del lab (Pi-hole): tu máquina tiene que resolver `*.lonqui.local`.
   Probá con `ping auth.lonqui.local` (tiene que responder).
2. **Usuario del lab** en el grupo `app-bgt-user` (o `app-bgt-admin` para las funciones de administración).
   Lo crea un administrador en `https://ldap.lonqui.local`.
3. **La CA del lab importada en el browser** (ver abajo).

## Importar la CA del lab en Chrome

Los sitios `*.lonqui.local` usan certificados firmados por una autoridad propia del lab, "Lonqui Lab Root CA".
El browser no la conoce, así que sin importarla el portal de login muestra "La conexión no es privada" y el login no
funciona.

El certificado está en este repo: [`docs/bgt-local-ca.crt`](bgt-local-ca.crt). También se baja de
<https://alta.lonqui.com.ar/certificado>, con los pasos para cada sistema. Es solo el certificado público.

> **Cambió el 2026-12-25.** Si tenías importada la anterior ("BGT Local Root CA"), importá esta y borrá la otra: ya no se usa.

1. Abrí `chrome://certificate-manager` (o Configuración → Privacidad y seguridad → Seguridad → **Administrar
   certificados**).
2. Entrá a **Instalados por ti** (*Installed by you*).
3. En **Certificados de confianza** (*Trusted certificates*), hacé clic en **Importar** y elegí
   `docs/bgt-local-ca.crt`.
4. Cerrá y volvé a abrir Chrome.
5. Probá entrar a `https://auth.lonqui.local`: tiene que abrir el portal sin advertencias.

Para verificar que importaste el archivo correcto, la huella SHA-256 es:

```
85:43:81:46:99:AA:98:47:51:3D:06:7F:72:8E:6A:56:FA:67:5C:CB:ED:F7:F1:A9:D1:1C:CD:DD:17:20:1A:58
```

> Esta CA está limitada a los dominios del lab: no sirve para emitir certificados de otros sitios. Cuando dejes de
> trabajar en el proyecto, la podés borrar de la misma pantalla.

Otros browsers: Brave y Edge tienen la misma pantalla (`brave://certificate-manager`, `edge://certificate-manager`).
Firefox usa su propio almacén: Configuración → Privacidad y seguridad → Certificados → **Ver certificados** →
**Autoridades** → **Importar**, y marcar "Confiar en esta CA para identificar sitios web".

## Configuración

```bash
cp .env.example .env.local
npm install
npm run dev
```

Abrí `http://localhost:3000` (tiene que ser exactamente esa dirección: es la única de desarrollo que Authelia acepta
para volver después del login). Al entrar te redirige al portal de `auth.lonqui.local`; después del login volvés a
la app.

La configuración del login sale solo de `.env.local` (la app no tiene valores por defecto). Si falta alguna
`VITE_OIDC_*`, el login no arranca y la consola muestra `Configuración de login incompleta: falta ...`.

## Con una API local

Para probar cambios de bgt-api sin desplegarlos, corré la API en tu máquina (README de bgt-api, «Desarrollo local») y agregá en
`.env.local`:

```bash
DEV_API_TARGET=http://localhost:8080
```

Reiniciá `npm run dev`. El login no cambia: la API local valida el mismo token que la de dev. Los datos son los de tu base
local. Para volver a la API de dev, borrá la línea.

## Problemas comunes

| Síntoma | Causa probable |
|---|---|
| "La conexión no es privada" en el portal | Falta importar la CA, o Chrome no se reinició |
| El portal no carga / `ERR_NAME_NOT_RESOLVED` | No estás en la red del lab o WireGuard no usa el DNS del lab |
| 403 en `*.lonqui.local` | Estás fuera de la red del lab (esos sitios solo aceptan la LAN) |
| Después del login, error de acceso denegado | Tu usuario no está en `app-bgt-user` / `app-bgt-admin` |
| `invalid redirect_uri` en el portal | No estás usando `http://localhost:3000` (otro puerto o `127.0.0.1`) |
| La app carga pero la API responde 401 | Token vencido o de otro entorno: cerrá sesión y volvé a entrar |
| Error de proxy en la consola de vite | Node no resuelve `*.lonqui.local`: revisá el DNS de tu máquina. Con `DEV_API_TARGET`, la API local no está corriendo |
