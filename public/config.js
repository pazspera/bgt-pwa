// En desarrollo (vite) queda vacío y la app usa import.meta.env. En el contenedor lo reemplaza
// docker/40-runtime-config.sh al arrancar, con las variables de entorno.
window.__ENV__ = {};
