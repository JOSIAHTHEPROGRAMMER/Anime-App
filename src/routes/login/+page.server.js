import { fail, redirect } from '@sveltejs/kit';
import { ApiError } from '#lib/services/api.js';
import { AuthApi } from '#lib/services/auth.js';
import { safeRedirectPath, setSessionCookie } from '#lib/server/session.js';

/** @type {import('./$types').PageServerLoad} */
export function load({ locals, url }) {
    if (locals.user) {
        redirect(303, safeRedirectPath(url.searchParams.get('redirectTo')));
    }


}

/** @type {import('./$types').Actions} */
export const actions = {
    default: async ({ request, fetch, cookies, url }) => {
        const form = await request.formData();
        const email = String(form.get('email') ?? '').trim();
        const password = String(form.get('password') ?? '');

        if (!email || !password) {
            return fail(400, { email, error: 'Enter your email and password.' });
        }

        try {
            const { token } = await AuthApi.login({ email, password }, { fetch });

            setSessionCookie(cookies, token);
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                return fail(401, { email, error: 'Incorrect email or password.' });
            }

            if (err instanceof ApiError && err.status === 429) {
                return fail(429, {
                    email,
                    error: 'Too many attempts. Please wait a few minutes and try again.'
                });
            }


            return fail(502, { email, error: 'Unable to sign in right now. Please try again.' });
        }

        redirect(303, safeRedirectPath(url.searchParams.get('redirectTo')));
    }
};