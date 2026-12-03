// Configuración en runtime: al arrancar, el contenedor genera /config.js (window.__ENV__) a partir de sus variables
// de entorno (docker/40-runtime-config.sh). Así la misma imagen sirve para dev y prod, cambiando solo el entorno del
// contenedor. Sin valor en runtime (vite dev, tests, o variable no definida) se usa el de build (import.meta.env).
declare global {
  interface Window {
    __ENV__?: Record<string, string | undefined>;
  }
}

export function runtimeEnv(key: string): string | undefined {
  const fromRuntime = typeof window !== 'undefined' ? window.__ENV__?.[key] : undefined;
  if (fromRuntime) return fromRuntime;
  return (import.meta.env as unknown as Record<string, string | undefined>)[key];
}
