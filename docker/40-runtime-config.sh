#!/bin/sh
# Genera config.js (window.__ENV__) con la configuración del entorno: la misma imagen sirve para dev y prod.
# Lo ejecuta el entrypoint de nginx:alpine (/docker-entrypoint.d/) antes de arrancar nginx.
# Solo pasan las variables de esta lista (nunca todo el entorno: ahí podría haber secretos) y solo con caracteres
# seguros para una URL o un scope; si no, el contenedor no arranca.
set -eu

OUT=/usr/share/nginx/html/config.js
KEYS="VITE_OIDC_CLIENT_ID VITE_OIDC_REDIRECT_URI VITE_OIDC_SCOPE VITE_OIDC_AUTH_ENDPOINT VITE_OIDC_TOKEN_ENDPOINT VITE_OIDC_AUDIENCE VITE_OIDC_LOGOUT_URL"

{
  echo "// Generado al arrancar el contenedor (40-runtime-config.sh). No editar."
  echo "window.__ENV__ = {"
  for k in $KEYS; do
    eval "v=\${$k-}"
    [ -n "$v" ] || continue
    case "$v" in
      *[!A-Za-z0-9:/._~%?\&=+,\ -]*)
        echo "40-runtime-config.sh: valor con caracteres no permitidos en $k" >&2
        exit 1 ;;
    esac
    printf '  "%s": "%s",\n' "$k" "$v"
  done
  echo "};"
} > "$OUT.tmp"
mv "$OUT.tmp" "$OUT"
echo "40-runtime-config.sh: config.js generado"
