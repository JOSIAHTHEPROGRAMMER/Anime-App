<script>
	import AnimeCard from '#lib/components/AnimeCard.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	/** @param {string} value */
	function capitalize(value) {
		return value.charAt(0).toUpperCase() + value.slice(1);
	}

	const heading = $derived(
		data.view === 'past'
			? `${capitalize(data.season ?? '')} ${data.year}`
			: data.view === 'upcoming'
				? 'Upcoming'
				: 'This season'
	);

	const seasonOptions = $derived(
		data.seasons.map((/** @type {string} */ season) => ({ value: season, label: capitalize(season) }))
	);

	const yearOptions = $derived(
		data.years.map((/** @type {number} */ year) => ({ value: String(year), label: String(year) }))
	);

	/**
	 * Builds a seasonal URL that keeps the current view.
	 *
	 * @param {number} page
	 * @returns {string}
	 */
	function pageHref(page) {
		const params = new URLSearchParams();

		if (data.view === 'upcoming') params.set('view', 'upcoming');
		if (data.view === 'past' && data.season && data.year) {
			params.set('year', String(data.year));
			params.set('season', data.season);
		}
		if (page > 1) params.set('page', String(page));

		const query = params.toString();

		return query ? `/seasonal?${query}` : '/seasonal';
	}
</script>

<svelte:head>
	<title>{heading} anime</title>
	<meta
		name="description"
		content="Browse anime by season: what's airing now, what's coming up, and past seasons back to 1917."
	/>
</svelte:head>

<div class="page-container">
	<header>
		<p class="eyebrow">Seasonal</p>
		<h1>{heading}</h1>
	</header>

	<nav class="tabs" aria-label="Season view">
		<a href="/seasonal" aria-current={data.view === 'now' ? 'page' : undefined}>This season</a>
		<a
			href="/seasonal?view=upcoming"
			aria-current={data.view === 'upcoming' ? 'page' : undefined}
		>
			Upcoming
		</a>
		<span class="tab-label" class:current={data.view === 'past'}>Past seasons</span>
	</nav>

	<form class="picker" method="get" action="/seasonal">
		<div class="field">
			<span class="field-label">Season</span>
			<Dropdown
				name="season"
				label="Season"
				options={seasonOptions}
				value={data.pickerSeason}
			/>
		</div>

		<div class="field">
			<span class="field-label">Year</span>
			<Dropdown
				name="year"
				label="Year"
				options={yearOptions}
				value={String(data.pickerYear)}
			/>
		</div>

		<button type="submit">Go</button>
	</form>

	{#if data.error}
		<p class="status-message" role="alert">{data.error}</p>
	{:else if data.anime.length === 0}
		<p class="status-message">No anime are listed for this season.</p>
	{:else}
		{#if data.pagination?.items?.total}
			<p class="result-count">{data.pagination.items.total.toLocaleString('en-US')} anime</p>
		{/if}

		<div class="card-grid">
			{#each data.anime as anime (anime.id)}
				<AnimeCard {anime} />
			{/each}
		</div>

		{#if data.pagination && (data.pagination.has_next_page || data.page > 1)}
			<nav class="pagination" aria-label="Pagination">
				{#if data.page > 1}
					<a href={pageHref(data.page - 1)}>Previous</a>
				{/if}
				<span>Page {data.pagination.current_page} of {data.pagination.last_visible_page}</span>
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

	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 24px;
	}

	.tabs a,
	.tab-label {
		padding: 7px 14px;
		border: 1px solid var(--border);
		border-radius: 999px;
		color: inherit;
		font-size: 0.88rem;
		text-decoration: none;
	}

	.tab-label {
		color: var(--muted);
	}

	.tabs a[aria-current='page'],
	.tab-label.current {
		border-color: var(--accent);
		color: var(--accent);
	}

	.picker {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 12px;
		margin: 20px 0 32px;
	}

	.field {
		display: grid;
		gap: 4px;
	}

	.field-label {
		color: var(--muted);
		font-size: 0.78rem;
	}

	.picker button {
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