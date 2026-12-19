import * as UserApiService from "@/api/userApiService";
import { useDebouncedSearch } from "@/composables/useDebouncedSearch";

export function useUserSearch() {
  return useDebouncedSearch((term, signal) => UserApiService.searchUsers(term, signal));
}
