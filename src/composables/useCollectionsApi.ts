import * as CollectionApiService from "@/api/collectionApiService";
import { ref, type Ref } from "vue";
import { loadSavedCollection, saveCollection } from "@/utils/savedCollection";
import { CollectionsApiResponse, CollectionsListResponse } from "@/types/domain/collectionsApi";

export function useCollectionsApi() {
  const collection: Ref<CollectionsApiResponse[]> = ref([]);
  // Id de la ludoteca principal: null si el usuario todavía no tiene (la respuesta viene solo con games: []).
  const collectionId: Ref<string | null> = ref(null);
  const totalBoardgames: Ref<number> = ref(0);
  const loading: Ref<boolean> = ref(false);
  const errorFetchCollections: Ref<string | null> = ref(null);

  // Fecha de la copia que se está mostrando por falta de conexión; null si lo que se ve es de la API.
  const offlineSince: Ref<string | null> = ref(null);

  const showCollection = (data: CollectionsListResponse) => {
    const games = data.games ?? [];
    collectionId.value = data.id ?? null;
    totalBoardgames.value = games.length;
    collection.value = games;
  };

  // Si hay dos pedidos a la vez, solo vale el último: una respuesta vieja no pisa a la nueva.
  let lastRequest = 0;

  const fetchCollections = async () => {
    const request = ++lastRequest;
    loading.value = true;
    errorFetchCollections.value = null;

    try {
      const fetchedCollection: CollectionsListResponse = await CollectionApiService.getCollections();
      if (request !== lastRequest) return;

      showCollection(fetchedCollection);
      offlineSince.value = null;
      saveCollection(fetchedCollection);
    } catch (err) {
      if (request !== lastRequest) return;

      const isOffline = !navigator.onLine || err.cause instanceof TypeError;
      const saved = isOffline ? loadSavedCollection() : null;
      if (saved) {
        showCollection(saved.data);
        offlineSince.value = saved.savedAt;
        return;
      }
      errorFetchCollections.value = err.message;
    } finally { 
      if (request === lastRequest) loading.value = false;
    }
  };

  return { collection, collectionId, totalBoardgames, loading, errorFetchCollections, offlineSince, fetchCollections };
}