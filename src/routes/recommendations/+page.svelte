<script>
	import AnimeCard from '#lib/components/AnimeCard.svelte';

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();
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