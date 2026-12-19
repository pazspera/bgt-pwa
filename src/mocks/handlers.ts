import { http, HttpResponse } from "msw";
import { mockPlayers } from "./data/players";
import { mockBoardgameCatalog, mockPrimaryCollection, mockCollectionGames } from "./data/boardgames";
import type { CollectionsApiResponse } from "@/types/domain/collectionsApi";

// La búsqueda del catálogo no trae description ni image_url (pesan y la lista no los muestra).
const toSearchResult = (game: CollectionsApiResponse) => {
  const { description, image_url, ...rest } = game;
  return rest;
};

export const handlers = [
  // GET/players
  http.get("*/players", async({ request }) => {
    const url = new URL(request.url);

    // fix so msw doesn't interfere with loading the views
    if(url.pathname.endsWith(".vue") || url.pathname.endsWith("js")) {
      return;
    }    

    await new Promise(resolve => setTimeout(resolve, 600));

    return HttpResponse.json(
      mockPlayers,
      {
        status: 200,
        statusText: "OK"
      }
    )
  }),
  // GET/player/:id
  http.get("*/players/:id", async({ params, request })=> {
    const url = new URL(request.url);

    // fix so msw doesn't interfere with loading the views
    if(url.pathname.endsWith(".vue") || url.pathname.endsWith("js")) {
      return;
    }

    const playerId = Number(params.id);
    const player = mockPlayers.find(p => p.id === playerId);

    await new Promise(resolve => setTimeout(resolve, 300));

    if (!player) {
      console.log(`get player id ${playerId} 404 not found`);
      return new HttpResponse(null, {
        status: 404,
        statusText: "Not Found"
      });
    }

    return HttpResponse.json(
      player,
      {
        status: 200,
        statusText: "OK"
      }
    )
  }),
  // DELETE/player/:id
  http.delete("*/players/:id", async ({ params, request}) => {
    const url = new URL(request.url);

   // fix so msw doesn't interfere with loading the views
    if(url.pathname.endsWith(".vue") || url.pathname.endsWith("js")) {
      return;
    }
     
    const playerId = Number(params.id);

    await new Promise(resolve => setTimeout(resolve, 300));

    const index = mockPlayers.findIndex(p => p.id === playerId);
    
    if(index === -1) {
      console.log(`delete player id ${playerId} 404 not found`);
      return new HttpResponse(null, {
        status: 404,
        statusText: "Not Found"
      })
    }

    mockPlayers.splice(index, 1);

    console.log(`delete for player id ${playerId} success 204`);
    return new HttpResponse(null, {
      status: 204, 
      statusText: "No Content"
    })
  }),

  // GET /collections/primary/games: la ludoteca principal (empieza vacía en el modo mock)
  http.get("*/collections/primary/games", async({ request }) => {
    const url = new URL(request.url);

    // fix so msw doesn't interfere with loading the views
    if(url.pathname.endsWith(".vue") || url.pathname.endsWith("js")) {
      return;
    }    

    await new Promise(resolve => setTimeout(resolve, 300));

    return HttpResponse.json({
      ...mockPrimaryCollection,
      games: mockCollectionGames,
    })
  }),

  // POST /collections/primary/games: agrega un juego a la ludoteca principal.
  // Idempotente como la API real: si el juego ya estaba, 200 sin duplicar; 404 si no existe.
  http.post("*/collections/primary/games", async({ request }) => {
    const body = await request.json() as { boardgame_id?: string };

    const game = mockBoardgameCatalog.find((g) => g.id === body?.boardgame_id);
    if (!game) {
      return HttpResponse.json(
        { error: "Not Found", message: "Juego no encontrado" },
        { status: 404 }
      );
    }

    if (!mockCollectionGames.some((g) => g.id === game.id)) {
      mockCollectionGames.push({ ...game });
    }

    return HttpResponse.json({
      success: true,
      message: "Game added to collection successfully",
    })
  }),

  // DELETE /collections/primary/games/:game_id: quita un juego de la ludoteca principal
  http.delete("*/collections/primary/games/:game_id", async({ params, request }) => {
    const url = new URL(request.url);

    // fix so msw doesn't interfere with loading the views
    if(url.pathname.endsWith(".vue") || url.pathname.endsWith("js")) {
      return;
    }
    
    const gameId = params.game_id as string;
    const index = mockCollectionGames.findIndex(g => g.id === gameId);
    
    if (index === -1) {
      return HttpResponse.json(
        { error: "Not Found", message: "El juego no estaba en la ludoteca" },
        { status: 404 }
      );
    }
    
    mockCollectionGames.splice(index, 1);
    
    return new HttpResponse(null, {
      status: 204,
      statusText: "No Content"
    });
  }),

  // GET /boardgames/:id - detalle completo del juego
  http.get("*/boardgames/:id", async({ params, request }) => {
    const url = new URL(request.url);

    // fix so msw doesn't interfere with loading the views
    if(url.pathname.endsWith(".vue") || url.pathname.endsWith("js")) {
      return;
    }

    const gameId = params.id as string;
    const game = mockBoardgameCatalog.find(g => g.id === gameId);

    await new Promise(resolve => setTimeout(resolve, 300));

    if (!game) {
      return HttpResponse.json(
        { error: "Not Found", message: "Juego no encontrado" },
        { status: 404 }
      );
    }

    return HttpResponse.json(game, {
      status: 200,
      statusText: "OK"
    });
  }),

  // GET /boardgames?name=: búsqueda del catálogo (mínimo 2 letras, como la API real)
  http.get("*/boardgames", async({ request }) => {
    const url = new URL(request.url);

    // fix so msw doesn't interfere with loading the views
    if(url.pathname.endsWith(".vue") || url.pathname.endsWith("js")) {
      return;
    }    

    const name = (url.searchParams.get("name") ?? "").trim();
    if ([...name].length < 2) {
      return HttpResponse.json(
        { error: "Bad Request", message: "name: al menos 2 letras" },
        { status: 400 }
      );
    }

    await new Promise(resolve => setTimeout(resolve, 300));

    const term = name.toLowerCase();
    const matches = mockBoardgameCatalog
      .filter((game) => game.name.toLowerCase().includes(term))
      .slice(0, 20)
      .map(toSearchResult);

    return HttpResponse.json({
      total: matches.length,
      limit: 20,
      offset: 0,
      data: matches,
    })
  }),
]
