import { describe, it, beforeEach, afterEach, vi, expect } from "vitest";
import * as CollectionApiService from "@/api/collectionApiService";
import { API_ERROR_MESSAGES } from "@/constants/apiErrorMessages";
import { mockCollectionsListResponse, mockCollectionsEmptyListResponse, mockCollectionsNoCollectionResponse } from "@/mocks/data/collectionsApi";
import { useCollectionsApi } from "./useCollectionsApi";
import { expectSharedInitialState, expectLoadingState, expectSharedEndState } from "@/tests/utils/apiComposables";

describe("fetchCollections", ()=> {
  afterEach(()=> {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  })

  it("success: loads all boardgames, updates loading and error", async()=> {
    // desestructurar lo que viene de fetchCollections
    // ESPIAR LA FUNCION DE LA API
    // check valor inicial: collection, totalBoardgames, loading y errorFetchCollections
    // llamada a fetchCollections
    // expectLoadingState
    // await la promesa de fetchCollections
    // expectSharedEndState
    // expect collection sea igual a mockCollectionsListResponse, totallBoardgames matchee el length de .games, que error sea null

    const spyGetCollections = vi.spyOn(CollectionApiService, "getCollections").mockResolvedValueOnce(mockCollectionsListResponse); 

    const { collection, totalBoardgames, loading, errorFetchCollections, fetchCollections } = useCollectionsApi();

    expectSharedInitialState(loading.value, errorFetchCollections.value);
    expect(collection.value).toEqual([]);
    expect(totalBoardgames.value).toEqual(0);

    const response = fetchCollections();
    expectLoadingState(loading.value, errorFetchCollections.value);
    
    try {
      await response;
    } catch (error) { }

    expectSharedEndState(spyGetCollections, loading.value);
    expect(errorFetchCollections.value).toBeNull();
    expect(collection.value).toEqual(mockCollectionsListResponse.games);
  });
  
  it("success no collections: updates loading and error, collections is an empty list", async()=> {
    // mockear la función de CollectionApiService, no global
    // desestructurar el composable
    // checkinitial state
    // llamar a la función
    // check loading state
    // await la promise
    // check end state
    // check que no haya error y que collections sea []
    const spyGetCollections = vi.spyOn(CollectionApiService, "getCollections").mockResolvedValueOnce(mockCollectionsEmptyListResponse);

    const { collection, totalBoardgames, loading, errorFetchCollections, fetchCollections } = useCollectionsApi();

    expectSharedInitialState(loading.value, errorFetchCollections.value);
    expect(collection.value).toEqual([]);
    expect(totalBoardgames.value).toEqual(0);

    const response = fetchCollections();
    expectLoadingState(loading.value, errorFetchCollections.value);

    try {
      await response;
    } catch (error) {}

    expectSharedEndState(spyGetCollections, loading.value);
    expect(errorFetchCollections.value).toBeNull();
    expect(collection.value).toEqual([]);
    expect(totalBoardgames.value).toBe(0);
  });
  
  it("error(500): updates loading and error, boardames is empty", async()=> {
    // mockear la función throws error GET_COLLECTIONS_FAILED
    // desestructurar el composable
    // check initial state
    // llamar a la función
    // check loading state
    // await función con reject.toThrow
    // check end state
    // check error que matchee el error del throw
    const spyGetCollections = vi.spyOn(CollectionApiService, "getCollections").mockRejectedValueOnce(new TypeError(API_ERROR_MESSAGES.GET_COLLECTIONS_FAILED(500)));

    const { collection, totalBoardgames, loading, errorFetchCollections, fetchCollections } = useCollectionsApi();
    
    expectSharedInitialState(loading.value, errorFetchCollections.value);

    const response = fetchCollections();
    expectLoadingState(loading.value, errorFetchCollections.value);

    await response;

    expectSharedEndState(spyGetCollections, loading.value);
    expect(errorFetchCollections.value).toBe(API_ERROR_MESSAGES.GET_COLLECTIONS_FAILED(500));
    expect(totalBoardgames.value).toBe(0);
    expect(collection.value).toEqual([]);
  });

  it("network error: updates loading and error, boardames is empty", async()=> {
    const getCollectionsSpy = vi.spyOn(CollectionApiService, "getCollections").mockRejectedValueOnce(new Error(API_ERROR_MESSAGES.NETWORK_ERROR));

    const { collection, totalBoardgames, loading, errorFetchCollections, fetchCollections } = useCollectionsApi();

    expectSharedInitialState(loading.value, errorFetchCollections.value);

    const response = fetchCollections();
    expectLoadingState(loading.value, errorFetchCollections.value);

    await response;

    expectSharedEndState(getCollectionsSpy, loading.value);
    expect(errorFetchCollections.value).toBe(API_ERROR_MESSAGES.NETWORK_ERROR);
    expect(collection.value).toEqual([]);
    expect(totalBoardgames.value).toBe(0);
  });

  it("success: expone el id de la ludoteca", async()=> {
    vi.spyOn(CollectionApiService, "getCollections").mockResolvedValueOnce(mockCollectionsListResponse);

    const { collectionId, fetchCollections } = useCollectionsApi();
    await fetchCollections();

    expect(collectionId.value).toBe(mockCollectionsListResponse.id);
  });

  it("sin ludoteca (la API responde 200 con solo games: []): collectionId es null", async()=> {
    vi.spyOn(CollectionApiService, "getCollections").mockResolvedValueOnce(mockCollectionsNoCollectionResponse);

    const { collection, collectionId, totalBoardgames, errorFetchCollections, fetchCollections } = useCollectionsApi();
    await fetchCollections();

    expect(errorFetchCollections.value).toBeNull();
    expect(collectionId.value).toBeNull();
    expect(collection.value).toEqual([]);
    expect(totalBoardgames.value).toBe(0);
  });

  it("con dos pedidos a la vez vale el último aunque el primero responda después", async () => {
    let resolveFirst: (value: typeof mockCollectionsListResponse) => void = () => {};
    vi.spyOn(CollectionApiService, "getCollections")
      .mockImplementationOnce(() => new Promise((resolve) => { resolveFirst = resolve; }))
      .mockResolvedValueOnce(mockCollectionsListResponse);
    const { collection, loading, fetchCollections } = useCollectionsApi();

    const first = fetchCollections();
    await fetchCollections();
    resolveFirst({ games: [] });
    await first;

    expect(collection.value).toEqual(mockCollectionsListResponse.games);
    expect(loading.value).toBe(false);
  });
});

