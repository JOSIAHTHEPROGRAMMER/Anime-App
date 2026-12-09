import { redirect } from '@sveltejs/kit';

/** @type {import('./$types').PageServerLoad} */
export function load({ url }) {
    // MyAnimeList treats studios and producers as one entity type, so there is
    // one directory. /studios is kept so the URL from the nav and spec works.
    redirect(308, `/producers${url.search}`);
}