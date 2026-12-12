<script>
	import AnimeCard from '#lib/components/AnimeCard.svelte';

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	const producer = $derived(data.producer);
	const id = $derived(producer.externalIds.malId);
	const logo = $derived(producer.images.image ?? '');
	const initial = $derived(producer.name.trim().slice(0, 1).toUpperCase() || '?');

	const facts = $derived(
		[
			['Established', formatDate(producer.established)],
			['Anime', formatNumber(producer.animeCount)],
			['Favorites', formatNumber(producer.favorites)]
		].filter(([, value]) => value)
	);

	// Wording for the count line, one phrase per sort.
	/** @type {Record<string, string>} */
	const orderPhrases = {
		score: 'highest rated first',
		popularity: 'most popular first',
		start_date: 'newest first'
	};

	// Controls show when there is something to narrow, or a search is active
	// (so a search that matches nothing can still be changed or cleared).
	const showControls = $derived(!data.animeError && (data.anime.length > 0 || Boolean(data.q)));

	/** @param {string | null | undefined} value */
	function formatDate(value) {
		if (!value) return '';

		const date = new Date(value);

		if (Number.isNaN(date.getTime())) return '';

		// Stored at midnight UTC, so format in UTC to avoid a day shift.
		return date.toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
			timeZone: 'UTC'
		});
	}

	/** @param {number | null | undefined} value */
	function formatNumber(value) {
		return typeof value === 'number' && value > 0 ? value.toLocaleString('en-US') : '';
	}

	/**
	 * Defaults stay out of the URL, so existing links are unchanged.
	 *
	 * @param {number} page
	 * @param {{ order?: string, q?: string }} [change]
	 * @returns {string}
	 */
	function pageHref(page, { order = data.order, q = data.q } = {}) {
		const params = new URLSearchParams();

		if (q) params.set('q', q);
		if (order !== 'score') params.set('order', order);
		if (page > 1) params.set('page', String(page));

		const query = params.toString();

		return query ? `/producers/${id}?${query}` : `/producers/${id}`;
	}
</script>

<svelte:head>
	<title>{producer.name}</title>
	<meta name="description" content={`Profile and anime catalogue for ${producer.name}.`} />
</svelte:head>

<div class="page-container">
	<a class="back-link" href="/producers">← All studios &amp; producers</a>

	<div class="detail">
		<div class="logo">
			{#if logo}
				<img src={logo} alt={producer.name} />
			{:else}
				<div class="logo-placeholder" aria-hidden="true">{initial}</div>
			{/if}
		</div>

		<div class="info">
			<h1>{producer.name}</h1>
			{#if producer.japaneseName}
				<p class="alt-title">{producer.japaneseName}</p>
			{/if}

			{#if facts.length > 0}
				<dl class="facts">
					{#each facts as [label, value]}
						<div>
							<dt>{label}</dt>
							<dd>{value}</dd>
						</div>
					{/each}
				</dl>
			{/if}

			{#if producer.alternateNames.length > 0}
				<h3 class="group-title">Also known as</h3>
				<ul class="chips">
					{#each producer.alternateNames as name}
						<li><span>{name}</span></li>
					{/each}
				</ul>
			{/if}

			{#if producer.about}
				<h2>About</h2>
				<p class="about">{producer.about}</p>
			{/if}
		</div>
	</div>

	<section class="extra-section">
		<h2 class="section-heading">Anime</h2>

		{#if showControls}
			<form class="search" method="get" action={`/producers/${id}`}>
				{#if data.order !== 'score'}
					<input type="hidden" name="order" value={data.order} />
				{/if}
				<input
					type="search"
					name="q"
					value={data.q}
					maxlength="100"
					placeholder="Search this company's anime"
					aria-label="Search this company's anime"
				/>
				<button type="submit">Search</button>
				{#if data.q}
					<a class="clear" href={pageHref(1, { q: '' })}>Clear search</a>
				{/if}
			</form>

			<nav class="pills" aria-label="Sort anime">
				<span class="group-label">Sort</span>
				{#each data.orderOptions as option (option.value)}
					<a
						href={pageHref(1, { order: option.value })}
						aria-current={data.order === option.value ? 'page' : undefined}
					>
						{option.label}
					</a>
				{/each}
			</nav>
		{/if}

		{#if data.animeError}
			<p class="status-message" role="alert">{data.animeError}</p>
		{:else if data.anime.length === 0}
			<p class="status-message">
				{data.q ? `No anime match “${data.q}”.` : 'No anime are listed for this company yet.'}
			</p>
		{:else}
			{#if data.pagination?.items?.total}
				<p class="result-count">
					{data.pagination.items.total.toLocaleString('en-US')} anime{data.q
						? ` matching “${data.q}”`
						: ''}, {orderPhrases[data.order]}
				</p>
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
	</section>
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

	.detail {
		display: grid;
		grid-template-columns: 220px minmax(0, 1fr);
		gap: 40px;
		margin-top: 24px;
	}

	.logo {
		display: grid;
		align-self: start;
		aspect-ratio: 1;
		place-items: center;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 14px;
		background: var(--surface);
	}

	.logo img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	.logo-placeholder {
		color: var(--muted);
		font-size: 3.5rem;
		font-weight: 700;
	}

	h1 {
		margin: 0;
		font-size: clamp(1.8rem, 4vw, 2.8rem);
		line-height: 1.15;
		letter-spacing: -0.04em;
	}

	h2 {
		margin: 32px 0 12px;
		font-size: 1.15rem;
	}

	.alt-title {
		margin: 6px 0 0;
		color: var(--muted);
	}

	.group-title {
		margin: 24px 0 10px;
		color: var(--muted);
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.facts {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 16px 24px;
		margin: 24px 0 0;
	}

	.facts dt {
		color: var(--muted);
		font-size: 0.78rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.facts dd {
		margin: 2px 0 0;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.chips span {
		display: inline-block;
		padding: 6px 12px;
		border: 1px solid var(--border);
		border-radius: 999px;
		color: var(--muted);
		font-size: 0.85rem;
	}

	.about {
		margin: 0;
		color: var(--muted);
		line-height: 1.75;
		white-space: pre-line;
	}

	.extra-section {
		margin-top: 56px;
	}

	.section-heading {
		margin: 0 0 20px;
		font-size: 1.5rem;
		letter-spacing: -0.03em;
	}

	.search {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
		margin-bottom: 16px;
	}

	.search input[type='search'] {
		flex: 1 1 260px;
		max-width: 420px;
		min-height: 44px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--surface);
		color: inherit;
		font: inherit;
	}

	.search button {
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

	.pills {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		margin-bottom: 20px;
	}

	.pills a {
		padding: 7px 14px;
		border: 1px solid var(--border);
		border-radius: 999px;
		color: inherit;
		font-size: 0.88rem;
		text-decoration: none;
	}

	.pills a:hover,
	.pills a[aria-current='page'] {
		border-color: var(--accent);
		color: var(--accent);
	}

	.group-label {
		margin-right: 2px;
		color: var(--muted);
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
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

	@media (max-width: 800px) {
		.page-container {
			width: min(100% - 32px, 1200px);
		}

		.detail {
			grid-template-columns: 1fr;
		}

		.logo {
			width: min(180px, 50%);
		}

		.facts {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 600px) {
		.card-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px;
		}
	}
</style>