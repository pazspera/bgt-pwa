import * as CollectionApiService from "@/api/collectionApiService";
import { ref, type Ref } from "vue";
import { CollectionsApiResponse, CollectionsListResponse } from "@/types/domain/collectionsApi";

export function useCollectionsApi() {
  const collection: Ref<CollectionsApiResponse[]> = ref([]);
  // Id de la ludoteca principal: null si el usuario todavía no tiene (la respuesta viene solo con games: []).
  const collectionId: Ref<string | null> = ref(null);
  const totalBoardgames: Ref<number> = ref(0);
  const loading: Ref<boolean> = ref(false);
  const errorFetchCollections: Ref<string | null> = ref(null);

  // Si hay dos pedidos a la vez, solo vale el último: una respuesta vieja no pisa a la nueva.
  let lastRequest = 0;

  const fetchCollections = async () => {
    const request = ++lastRequest;
    loading.value = true;
    errorFetchCollections.value = null;

    try {
      const fetchedCollection: CollectionsListResponse = await CollectionApiService.getCollections();
      if (request !== lastRequest) return;

      const games = fetchedCollection.games ?? [];
      collectionId.value = fetchedCollection.id ?? null;
      totalBoardgames.value = games.length;
      collection.value = games;
    } catch (err) {
      if (request !== lastRequest) return;
      errorFetchCollections.value = err.message;
    } finally { 
      if (request === lastRequest) loading.value = false;
    }
  };

  return { collection, collectionId, totalBoardgames, loading, errorFetchCollections, fetchCollections };
}