// Optional cover search through RAWG (https://rawg.io/apidocs). Each visitor brings their own free key,
// so nothing secret ever has to live in this public repository.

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

export async function searchGames(query: string, key: string, signal?: AbortSignal): Promise<GameSearchResult[]> {
  const params = new URLSearchParams({ key, search: query, page_size: '12' })
  const res = await fetch(`https://api.rawg.io/api/games?${params}`, { signal })
  if (res.status === 401 || res.status === 403) throw new Error('RAWG rejected the API key. Check it in Settings.')
  if (!res.ok) throw new Error(`RAWG search failed (${res.status}).`)
  const data: { results?: RawgGame[] } = await res.json()
  return (data.results ?? [])
    .filter((g): g is RawgGame & { background_image: string } => !!g.background_image)
    .map((g) => ({
      name: g.name,
      year: g.released?.slice(0, 4) ?? '',
      // RAWG serves resized copies, which keeps posters and storage light.
      image: g.background_image.replace('/media/games/', '/media/resize/640/-/games/'),
    }))
}
