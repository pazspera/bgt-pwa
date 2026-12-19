# Notificaciones

Una campana en la barra de arriba, al lado del avatar, con una sola lista para todas las notificaciones.

| Etapa | Estado | Qué |
|---|---|---|
| 1 | implementada (0.0.36) | La campana, la lista y los avisos que genera la app |
| 2 | cuando haya una notificación real | Las que manda la API |
| 3 | más adelante | Push: avisar con la app cerrada. Pide permiso; en iPhone, solo con la app instalada |

## Etapa 1: avisos de la app

| Aviso | Cuándo aparece | Cuándo se va |
|---|---|---|
| Sin conexión (0.0.37) | En Ludoteca, si se ve la copia guardada | Al volver la conexión o salir de Ludoteca |
| Versión nueva (0.0.37) | Al descargarse una versión nueva | Al actualizar, o al cerrar la app del todo y volver a abrirla |
| Instalar la app | Ver abajo | Al instalarla o con **Ahora no** |

Leer un aviso apaga el punto, pero no lo saca de la lista. En las páginas sin barra (inicio, sin acceso) no hay campana.

### Instalar la app

La genera la app, no la API: solo el navegador sabe si se puede instalar o si ya está instalada. Es **por dispositivo**, así
que le sirve también a quien ya tenía cuenta y cambia de teléfono.

- Solo en el celular y si no se abrió como app instalada.
- **Android (Chrome)**: el botón **Instalar** abre el instalador del sistema. Aparece cuando Chrome manda
  `beforeinstallprompt`, que necesita un certificado de confianza (en el lab, la CA importada).
- **iPhone**: Apple no permite el botón; se muestran los pasos.
- Abrir la lista la marca como leída. Con **Ahora no** se va y no vuelve en ese dispositivo; la opción queda en el menú de la cuenta.

## Etapa 2: las de la API (propuesta)

- Tabla `notification`: `user_id`, `type`, `data` (JSON), `created_at`, `read_at`.
- `GET /notifications` y marcarlas como leídas.
- La API manda el tipo y los datos; la app arma el texto y el botón, e ignora los tipos que no conoce.
- Se consultan al abrir la app y al volver a primer plano.
- En la app, se suman a la lista de `src/composables/useNotifications.ts`.

La primera podría ser el pedido de vínculo de un jugador (a validar con Paz; ver el diseño de ludotecas compartidas en bgt-api).
