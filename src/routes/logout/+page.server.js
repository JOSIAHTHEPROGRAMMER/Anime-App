import { redirect } from '@sveltejs/kit';
import { clearSessionCookie } from '#lib/server/session.js';

/** @type {import('./$types').PageServerLoad} */
export function load() {
    // Logging out is a POST so a stray link or image can't trigger it.
    redirect(303, '/');
}

/** @type {import('./$types').Actions} */
export const actions = {
    default: ({ cookies }) => {
        clearSessionCookie(cookies);

        redirect(303, '/');
    }
};