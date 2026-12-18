import { ref, type Ref } from "vue";
import { useServerTime } from "./useServerTime";
import { API_ERROR_MESSAGES } from "@/constants/apiErrorMessages";
import { apiClient } from "@/utils/apiClient";

export function useCheckDbHealth() {
  const BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const uri = BASE_URL + "v1/health";

  const { syncWithServer } = useServerTime();
  const statusMessage: Ref<string> = ref("");

  const checkHealth = async () => {
    try {
      const response = await apiClient(uri, {
        method: "GET",
      });

      if(!response.ok) {
        statusMessage.value = API_ERROR_MESSAGES.HEALTH_ERROR(response.status);
        return false;
      }

      // gets the serverDate and syncs it to use on the whole app
      let data = await response.json();
      const serverDate = data.serverTime;
      syncWithServer(serverDate);

      return true;
    } catch {
      statusMessage.value = API_ERROR_MESSAGES.HEALTH_NETWORK_ERROR;
      return false;
    }
  }

  return { checkHealth, statusMessage }; 
}