import { AnimeApi } from '#lib/services/anime.js';
import { ApiError } from '#lib/services/api.js';
import { WatchlistApi } from '#lib/server/watchlist.js';

const MAX_TITLE_LENGTH = 300;
const MAX_IMAGE_URL_LENGTH = 500;
const MAX_EPISODES = 20000;

/**
 * Adds an anime to the signed-in user's watchlist.
 *
 * The entry's title, image and episode count come from our own backend, never
 * from the browser, because other users see them in the activity feed. Throws
 * ApiError: 404 if the anime doesn't exist, 502 if the lookup returns nothing,
 * plus whatever the watchlist API returns.
 *
 * @param {object} input
 * @param {string} input.token The session token.
 * @param {number | string} input.malId
 * @param {import('#lib/server/watchlist.js').WatchStatus} [input.status]
 * @param {typeof fetch} [input.fetch] SvelteKit's fetch, when called from a load or action.
 * @returns {Promise<import('#lib/server/watchlist.js').WatchlistEntry>}
 */
export async function addAnime({ token, malId, status = 'planning', fetch }) {
    const response = await AnimeApi.animeById(malId, { fetch });
    const anime = response?.data;

    if (!anime) {
        throw new ApiError('The anime lookup returned nothing.', 502);
    }

    const image = anime.images.large ?? anime.images.image ?? '';
    const episodes = anime.episodes;

    return WatchlistApi.add(
        token,
        {
            provider: anime.provider,
            providerId: anime.providerId,
            malId: anime.externalIds.malId,
            title: (anime.titles.english || anime.titles.default || 'Untitled anime').slice(
                0,
                MAX_TITLE_LENGTH
            ),
            imageUrl: image.startsWith('https://') && image.length <= MAX_IMAGE_URL_LENGTH ? image : '',
            totalEpisodes:
                Number.isSafeInteger(episodes) && episodes > 0 && episodes <= MAX_EPISODES ? episodes : 0,
            status
        },
        { fetch }
    );
}