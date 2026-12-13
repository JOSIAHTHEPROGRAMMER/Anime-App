<script>
	import { page } from '$app/state';

	const status = $derived(page.status);
	const notFound = $derived(status === 404);

	const heading = $derived(notFound ? 'Page not found' : 'Something went wrong');

	// Our loads throw fixed, public messages. Anything unexpected arrives as
	// SvelteKit's generic text, so no backend or provider detail can show here.
	const message = $derived(
		notFound
			? page.error?.message || 'We couldn’t find what you were looking for.'
			: 'We couldn’t load this right now. Please try again in a moment.'
	);
</script>

<svelte:head>
	<title>{status} · WGWAnime</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="page-container">
	<p class="eyebrow">Error {status}</p>
	<h1>{heading}</h1>
	<p class="message">{message}</p>

	<div class="actions">
		<a class="primary" href="/">Go home</a>
		<a class="secondary" href="/browse">Browse anime</a>
		{#if !notFound}
			<button type="button" class="secondary" onclick={() => location.reload()}>Try again</button>
		{/if}
	</div>
</div>

<style>
	.page-container {
		width: min(1200px, calc(100% - 48px));
		margin: 0 auto;
		padding: 96px 0 64px;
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
		font-size: clamp(2rem, 5vw, 3rem);
		letter-spacing: -0.04em;
	}

	.message {
		max-width: 52ch;
		margin: 14px 0 0;
		color: var(--muted);
		line-height: 1.7;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		margin-top: 32px;
	}

	.primary,
	.secondary {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 20px;
		border-radius: 10px;
		font: inherit;
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
	}

	.primary {
		border: 0;
		background: var(--accent-strong);
		color: white;
	}

	.secondary {
		border: 1px solid var(--border);
		background: transparent;
		color: inherit;
	}
</style>