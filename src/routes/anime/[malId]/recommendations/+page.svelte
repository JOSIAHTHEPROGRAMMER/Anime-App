<script>
	import AnimeCard from '#lib/components/AnimeCard.svelte';

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	const items = $derived(/** @type {any[]} */ (data.items));

	/**
	 * @param {number} page
	 * @returns {string}
	 */
	function pageHref(page) {
		return page > 1
			? `/anime/${data.malId}/recommendations?page=${page}`
			: `/anime/${data.malId}/recommendations`;
	}

	/** @param {number | undefined} votes */
	function votesLabel(votes) {
		if (!votes) return '';

		return `${votes.toLocaleString('en-US')} ${votes === 1 ? 'user' : 'users'} recommended`;
	}
</script>

<svelte:head>
	<title>Recommendations · {data.title}</title>
</svelte:head>

<div class="page-container">
	<a class="back-link" href={`/anime/${data.malId}`}>← Back to {data.title}</a>
	<h1>Recommendations</h1>
	<p class="subtitle">
		Suggested by MyAnimeList users who liked {data.title}.
	</p>

	{#if items.length === 0}
		<p class="status-message">No recommendations for this anime yet.</p>
	{:else}
		<p class="result-count">{data.total.toLocaleString('en-US')} recommendations</p>

		<ul class="card-grid">
			{#each items as recommendation (recommendation.entry.id)}
				<li>
					<AnimeCard anime={recommendation.entry} />
					{#if votesLabel(recommendation.votes)}
						<p class="votes">{votesLabel(recommendation.votes)}</p>
					{/if}
				</li>
			{/each}
		</ul>

		{#if data.totalPages > 1}
			<nav class="pagination" aria-label="Pagination">
				{#if data.page > 1}
					<a href={pageHref(data.page - 1)}>Previous</a>
				{/if}
				<span>Page {data.page} of {data.totalPages}</span>
				{#if data.page < data.totalPages}
					<a href={pageHref(data.page + 1)}>Next</a>
				{/if}
			</nav>
		{/if}
	{/if}
</div>

<style>
	.page-container {
		width: min(1200px, calc(100% - 48px));
		margin: 0 auto;
		padding: 32px 0 80px;
	}

	.back-link {
		color: var(--muted);
		font-size: 0.9rem;
		text-decoration: none;
	}

	.back-link:hover {
		color: var(--accent);
	}

	h1 {
		margin: 16px 0 6px;
		font-size: 2rem;
		letter-spacing: -0.04em;
	}

	.subtitle {
		margin: 0 0 24px;
		color: var(--muted);
	}

	.result-count {
		margin: 0 0 16px;
		color: var(--muted);
		font-size: 0.88rem;
	}

	.card-grid {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 20px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.card-grid li {
		min-width: 0;
	}

	.votes {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: 0.75rem;
	}

	.pagination {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 20px;
		margin-top: 40px;
		color: var(--muted);
	}

	.pagination a {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
	}

	.status-message {
		color: var(--muted);
	}

	@media (max-width: 1000px) {
		.card-grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@media (max-width: 600px) {
		.page-container {
			width: min(100% - 32px, 1200px);
		}

		.card-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px;
		}
	}
</style>