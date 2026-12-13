<script>
	import Dropdown from '#lib/components/Dropdown.svelte';
	import PersonCard from '#lib/components/PersonCard.svelte';

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	const creditOptions = $derived([{ value: '', label: 'Everyone' }, ...data.creditOptions]);

	const popularityOptions = $derived([
		{ value: '', label: 'Any popularity' },
		...data.popularityOptions
	]);

	const orderOptions = $derived([
		...(data.q ? [{ value: '', label: 'Best match' }] : []),
		...data.orderOptions
	]);

	const hasFilters = $derived(
		Boolean(data.q || data.credit || data.order || data.minFavorites)
	);

	// A search, credit type or popularity filter is narrowing the list, so
	// "nothing found" means "nothing matches", not "nothing exists".
	const narrowed = $derived(Boolean(data.q || data.credit || data.minFavorites));

	/** @param {number | null | undefined} value */
	function favorites(value) {
		return typeof value === 'number' && value > 0 ? `♥ ${value.toLocaleString('en-US')}` : '';
	}

	/**
	 * @param {number} page
	 * @returns {string}
	 */
	function pageHref(page) {
		const params = new URLSearchParams();

		if (data.q) params.set('q', data.q);
		if (data.credit) params.set('credit', data.credit);
		if (data.minFavorites) params.set('min_favorites', data.minFavorites);
		if (data.order) params.set('order', data.order);
		if (page > 1) params.set('page', String(page));

		const query = params.toString();

		return query ? `/people?${query}` : '/people';
	}
</script>

<svelte:head>
	<title>People</title>
	<meta
		name="description"
		content="Voice actors, directors, composers and other people behind anime."
	/>
</svelte:head>

<div class="page-container">
	<header>
		<p class="eyebrow">Industry</p>
		<h1>People</h1>
	</header>

	<form class="filters" method="get" action="/people">
		<input
			type="search"
			name="q"
			value={data.q}
			placeholder="Search by name"
			aria-label="Search people"
		/>

		<Dropdown name="credit" label="Credit type" options={creditOptions} value={data.credit} />
		<Dropdown
			name="min_favorites"
			label="Popularity"
			options={popularityOptions}
			value={data.minFavorites}
		/>
		<Dropdown name="order" label="Sort by" options={orderOptions} value={data.order} />

		<button type="submit">Search</button>

		{#if hasFilters}
			<a class="clear" href="/people">Clear</a>
		{/if}
	</form>

	{#if data.error}
		<p class="status-message" role="alert">{data.error}</p>
	{:else if data.people.length === 0}
		<p class="status-message">
			{narrowed ? 'No people match these filters. Try loosening one.' : 'No people found.'}
		</p>
	{:else}
		{#if data.pagination?.items?.total}
			<p class="result-count">{data.pagination.items.total.toLocaleString('en-US')} people</p>
		{/if}

		<div class="card-grid">
			{#each data.people as person (person.externalIds.malId)}
				<PersonCard {person} detail={favorites(person.favorites)} />
			{/each}
		</div>

		{#if data.pagination && (data.pagination.has_next_page || data.page > 1)}
			<nav class="pagination" aria-label="Pagination">
				{#if data.page > 1}
					<a href={pageHref(data.page - 1)}>Previous</a>
				{/if}
				<span>
					Page {data.pagination.current_page} of {data.pagination.last_visible_page.toLocaleString(
						'en-US'
					)}
				</span>
				{#if data.pagination.has_next_page}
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
		margin: 28px 0;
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

	.result-count {
		margin: 0 0 16px;
		color: var(--muted);
		font-size: 0.88rem;
	}

	.card-grid {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 20px;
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