describe("fetchCollections sin conexión", () => {
  const networkError = () => new Error("Error", { cause: new TypeError("Failed to fetch") });

  beforeEach(() => {
    localStorage.setItem("id_token", `h.${btoa(JSON.stringify({ sub: "ana" }))}.f`);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("muestra la última ludoteca cargada y, al volver, la de la API", async () => {
    const getCollections = vi.spyOn(CollectionApiService, "getCollections").mockResolvedValueOnce(mockCollectionsListResponse);
    await useCollectionsApi().fetchCollections();

    const { collection, offlineSince, loading, errorFetchCollections, fetchCollections } = useCollectionsApi();
    getCollections.mockRejectedValueOnce(networkError());
    await fetchCollections();

    expect(collection.value).toEqual(mockCollectionsListResponse.games);
    expect(offlineSince.value).not.toBeNull();
    expect(errorFetchCollections.value).toBeNull();
    expect(loading.value).toBe(false);

    getCollections.mockResolvedValueOnce(mockCollectionsEmptyListResponse);
    await fetchCollections();

    expect(collection.value).toEqual([]);
    expect(offlineSince.value).toBeNull();
  });

  it("sin copia guardada muestra el error", async () => {
    vi.spyOn(CollectionApiService, "getCollections").mockRejectedValueOnce(networkError());
    const { offlineSince, errorFetchCollections, fetchCollections } = useCollectionsApi();
    await fetchCollections();

    expect(offlineSince.value).toBeNull();
    expect(errorFetchCollections.value).toBe("Error");
  });

  it("un error de la API no se tapa con la copia", async () => {
    const getCollections = vi.spyOn(CollectionApiService, "getCollections").mockResolvedValueOnce(mockCollectionsListResponse);
    const { offlineSince, errorFetchCollections, fetchCollections } = useCollectionsApi();
    await fetchCollections();
    getCollections.mockRejectedValueOnce(new Error("500", { cause: new Error("500") }));
    await fetchCollections();

    expect(offlineSince.value).toBeNull();
    expect(errorFetchCollections.value).toBe("500");
  });
});
