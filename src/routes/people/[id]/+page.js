import { error } from '@sveltejs/kit';
import { AnimeApi } from '#lib/services/anime.js';
import { ApiError } from '#lib/services/api.js';

const PREVIEW_VOICE_ROLES = 12;
const PREVIEW_STAFF_CREDITS = 12;
const PREVIEW_MANGA_CREDITS = 6;

/**
 * Main roles first. Array.prototype.sort is stable, so everything else
 * keeps the provider's order.
 *
 * @param {string | null} role
 * @returns {number}
 */
function rolePriority(role) {
    return role === 'Main' ? 0 : 1;
}

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, params }) {
    if (!/^\d+$/.test(params.id)) {
        error(404, 'Person not found');
    }

    let response;

    try {
        response = await AnimeApi.personById(params.id, { fetch });
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
            error(404, 'Person not found');
        }

        error(502, 'Unable to load this person right now.');
    }

    const person = response?.data;

    if (!person) {
        error(502, 'Unable to load this person right now.');
    }

    const { voiceRoles, staffCredits, mangaCredits, ...profile } = person;

    // Only previews go to the page. Full lists have their own page.
    return {
        person: profile,
        voiceRoles: {
            total: voiceRoles.length,
            items: [...voiceRoles]
                .sort((a, b) => rolePriority(a.role) - rolePriority(b.role))
                .slice(0, PREVIEW_VOICE_ROLES)
        },
        staffCredits: {
            total: staffCredits.length,
            items: staffCredits.slice(0, PREVIEW_STAFF_CREDITS)
        },
        mangaCredits: {
            total: mangaCredits.length,
            items: mangaCredits.slice(0, PREVIEW_MANGA_CREDITS)
        }
    };
}