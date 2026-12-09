<script>
	/** @typedef {import('#lib/services/anime.js').Anime} Anime */

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	// `items` holds voice roles or staff credits depending on the active tab.
	const items = $derived(/** @type {any[]} */ (data.items));

	/**
	 * @param {string} tab
	 * @param {number} page
	 * @returns {string}
	 */
	function href(tab, page) {
		const params = new URLSearchParams({ tab });

		if (page > 1) params.set('page', String(page));

		return `/people/${data.id}/roles?${params}`;
	}

	/** @param {Anime} anime */
	function animeTitle(anime) {
		return anime.titles.english || anime.titles.default || 'Untitled anime';
	}

	/** @param {Anime} anime */
	function animeImage(anime) {
		return anime.images.large ?? anime.images.image ?? '';
	}

	const tabs = $derived([
		{ key: 'voice', label: 'Voice acting', count: data.counts.voice },
		{ key: 'staff', label: 'Staff', count: data.counts.staff }
	]);
</script>

<svelte:head>
	<title>Credits · {data.name}</title>
</svelte:head>

<div class="page-container">
	<a class="back-link" href={`/people/${data.id}`}>← Back to {data.name}</a>
	<h1>Credits</h1>

	<nav class="tabs" aria-label="Credit type">
		{#each tabs as tab (tab.key)}
			<a
				href={href(tab.key, 1)}
				aria-current={data.tab === tab.key ? 'page' : undefined}
			>
				{tab.label} <span>{tab.count}</span>
			</a>
		{/each}
	</nav>

	{#if items.length === 0}
		<p class="status-message">No credits of this type are listed.</p>
	{:else}
		<ul class="card-grid">
			{#each items as credit}
				<li class="credit">
					<a class="credit-main" href={`/anime/${credit.anime.externalIds.malId}`}>
						<div class="credit-image">
							{#if animeImage(credit.anime)}
								<img src={animeImage(credit.anime)} alt="" loading="lazy" />
							{:else}
								<div class="image-placeholder">No image</div>
							{/if}
						</div>
						<h2>{animeTitle(credit.anime)}</h2>
					</a>

					{#if data.tab === 'voice'}
						<p class="credit-line">
							<a href={`/characters/${credit.character.externalIds.malId}`}>
								{credit.character.name}
							</a>
							{#if credit.role}· {credit.role}{/if}
						</p>
					{:else if credit.position}
						<p class="credit-line">{credit.position}</p>
					{/if}
				</li>
			{/each}
		</ul>

		{#if data.totalPages > 1}
			<nav class="pagination" aria-label="Pagination">
				{#if data.page > 1}
					<a href={href(data.tab, data.page - 1)}>Previous</a>
				{/if}
				<span>Page {data.page} of {data.totalPages}</span>
				{#if data.page < data.totalPages}
					<a href={href(data.tab, data.page + 1)}>Next</a>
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
		margin: 16px 0 24px;
		font-size: 2rem;
		letter-spacing: -0.04em;
	}

	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 28px;
	}

	.tabs a {
		padding: 7px 14px;
		border: 1px solid var(--border);
		border-radius: 999px;
		color: inherit;
		font-size: 0.88rem;
		text-decoration: none;
	}

	.tabs a span {
		margin-left: 4px;
		color: var(--muted);
	}

	.tabs a:hover,
	.tabs a[aria-current='page'] {
		border-color: var(--accent);
		color: var(--accent);
	}

	.card-grid {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 20px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.credit {
		min-width: 0;
	}

	.credit-main {
		color: inherit;
		text-decoration: none;
	}

	.credit-image {
		overflow: hidden;
		aspect-ratio: 2 / 3;
		border-radius: 12px;
		background: var(--surface);
	}

	.credit-image img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		
	}


	.image-placeholder {
		display: grid;
		width: 100%;
		height: 100%;
		place-items: center;
		color: var(--muted);
		font-size: 0.85rem;
	}

	.credit h2 {
		display: -webkit-box;
		overflow: hidden;
		margin: 10px 0 0;
		font-size: 0.92rem;
		font-weight: 650;
		line-height: 1.35;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	.credit-line {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: 0.8rem;
		line-height: 1.35;
	}

	.credit-line a {
		color: var(--accent);
		text-decoration: none;
	}

	.credit-line a:hover {
		text-decoration: underline;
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

	@media (max-width: 800px) {
		.page-container {
			width: min(100% - 32px, 1200px);
		}
	}

	@media (max-width: 600px) {
		.card-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px;
		}
	}
</style>