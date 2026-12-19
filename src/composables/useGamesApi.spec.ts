import { it, vi, describe, afterEach, expect } from "vitest";
import * as GamesApiService from "@/api/gameApiService";
import { useGamesApi } from "./useGamesApi";
import { mockNewGameRequest, mockCreatedGameResponse } from "@/mocks/data/gameApi";
import { API_ERROR_MESSAGES } from "@/constants/apiErrorMessages";
import { expectSharedInitialState, expectLoadingState, expectSharedEndState } from "@/tests/utils/apiComposables";

describe("useGamesApi", ()=> {
  afterEach(()=> {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  describe("saveGame", ()=> {

    it("success: saves new game, updates loading, no errors", async () => {
      // mockear respuesta del saved game
      // desestructurar useGamesApi con lo que necesito
      // check shared initial status
      // check que newGame sea null
      // hacer llamada a saveGame
      // check shared loading status
      // await la llamada
      // check shared end status
      // confirmar que new game sea igual a la rta mockeada
      // confirmar error en null
      const spyCreateGame = vi.spyOn(GamesApiService, "createGame").mockResolvedValueOnce(mockCreatedGameResponse);
      const { loading, errorSaveGame, newGame, saveGame } = useGamesApi();

      expectSharedInitialState(loading.value, errorSaveGame.value);
      expect(newGame.value).toBeNull();

      const result = saveGame(mockNewGameRequest);
      expectLoadingState(loading.value, errorSaveGame.value);

      await result;

      expectSharedEndState(spyCreateGame, loading.value);
      expect(newGame.value).toEqual(mockCreatedGameResponse);
      expect(errorSaveGame.value).toBeNull();
    });

    // para casos de error
    // mockear rta rejected con throw error correspondiente
    // desestructurar useGamesApi
    // expect initial state y que newGame sea null
    // guardar llamada a saveGame en const
    // expect loading state
    // await llamada en un try/catch
    // expect end state
    // confirmar que el error sea el mismo
    // confirmar que newGame sea null
    it("error: bad request (400)", async () => {
      const errorMessage = API_ERROR_MESSAGES.CREATE_GAME_ERROR(400);
      const spyCreateGame = vi.spyOn(GamesApiService, "createGame").mockRejectedValue(new Error(errorMessage));
      const { loading, errorSaveGame, newGame, saveGame } = useGamesApi();

      expectSharedInitialState(loading.value, errorSaveGame.value);
      expect(newGame.value).toBeNull();

      const response = saveGame(mockNewGameRequest);
      expectLoadingState(loading.value, errorSaveGame.value);

      try {
        await response;
      } catch (error) {}

      expectSharedEndState(spyCreateGame, loading.value);
      expect(errorSaveGame.value).toBe(errorMessage);
      expect(newGame.value).toBeNull();
    });

    it("error: internal server error (500)", async () => {
      const errorMessage = API_ERROR_MESSAGES.CREATE_GAME_ERROR(500);
      const spyCreateGame = vi.spyOn(GamesApiService, "createGame").mockRejectedValueOnce(new Error(errorMessage));
      const { loading, errorSaveGame, newGame, saveGame } = useGamesApi();

      expectSharedInitialState(loading.value, errorSaveGame.value);
      expect(newGame.value).toBeNull();

      const response = saveGame(mockNewGameRequest);
      expectLoadingState(loading.value, errorSaveGame.value);

      try {
        await response;
      } catch (error) {};

      expectSharedEndState(spyCreateGame, loading.value);
      expect(errorSaveGame.value).toBe(errorMessage);
      expect(newGame.value).toBeNull();
    });

    it("error: network error ", async () => {
      const errorMessage = API_ERROR_MESSAGES.NETWORK_ERROR;
      const spyCreateGame = vi.spyOn(GamesApiService, "createGame").mockRejectedValueOnce(new Error(errorMessage));
      const { loading, errorSaveGame, newGame, saveGame } = useGamesApi();

      expectSharedInitialState(loading.value, errorSaveGame.value);
      expect(newGame.value).toBeNull();

      const response = saveGame(mockNewGameRequest);
      expectLoadingState(loading.value, errorSaveGame.value);

      try {
       await response;
      } catch (error) { };

      expectSharedEndState(spyCreateGame, loading.value);
      expect(errorSaveGame.value).toBe(errorMessage);
      expect(newGame.value).toBeNull();
    });
  })

  describe("updateGame", () => {
    const changes = { notes: "corregida" };

    it("success: guarda y actualiza loading", async () => {
      const spy = vi.spyOn(GamesApiService, "updateGame").mockResolvedValueOnce();
      const { loading, errorUpdateGame, updateGame } = useGamesApi();

      const promise = updateGame("g1", changes);
      expectLoadingState(loading.value, errorUpdateGame.value);
      await promise;

      expectSharedEndState(spy, loading.value);
      expect(spy).toHaveBeenCalledWith("g1", changes);
      expect(errorUpdateGame.value).toBeNull();
    });

    it("error: guarda el mensaje y lo relanza", async () => {
      const errorMessage = API_ERROR_MESSAGES.UPDATE_GAME_ERROR(400, "g1");
      const spy = vi.spyOn(GamesApiService, "updateGame").mockRejectedValueOnce(new Error(errorMessage));
      const { loading, errorUpdateGame, updateGame } = useGamesApi();

      await expect(updateGame("g1", changes)).rejects.toThrow(errorMessage);

      expectSharedEndState(spy, loading.value);
      expect(errorUpdateGame.value).toBe(errorMessage);
    });
  });

  describe("deleteGame", ()=> {
    const gameId = "eXaMpLeOfId";

    it("sucess: deleted player, loading and error updated correctly", async ()=> {
      const deleteGameSpy = vi.spyOn(GamesApiService, "deleteGame").mockResolvedValueOnce(true);

      const { loading, errorDeleteGame, deleted, deleteGame } = useGamesApi();

      expectSharedInitialState(loading.value, errorDeleteGame.value);
      expect(deleted.value).toBe(false);

      const promise = deleteGame(gameId);

      expectLoadingState(loading.value, errorDeleteGame.value);

      await promise;

      expectSharedEndState(deleteGameSpy, loading.value);
      expect(deleted.value).toBe(true);
      expect(errorDeleteGame.value).toBe(null);
    });

    it("error not found(404): updates error and loading", async ()=> {
      const errorMessage = API_ERROR_MESSAGES.DELETE_GAME_NOT_FOUND(gameId);
      const deletePlayerSpy =  vi.spyOn(GamesApiService, "deleteGame").mockRejectedValueOnce(new Error(errorMessage));

      const { loading, errorDeleteGame, deleted, deleteGame } = useGamesApi();

      expectSharedInitialState(loading.value, errorDeleteGame.value);
      expect(deleted.value).toBe(false);

      const promise = deleteGame(gameId);

      expectLoadingState(loading.value, errorDeleteGame.value);

      // need to catch the thrown error or test fails
      try {
        await promise;
      } catch (error) { }

      expectSharedEndState(deletePlayerSpy, loading.value);
      expect(deleted.value).toBe(false);
      expect(errorDeleteGame.value).toBe(errorMessage);
    });

    it("internal server error(500): updates error and laoding", async ()=> {
      const errorMessage = API_ERROR_MESSAGES.DELETE_GAME_ERROR(500, gameId);
      const deleteGameSpy = vi.spyOn(GamesApiService, "deleteGame").mockRejectedValueOnce(new Error(errorMessage));

      const { loading, errorDeleteGame, deleted, deleteGame } = useGamesApi();

      expectSharedInitialState(loading.value, errorDeleteGame.value);
      expect(deleted.value).toBe(false);

      const promise = deleteGame(gameId);

      expectLoadingState(loading.value, errorDeleteGame.value);

      // need to catch the thrown error or test fails
      try {
        await promise;
      } catch (error) { }

      expectSharedEndState(deleteGameSpy, loading.value);
      expect(deleted.value).toBe(false);
      expect(errorDeleteGame.value).toBe(errorMessage);
    });

    it("network error: updates error and loading", async ()=> {
      const errorMessage = API_ERROR_MESSAGES.NETWORK_ERROR;
      const deleteGameSpy = vi.spyOn(GamesApiService, "deleteGame").mockRejectedValueOnce(new Error(errorMessage));

      const { loading, errorDeleteGame, deleted, deleteGame } = useGamesApi();

      expectSharedInitialState(loading.value, errorDeleteGame.value);
      expect(deleted.value).toBe(false);

      const promise = deleteGame(gameId);

      expectLoadingState(loading.value, errorDeleteGame.value);

      // need to catch the thrown error or test fails
      try {
        await promise;
      } catch (error) { }

      expectSharedEndState(deleteGameSpy, loading.value);
      expect(deleted.value).toBe(false);
      expect(errorDeleteGame.value).toBe(errorMessage)
    });
  })
})