<script>
	import Dropdown from '#lib/components/Dropdown.svelte';

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	const orderOptions = $derived([
		...(data.q ? [{ value: '', label: 'Best match' }] : []),
		...data.orderOptions
	]);

	const popularityOptions = $derived([
		{ value: '', label: 'Any popularity' },
		...data.popularityOptions
	]);

	const hasFilters = $derived(
		Boolean(data.q || data.letter || data.order || data.minFavorites)
	);

	// A search, letter or popularity filter is narrowing the list, so "nothing
	// found" means "nothing matches", not "nothing exists".
	const narrowed = $derived(Boolean(data.q || data.letter || data.minFavorites));

	/** @param {number | null | undefined} value */
	function favorites(value) {
		return typeof value === 'number' && value > 0 ? `♥ ${value.toLocaleString('en-US')}` : '';
	}

	/** @param {string} name */
	function initial(name) {
		return name.trim().slice(0, 1).toUpperCase() || '?';
	}

	/**
	 * Builds a directory URL. The letter and the text query are mutually
	 * exclusive, so picking one drops the other. The popularity filter is kept.
	 *
	 * @param {{ letter?: string, page?: number }} [options]
	 * @returns {string}
	 */
	function href({ letter = data.letter, page = 1 } = {}) {
		const params = new URLSearchParams();

		if (data.q && !letter) params.set('q', data.q);
		if (letter) params.set('letter', letter);
		if (data.minFavorites) params.set('min_favorites', data.minFavorites);
		if (data.order) params.set('order', data.order);
		if (page > 1) params.set('page', String(page));

		const query = params.toString();

		return query ? `/characters?${query}` : '/characters';
	}
</script>

<svelte:head>
	<title>Characters</title>
	<meta
		name="description"
		content="Search anime characters, read their profiles and find who voices them."
	/>
</svelte:head>

<div class="page-container">
	<header>
		<p class="eyebrow">Database</p>
		<h1>Characters</h1>
	</header>

	<form class="filters" method="get" action="/characters">
		<input
			type="search"
			name="q"
			value={data.q}
			placeholder="Search by name"
			aria-label="Search characters"
		/>

		<Dropdown
			name="min_favorites"
			label="Popularity"
			options={popularityOptions}
			value={data.minFavorites}
		/>
		<Dropdown name="order" label="Sort by" options={orderOptions} value={data.order} />

		<button type="submit">Search</button>

		{#if hasFilters}
			<a class="clear" href="/characters">Clear</a>
		{/if}
	</form>

	<nav class="letters" aria-label="Browse by first letter">
		<a href={href({ letter: '' })} aria-current={!data.letter ? 'page' : undefined}>All</a>
		{#each data.letters as letter (letter)}
			<a href={href({ letter })} aria-current={data.letter === letter ? 'page' : undefined}>
				{letter}
			</a>
		{/each}
	</nav>

	{#if data.error}
		<p class="status-message" role="alert">{data.error}</p>
	{:else if data.characters.length === 0}
		<p class="status-message">
			{narrowed
				? 'No characters match these filters. Try loosening one.'
				: 'No characters found.'}
		</p>
	{:else}
		{#if data.pagination?.items?.total}
			<p class="result-count">
				{data.pagination.items.total.toLocaleString('en-US')} characters{data.letter
					? ` starting with ${data.letter}`
					: ''}
			</p>
		{/if}

		<ul class="card-grid">
			{#each data.characters as character (character.externalIds.malId)}
				<li>
					<a href={`/characters/${character.externalIds.malId}`}>
						<div class="portrait">
							{#if character.images.image ?? character.images.small}
								<img
									src={character.images.image ?? character.images.small}
									alt=""
									loading="lazy"
								/>
							{:else}
								<div class="placeholder" aria-hidden="true">{initial(character.name)}</div>
							{/if}
						</div>
						<h2>{character.name}</h2>
						{#if character.nameKanji}
							<p class="kanji">{character.nameKanji}</p>
						{/if}
						{#if favorites(character.favorites)}
							<p class="favorites">{favorites(character.favorites)}</p>
						{/if}
					</a>
				</li>
			{/each}
		</ul>

		{#if data.pagination && (data.pagination.has_next_page || data.page > 1)}
			<nav class="pagination" aria-label="Pagination">
				{#if data.page > 1}
					<a href={href({ page: data.page - 1 })}>Previous</a>
				{/if}
				<span>
					Page {data.pagination.current_page} of {data.pagination.last_visible_page.toLocaleString(
						'en-US'
					)}
				</span>
				{#if data.pagination.has_next_page}
					<a href={href({ page: data.page + 1 })}>Next</a>
				{/if}
			</nav>
		{/if}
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

	.filters {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
		margin: 28px 0 16px;
	}

	.filters input {
		flex: 1 1 260px;
		min-height: 44px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--surface);
		color: inherit;
		font: inherit;
	}

	.filters button {
		min-height: 44px;
		padding: 0 22px;
		border: 0;
		border-radius: 10px;
		background: var(--accent);
		color: white;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.clear {
		color: var(--muted);
		font-size: 0.9rem;
		text-decoration: none;
	}

	.letters {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 0 0 28px;
	}

	.letters a {
		display: grid;
		min-width: 34px;
		height: 34px;
		padding: 0 8px;
		place-items: center;
		border: 1px solid var(--border);
		border-radius: 8px;
		color: inherit;
		font-size: 0.85rem;
		font-weight: 600;
		text-decoration: none;
	}

	.letters a[aria-current='page'] {
		border-color: var(--accent);
		background: var(--accent);
		color: white;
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

	.card-grid a {
		color: inherit;
		text-decoration: none;
	}

	.portrait {
		overflow: hidden;
		aspect-ratio: 3 / 4;
		border-radius: 12px;
		background: var(--surface);
	}

	.portrait img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.placeholder {
		display: grid;
		width: 100%;
		height: 100%;
		place-items: center;
		color: var(--muted);
		font-size: 2.2rem;
		font-weight: 700;
	}

	h2 {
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

	.kanji,
	.favorites {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: 0.8rem;
		line-height: 1.35;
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
			padding-top: 24px;
		}

		.card-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px;
		}
	}
</style>