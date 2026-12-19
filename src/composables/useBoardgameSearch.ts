import * as BoardgameApiService from "@/api/boardgameApiService";
import { useDebouncedSearch } from "@/composables/useDebouncedSearch";

export function useBoardgameSearch() {
  return useDebouncedSearch((name, signal) => BoardgameApiService.searchBoardgames(name, signal));
}
