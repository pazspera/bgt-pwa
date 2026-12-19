export interface PlayerApiResponse {
  id: string,
  name: string,
  user_id?: string,
  // Usuario de BGT vinculado. Falta si no tiene o si esa cuenta se dio de baja.
  username?: string,
  is_registered: boolean,
  created_at: string,
  updated_at: string,
}

export interface PlayersListResponse {
  total: number,
  limit: number,
  offset: number,
  data: PlayerApiResponse[];
}

export interface CreatePlayerRequest {
  name: string,
  user_id?: string,
}

export interface UpdatePlayerRequest {
  name: string,
}