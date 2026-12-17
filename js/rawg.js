// Optional cover search through RAWG (https://rawg.io/apidocs). Each visitor brings their own free key,
// so nothing secret ever has to live in this public repository.

export async function searchGames(query, key) {
  const params = new URLSearchParams({ key, search: query, page_size: '12' });
  const res = await fetch(`https://api.rawg.io/api/games?${params}`);
  if (res.status === 401 || res.status === 403) throw new Error('RAWG rejected the API key. Check it in Settings.');
  if (!res.ok) throw new Error(`RAWG search failed (${res.status}).`);
  const data = await res.json();
  return (data.results || [])
    .filter((g) => g.background_image)
    .map((g) => ({
      name: g.name,
      year: g.released ? g.released.slice(0, 4) : '',
      // RAWG can serve resized copies, which keeps posters and storage light.
      image: g.background_image.replace('/media/games/', '/media/resize/640/-/games/'),
    }));
}
