# -------- Build stage --------
FROM node:20-alpine AS builder
WORKDIR /app

# Dependencias primero → mejor cache de capas
COPY package*.json ./
RUN npm ci

# Solo lo que no cambia entre entornos se fija al construir. La configuración OIDC (VITE_OIDC_*) NO va en la imagen:
# la lee la app de /config.js, que genera docker/40-runtime-config.sh al arrancar con el entorno del contenedor.
ARG VITE_API_BASE_URL
ARG VITE_MOCK_API
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_MOCK_API=$VITE_MOCK_API

COPY . .
RUN npm run build

# -------- Runtime stage --------
FROM nginx:alpine
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /app/dist /usr/share/nginx/html
# Genera /usr/share/nginx/html/config.js con las VITE_OIDC_* del entorno del contenedor (corre antes que nginx)
COPY --chmod=755 docker/40-runtime-config.sh /docker-entrypoint.d/40-runtime-config.sh

# nginx:alpine procesa /etc/nginx/templates/*.template automáticamente
# con envsubst al arrancar el contenedor

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]