import { fail, redirect } from '@sveltejs/kit';
import { ApiError } from '#lib/services/api.js';
import { AuthApi } from '#lib/services/auth.js';

import { setSessionCookie } from '#lib/server/session.js';

const MIN_PASSWORD_LENGTH = 8;
const MAX_USERNAME_LENGTH = 30;

/** @type {import('./$types').PageServerLoad} */
export function load({ locals }) {
    if (locals.user) {
        redirect(303, '/');
    }


}

/** @type {import('./$types').Actions} */
export const actions = {
    default: async ({ request, fetch, cookies }) => {
        const form = await request.formData();
        const username = String(form.get('username') ?? '').trim();
        const email = String(form.get('email') ?? '').trim();
        const password = String(form.get('password') ?? '');
        const confirmPassword = String(form.get('confirmPassword') ?? '');
        const values = { username, email };

        // Convenience checks only: the backend enforces the real rules.
        if (!username || !email || !password) {
            return fail(400, { ...values, error: 'Fill in every field.' });
        }

        // The same rule as the settings page, so a name accepted here can always
        // be saved there. It also keeps profile URLs clean.
        if (username.length > MAX_USERNAME_LENGTH || !/^[\w.-]+$/.test(username)) {
            return fail(400, {
                ...values,
                error: 'Use up to 30 letters, numbers, dots, dashes or underscores for your username.'
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return fail(400, { ...values, error: 'Enter a valid email address.' });
        }

        if (password.length < MIN_PASSWORD_LENGTH) {
            return fail(400, {
                ...values,
                error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
            });
        }

        if (password !== confirmPassword) {
            return fail(400, { ...values, error: 'Passwords do not match.' });
        }

        try {
            const { token } = await AuthApi.register({ username, email, password }, { fetch });

            setSessionCookie(cookies, token);
        } catch (err) {
            if (err instanceof ApiError && err.status === 409) {
                return fail(409, { ...values, error: 'That email or username is already in use.' });
            }

            if (err instanceof ApiError && err.status === 400) {
                return fail(400, { ...values, error: 'Check your details and try again.' });
            }

            if (err instanceof ApiError && err.status === 429) {
                return fail(429, {
                    ...values,
                    error: 'Too many attempts. Please wait a few minutes and try again.'
                });
            }

            return fail(502, { ...values, error: 'Unable to create your account right now.' });
        }

        redirect(303, '/');
    }
};