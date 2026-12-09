import { WatchlistApi } from '#lib/server/watchlist.js';

/** @type {import('./$types').LayoutServerLoad} */
export async function load({ locals, fetch, depends }) {

    depends('app:watchlist');
    // Only the user goes to the client. The token stays on the server.
    const user = locals.user;

    if (!locals.token) {
        return { user, savedIds: [], savedKnown: false };
    }

    try {
        const response = await WatchlistApi.list(locals.token, '', { fetch });

        // Entries added before MAL ids were stored have none, and can't be shown on a card.
        const savedIds = (response?.data ?? [])
            .map((/** @type {{ malId: number | null }} */ entry) => entry.malId)
            .filter((/** @type {number | null} */ id) => typeof id === 'number');

        return { user, savedIds, savedKnown: true };
    } catch {
        // If the lookup fails, card hearts are hidden. Showing "not saved" for
        // something that is saved would let one click overwrite its status.
        return { user, savedIds: [], savedKnown: false };
    }
}