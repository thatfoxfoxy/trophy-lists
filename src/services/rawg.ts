// Optional cover search through RAWG (https://rawg.io/apidocs). Each visitor brings their own free key,
// so nothing secret ever has to live in this public repository.

const API_URL = 'https://api.rawg.io/api/games'
const PAGE_SIZE = 12
/** RAWG serves resized copies under this path, which keeps posters and storage light. */
const RESIZED_PATH = '/media/resize/640/-/games/'

export interface GameSearchResult {
  name: string
  year: string
  image: string
}

interface RawgGame {
  name: string
  released: string | null
  background_image: string | null
}

type RawgGameWithImage = RawgGame & { background_image: string }

const hasImage = (game: RawgGame): game is RawgGameWithImage => !!game.background_image

/** Adapter: RAWG's response shape becomes the app's own search results. */
function toSearchResult(game: RawgGameWithImage): GameSearchResult {
  return {
    name: game.name,
    year: game.released?.slice(0, 4) ?? '',
    image: game.background_image.replace('/media/games/', RESIZED_PATH),
  }
}

export async function searchGames(query: string, apiKey: string, signal?: AbortSignal): Promise<GameSearchResult[]> {
  const params = new URLSearchParams({ key: apiKey, search: query, page_size: String(PAGE_SIZE) })
  const response = await fetch(`${API_URL}?${params}`, { signal })
  if (response.status === 401 || response.status === 403) throw new Error('RAWG rejected the API key. Check it in Settings.')
  if (!response.ok) throw new Error(`RAWG search failed (${response.status}).`)
  const data: { results?: RawgGame[] } = await response.json()
  return (data.results ?? []).filter(hasImage).map(toSearchResult)
}
