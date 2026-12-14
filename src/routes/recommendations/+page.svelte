<script>
	import { applyAction, deserialize, enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import AnimeCard from '#lib/components/AnimeCard.svelte';
	import { toast } from '#lib/stores/toast.svelte.js';

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	let pending = $state(false);

	/**
	 * Undoes a dismissal by posting to the page's restore action, then refreshes
	 * the list so the anime returns to the picks.
	 *
	 * @param {string} malId
	 */
	async function restore(malId) {
		const body = new FormData();

		body.set('malId', malId);

		try {
			const response = await fetch('/recommendations?/restore', {
				method: 'POST',
				body,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());

			if (result.type === 'redirect') {
				await applyAction(result);
				return;
			}

			if (result.type !== 'success') {
				toast.error('Couldn’t undo that. Please try again.');
				return;
			}

			toast.success('Back in your picks');
			await refreshAll();
		} catch {
			toast.error('Couldn’t undo that. Please try again.');
		}
	}

	/**
	 * Ignores a second click while a request is in flight.
	 *
	 * @param {{ cancel: () => void }} input
	 */
	function handleDismiss({ cancel }) {
		if (pending) {
			cancel();
			return;
		}

		pending = true;

		return async (/** @type {{ result: any }} */ { result }) => {
			try {
				if (result.type === 'redirect') {
					await applyAction(result);
					return;
				}

				if (result.type !== 'success') {
					toast.error('Couldn’t update that. Please try again.');
					return;
				}

				// The action echoes the id back, so Undo targets exactly this one.
				const malId = String(result.data?.malId ?? '');

				toast.info('Removed from your picks', {
					label: 'Undo',
					run: () => restore(malId)
				});

				await refreshAll();
			} finally {
				pending = false;
			}
		};
	}
</script>

<svelte:head>
	<title>Recommended for you</title>
	<meta name="description" content="Anime picked for you, based on what is on your watchlist." />
</svelte:head>

<div class="page-container">
	<header>
		<p class="eyebrow">For you</p>
		<h1>Recommended for you</h1>
		<p class="intro">
			Picked by AI from what is on your watchlist. Each one is checked against our catalogue, so
			every title here is a real anime.
		</p>
	</header>

	{#if data.state === 'empty-list'}
		<div class="message">
			<p class="title">Your watchlist is empty.</p>
			<p>Add a few anime you’ve watched, and we’ll suggest what to watch next.</p>
			<a class="primary-link" href="/browse">Browse anime</a>
		</div>
	{:else if data.state === 'failed'}
		<div class="message" role="alert">
			<p class="title">Recommendations aren’t available right now.</p>
			<p>The AI or the catalogue didn’t respond. Try again in a minute.</p>
			<a class="primary-link" href="/recommendations">Try again</a>
		</div>
	{:else if data.state === 'no-matches' || data.items.length === 0}
		<div class="message">
			<p class="title">We couldn’t find a good match this time.</p>
			<p>Try again in a minute, or add a few more titles to your watchlist.</p>
			<a class="primary-link" href="/recommendations">Try again</a>
		</div>
	{:else}
		<ul class="grid">
			{#each data.items as item (item.anime.id)}
				<li>
					<AnimeCard anime={item.anime} />
					{#if item.reason}
						<p class="reason">{item.reason}</p>
					{/if}
					{#if item.anime.externalIds.malId !== null}
						<form method="post" action="?/dismiss" use:enhance={handleDismiss}>
							<input type="hidden" name="malId" value={item.anime.externalIds.malId} />
							<button type="submit" class="dismiss " disabled={pending}>Not interested</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>

		<p class="footer-note">
			Not what you expected? <a href="/browse">Browse the full catalogue</a> instead.
		</p>
	{/if}
</div>

<style>
	.page-container {
		width: min(1200px, calc(100% - 48px));
		margin: 0 auto;
		padding: 48px 0 80px;
	}

	.eyebrow {
		margin: 0 0 12px;
		color: var(--accent);
		font-size: 0.78rem;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	h1 {
		margin: 0;
		font-size: 2.2rem;
		letter-spacing: -0.04em;
	}

	.intro {
		max-width: 640px;
		margin: 10px 0 0;
		color: var(--muted);
		line-height: 1.6;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 24px 20px;
		margin: 32px 0 0;
		padding: 0;
		list-style: none;
	}

	.grid li {
		min-width: 0;
	}

	.reason {
		margin: 8px 0 0;
		color: var(--muted);
		font-size: 0.82rem;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}

	.grid form {
		margin: 10px 0 0;
	}

	.dismiss {
		padding: 5px 12px;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: transparent;
		color: var(--muted);
		font: inherit;
		font-size: 0.78rem;
		cursor: pointer;
	}

	.dismiss:disabled {
		cursor: progress;
		opacity: 0.6;
	}

	.footer-note {
		margin: 40px 0 0;
		color: var(--muted);
		font-size: 0.9rem;
		text-align: center;
	}

	.footer-note a {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
	}

	.message {
		margin-top: 40px;
		padding: 40px 24px;
		border: 1px dashed var(--border);
		border-radius: 14px;
		text-align: center;
	}

	.message p {
		margin: 6px 0 0;
		color: var(--muted);
	}

	.message .title {
		margin: 0;
		color: inherit;
		font-weight: 650;
	}

	.primary-link {
		display: inline-block;
		margin-top: 20px;
		padding: 11px 22px;
		border-radius: 10px;
		background: var(--accent);
		color: white;
		font-weight: 700;
		text-decoration: none;
	}

	.dismiss {
	padding: 5px 12px;
	border: 1px solid var(--border);
	border-radius: 999px;
	background: transparent;
	color: var(--muted);
	font: inherit;
	font-size: 0.78rem;
	cursor: pointer;
	transition:
		color 0.15s ease,
		border-color 0.15s ease;
}

.dismiss:hover:not(:disabled) {
	color: white;
	border-color: white;
}

.dismiss:disabled {
	cursor: progress;
	opacity: 0.6;
}

	@media (max-width: 1000px) {
		.grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@media (max-width: 600px) {
		.page-container {
			width: min(100% - 32px, 1200px);
			padding-top: 24px;
		}

		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 20px 16px;
		}
	}
</style>