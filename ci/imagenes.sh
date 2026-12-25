#!/usr/bin/env bash
# Build y publicación de la imagen de bgt-pwa (bgt-auth en ghcr), independiente del CI: el CI solo hace el login a ghcr y llama a este script.
# Tiene que poder correr igual en otro CI: nada propio de GitHub Actions acá, y `build` no usa credenciales.
#
#   ci/imagenes.sh version     imprime VERSION validada (X.Y.Z)
#   ci/imagenes.sh build       construye la imagen con tag VERSION
#   ci/imagenes.sh estado      imprime "nueva" o "publicada" (requiere login). Falla si el registry da otro error: nunca
#                              asume que el tag está libre.
#   ci/imagenes.sh publicar    docker push (requiere login; llamar solo si estado = nueva)
#
# Variables: REGISTRY (default: ghcr.io/pinic0), REVISION (default: git rev-parse HEAD).
set -euo pipefail

cd "$(dirname "$0")/.."

REGISTRY="${REGISTRY:-ghcr.io/pinic0}"
IMAGEN=bgt-auth

version() {
  local v
  v="$(tr -d '[:space:]' < VERSION)"
  [[ "$v" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "VERSION inválida: '$v' (se espera X.Y.Z)" >&2; return 1; }
  printf '%s\n' "$v"
}

build() {
  local v rev
  v="$(version)"
  rev="${REVISION:-$(git rev-parse HEAD)}"
  # Los VITE_* quedan fijos en la imagen y no son secretos. Los de login (VITE_OIDC_*) no van acá: los lee el contenedor al
  # arrancar. --pull: siempre las últimas node y nginx, aunque la máquina tenga otras guardadas.
  docker build --pull -t "$REGISTRY/$IMAGEN:$v" \
    --build-arg VITE_API_BASE_URL=/api/ \
    --build-arg VITE_MOCK_API=false \
    --label "org.opencontainers.image.source=https://github.com/pazspera/bgt-pwa" \
    --label "org.opencontainers.image.revision=$rev" \
    --label "org.opencontainers.image.version=$v" .
}

estado() {
  local v out
  v="$(version)"
  if out="$(docker manifest inspect "$REGISTRY/$IMAGEN:$v" 2>&1)"; then echo publicada; return 0; fi
  case "$out" in
    *"no such manifest"*|*"manifest unknown"*|*"not found"*) echo nueva ;;
    *) echo "ERROR consultando $REGISTRY por $IMAGEN:$v:" >&2; echo "$out" >&2; return 1 ;;
  esac
}

publicar() {
  local v
  v="$(version)"
  docker push "$REGISTRY/$IMAGEN:$v"
}

case "${1:-}" in
  version) version ;;
  build) build ;;
  estado) estado ;;
  publicar) publicar ;;
  *) echo "uso: $0 version|build|estado|publicar" >&2; exit 2 ;;
esac
