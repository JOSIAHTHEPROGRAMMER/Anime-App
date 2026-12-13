<script>
	import { applyAction, enhance } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import { toast } from '#lib/stores/toast.svelte.js';

	/** @typedef {import('#lib/services/anime.js').Anime} Anime */

	/**
	 * The shape of a form action result, as far as this component reads it.
	 *
	 * @typedef {object} FormResult
	 * @property {'success' | 'failure' | 'redirect' | 'error'} type
	 */

	/** @type {{ anime: Anime, rank?: number }} */
	let { anime, rank } = $props();

	let pending = $state(false);

	const title = $derived(anime.titles.english || anime.titles.default || 'Untitled anime');
	const image = $derived(anime.images.large ?? anime.images.image ?? '');
	const malId = $derived(anime.externalIds.malId);
	// The backend's detail routes are keyed on the MAL id.
	const href = $derived(`/anime/${malId}`);

	// Supplied by the root layout's server load.
	const session = $derived(
		/** @type {{ user?: object | null, savedIds?: number[], savedKnown?: boolean }} */ (page.data)
	);
	const signedIn = $derived(Boolean(session.user));
	const saved = $derived(malId !== null && (session.savedIds ?? []).includes(malId));

	// Signed out: the heart leads to sign-in. Signed in: it toggles, but only when
	// the saved list loaded. Guessing "not saved" could overwrite an existing entry.
	const showToggle = $derived(signedIn && session.savedKnown === true && malId !== null);
	const showLogin = $derived(!signedIn && malId !== null);

	const loginHref = $derived(
		`/login?redirectTo=${encodeURIComponent(page.url.pathname + page.url.search)}`
	);
	const label = $derived(saved ? 'Remove from watchlist' : 'Add to watchlist');

	/**
	 * Ignores a second click while a request is in flight.
	 *
	 * @param {{ cancel: () => void }} input
	 */
	function handle({ cancel }) {
		if (pending) {
			cancel();
			return;
		}

		pending = true;

		// The list changes after the request, so remember which way this click went.
		const removing = saved;

		return (
			/** @param {{ result: FormResult }} outcome */
			async ({ result }) => {
				try {
					if (result.type === 'redirect') {
						await applyAction(/** @type {any} */ (result));
						return;
					}

					if (result.type === 'failure' || result.type === 'error') {
						toast.error('Couldn’t update your watchlist. Please try again.');
						return;
					}

					toast.success(removing ? 'Removed from your watchlist' : 'Added to your watchlist');

					// Re-runs only the layout load, which refreshes every heart on the page.
					await invalidate('app:watchlist');
				} finally {
					pending = false;
				}
			}
		);
	}
</script>

<div class="card">
	<div class="media">
		<a class="cover" {href} tabindex="-1" aria-hidden="true">
			{#if image}
				<img src={image} alt="" loading="lazy" />
			{:else}
				<div class="image-placeholder">No image available</div>
			{/if}
			{#if rank}
				<span class="badge rank">#{rank}</span>
			{/if}
			{#if anime.score}
				<span class="badge score"><span class="star">★</span> {anime.score.toFixed(2)}</span>
			{/if}
		</a>

		{#if showToggle}
			<form
				class="heart-form"
				method="post"
				action={saved ? '/watchlist?/remove' : '/watchlist?/add'}
				use:enhance={handle}
			>
				<input type="hidden" name="malId" value={malId} />
				<button
					type="submit"
					class="heart"
					class:saved
					disabled={pending}
					title={label}
					aria-label={label}
					aria-pressed={saved}
				>
					{saved ? '♥' : '♡'}
				</button>
			</form>
		{:else if showLogin}
			<a
				class="heart"
				href={loginHref}
				title="Sign in to add to your watchlist"
				aria-label="Sign in to add to your watchlist"
			>
				♡
			</a>
		{/if}
	</div>

	<a class="title" {href}>
		<h3>{title}</h3>
		{#if anime.score}
			<span class="sr-only">Score {anime.score}</span>
		{/if}
	</a>
</div>

<style>
	.card {
		min-width: 0;
	}

	.media {
		position: relative;
		overflow: hidden;
		aspect-ratio: 2 / 3;
		border-radius: 12px;
		background: var(--surface);
	}

	.cover {
		display: block;
		width: 100%;
		height: 100%;
		color: inherit;
		text-decoration: none;
	}

	.cover img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.badge {
		position: absolute;
		top: 10px;
		padding: 5px 9px;
		border-radius: 7px;
		background: rgb(0 0 0 / 75%);
		color: white;
		font-size: 0.8rem;
		font-weight: 700;
	}

	.rank {
		left: 10px;
	}

	.score {
		right: 10px;
	}

	.star {
		color: #ffc53d;
	}

	.heart-form {
		position: absolute;
		right: 8px;
		bottom: 8px;
		margin: 0;
	}

	.heart {
		display: grid;
		width: 36px;
		height: 36px;
		place-items: center;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: rgb(0 0 0 / 75%);
		color: white;
		font: inherit;
		font-size: 1.2rem;
		line-height: 1;
		text-decoration: none;
		cursor: pointer;
	}

	/* The media box clips overflow, so media-level absolute links need their own position. */
	a.heart {
		position: absolute;
		right: 8px;
		bottom: 8px;
	}

	.heart:hover:not(:disabled),
	.heart.saved {
		color: var(--accent);
	}

	.heart:disabled {
		cursor: progress;
		opacity: 0.6;
	}

	.title {
		display: block;
		padding-top: 11px;
		color: inherit;
		text-decoration: none;
	}

	.title h3 {
		display: -webkit-box;
		overflow: hidden;
		margin: 0;
		font-size: 0.95rem;
		font-weight: 650;
		line-height: 1.4;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	/* Hovering anywhere on the card highlights its title. */
	.card:hover .title h3 {
		color: var(--accent);
	}

	.image-placeholder {
		display: grid;
		width: 100%;
		height: 100%;
		place-items: center;
		padding: 12px;
		color: var(--muted);
		font-size: 0.85rem;
		text-align: center;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
</style>