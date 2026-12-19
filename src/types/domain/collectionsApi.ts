// La API omite los datos que el catálogo todavía no tiene.
export interface CollectionsApiResponse {
  id: string,
  name: string,
  bgg_id?: number,
  description?: string,
  image_url?: string,
  thumbnail_url?: string,
  year_published?: number,
  is_expansion: boolean,
  min_players?: number,
  max_players?: number,
  playing_time?: number,
  complexity?: number,
  created_at: string,
  updated_at: string,
}

// Resultado de la búsqueda del catálogo (GET /boardgames?name=): no trae description ni image_url
// (pesan y la lista no los muestra); el detalle de un juego sí los trae.
export interface BoardgameSearchResult {
  id: string,
  name: string,
  bgg_id?: number,
  thumbnail_url?: string,
  year_published?: number,
  is_expansion: boolean,
  min_players?: number,
  max_players?: number,
  playing_time?: number,
  complexity?: number,
  created_at: string,
  updated_at: string,
}

export interface CollectionsListResponse {
  // Sin ludoteca la API responde 200 con solo games: [] (los campos de la colección se omiten).
  id?: string,
  name?: string,
  description?: string,
  created_by?: string,
  is_primary?: boolean,
  created_at?: string,
  updated_at?: string,
  games: CollectionsApiResponse[] | null,
}

// Detalle completo de un juego (GET /boardgames/{id}): suma campos de boardgame_details.
export interface BoardgameDetailResponse extends CollectionsApiResponse {
  min_age?: number,
  best_with?: string,
  recommended_with?: string,
  min_playtime?: number,
  max_playtime?: number,
}