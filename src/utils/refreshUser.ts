import { useAuthStore } from '@/stores/AuthStore';
import { apiClient } from '@/utils/apiClient';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// El usuario guardado en localStorage es solo el valor inicial: al abrir la app se pide de nuevo, para completar las
// sesiones que todavía no lo tenían guardado y para que los cambios (nombre, is_admin) no esperen al próximo login.
// Nunca falla: sin conexión o con la API caída queda el usuario guardado.
export async function refreshUser() {
  try {
    const res = await apiClient(`${API_BASE_URL}v1/users/me`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return;
    const user = await res.json();
    // Si la sesión se cerró mientras tanto, no volver a guardar el usuario. Se mira localStorage y no el store porque
    // logout() de utils/auth solo limpia localStorage.
    if (!localStorage.getItem('access_token')) return;
    useAuthStore().setUser(user);
  } catch {
    // ver arriba
  }
}
