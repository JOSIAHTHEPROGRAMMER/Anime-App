<script>
	import AnimeCard from '#lib/components/AnimeCard.svelte';
	import CharacterCard from '#lib/components/CharacterCard.svelte';
	import PersonCard from '#lib/components/PersonCard.svelte';
	import WatchlistControls from '#lib/components/WatchlistControls.svelte';
	import ReviewsSection from '#lib/components/ReviewsSection.svelte';
	import RelatedSection from '#lib/components/RelatedSection.svelte';

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	const anime = $derived(data.anime);
	const title = $derived(anime.titles.english || anime.titles.default || 'Untitled anime');
	const image = $derived(anime.images.large ?? anime.images.image ?? '');
	const malId = $derived(anime.externalIds.malId);

	// Build the embed URL ourselves: the provider's embed_url autoplays.
	const trailerId = $derived.by(() => {
		const id = anime.trailer?.youtubeId ?? '';

		return anime.trailer?.playable && /^[\w-]{11}$/.test(id) ? id : '';
	});

	/** @param {number | null | undefined} value */
	function formatNumber(value) {
		return typeof value === 'number' ? value.toLocaleString('en-US') : '—';
	}

	const facts = $derived([
		['Type', anime.type],
		['Status', anime.status],
		['Episodes', anime.episodes],
		['Duration', anime.duration],
		['Aired', anime.aired?.label],
		['Season', anime.season && anime.year ? `${anime.season} ${anime.year}` : null],
		['Source', anime.source],
		['Rating', anime.rating]
	]);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={anime.synopsis.slice(0, 160)} />
</svelte:head>

<div class="page-container">
	<a class="back-link" href="/browse">← Back to browse</a>

	<div class="detail">
		<div class="poster">
			{#if image}
				<img src={image} alt={title} />
			{:else}
				<div class="image-placeholder">No image available</div>
			{/if}
		</div>

		<div class="info">
			<h1>{title}</h1>
			{#if anime.titles.japanese}
				<p class="alt-title">{anime.titles.japanese}</p>
			{/if}

			<dl class="stats">
				<div>
					<dt>Score</dt>
					<dd>{anime.score ?? '—'}</dd>
				</div>
				<div>
					<dt>Rank</dt>
					<dd>{anime.rank ? `#${anime.rank}` : '—'}</dd>
				</div>
				<div>
					<dt>Popularity</dt>
					<dd>{anime.popularity ? `#${anime.popularity}` : '—'}</dd>
				</div>
				<div>
					<dt>Members</dt>
					<dd>{formatNumber(anime.members)}</dd>
				</div>

				<WatchlistControls
					entry={data.watchEntry}
					failed={data.watchFailed}
					signedIn={Boolean(data.user)}
					loginHref={`/login?redirectTo=${encodeURIComponent(`/anime/${malId}`)}`}
				/>
			</dl>

			{#if anime.genres.length > 0}
				<ul class="chips" aria-label="Genres">
					{#each anime.genres as genre (genre.externalIds.malId)}
						<li><a href={`/browse?genre=${genre.externalIds.malId}`}>{genre.name}</a></li>
					{/each}
				</ul>
			{/if}

			<h2>Synopsis</h2>
			<p class="synopsis">{anime.synopsis || 'No synopsis available.'}</p>

			<h2>Details</h2>
			<dl class="facts">
				{#each facts as [label, value]}
					{#if value !== null && value !== undefined && value !== ''}
						<div>
							<dt>{label}</dt>
							<dd class:capitalize={label === 'Season'}>{value}</dd>
						</div>
					{/if}
				{/each}
			</dl>

			{#if anime.studios.length > 0}
				<h3 class="group-title">Studios</h3>
				<ul class="chips" aria-label="Studios">
					{#each anime.studios as studio (studio.externalIds.malId)}
						<li><a href={`/producers/${studio.externalIds.malId}`}>{studio.name}</a></li>
					{/each}
				</ul>
			{/if}

			{#if anime.producers.length > 0}
				<h3 class="group-title">Producers</h3>
				<ul class="chips" aria-label="Producers">
					{#each anime.producers as producer (producer.externalIds.malId)}
						<li><a href={`/producers/${producer.externalIds.malId}`}>{producer.name}</a></li>
					{/each}
				</ul>
			{/if}

			{#if anime.themes.length > 0 || anime.demographics.length > 0}
				<h3 class="group-title">Themes</h3>
				<ul class="chips muted" aria-label="Themes and demographics">
					{#each [...anime.themes, ...anime.demographics] as tag (tag.externalIds.malId)}
						<li><a href={`/browse?genre=${tag.externalIds.malId}`}>{tag.name}</a></li>
					{/each}
				</ul>
			{/if}

			{#if trailerId}
				<h2>Trailer</h2>
				<div class="trailer">
					<iframe
						src={`https://www.youtube-nocookie.com/embed/${trailerId}`}
						title={`${title} trailer`}
						loading="lazy"
						referrerpolicy="strict-origin-when-cross-origin"
						allow="encrypted-media; picture-in-picture"
						allowfullscreen
					></iframe>
				</div>
			{/if}
		</div>
	</div>

	<section class="extra-section">
		{#await data.characters}
			<div class="section-title"><h2>Characters &amp; voice actors</h2></div>
			<p class="status-message" aria-live="polite">Loading characters…</p>
		{:then characters}
			<div class="section-title">
				<h2>Characters &amp; voice actors</h2>
				{#if characters.total > characters.items.length}
					<a href={`/anime/${malId}/characters`}>View all {characters.total}</a>
				{/if}
			</div>
			{#if characters.failed}
				<p class="status-message">Characters couldn't be loaded right now.</p>
			{:else if characters.items.length === 0}
				<p class="status-message">No characters are listed for this anime yet.</p>
			{:else}
				<div class="card-grid">
					{#each characters.items as character (character.externalIds.malId)}
						<CharacterCard {character} moreHref={`/anime/${malId}/characters`} />
					{/each}
				</div>
			{/if}
		{/await}
	</section>

	<section class="extra-section">
		{#await data.staff}
			<div class="section-title"><h2>Staff</h2></div>
			<p class="status-message" aria-live="polite">Loading staff…</p>
		{:then staff}
			<div class="section-title">
				<h2>Staff</h2>
				{#if staff.total > staff.items.length}
					<a href={`/anime/${malId}/staff`}>View all {staff.total}</a>
				{/if}
			</div>
			{#if staff.failed}
				<p class="status-message">Staff couldn't be loaded right now.</p>
			{:else if staff.items.length === 0}
				<p class="status-message">No staff are listed for this anime yet.</p>
			{:else}
				<div class="card-grid">
					{#each staff.items as entry (entry.person.externalIds.malId)}
						<PersonCard person={entry.person} subtitle={entry.positions.join(', ')} />
					{/each}
				</div>
			{/if}
		{/await}
	</section>

	{#await data.relations}
		<section class="extra-section">
			<div class="section-title"><h2>Related</h2></div>
			<p class="status-message" aria-live="polite">Loading related titles…</p>
		</section>
	{:then relations}
		<RelatedSection related={relations} />
	{/await}

	<section class="extra-section">
		{#await data.recommendations}
			<div class="section-title"><h2>Recommendations</h2></div>
			<p class="status-message" aria-live="polite">Loading recommendations…</p>
		{:then recommendations}
			<div class="section-title">
				<h2>Recommendations</h2>
				{#if recommendations.total > recommendations.items.length}
					<a href={`/anime/${malId}/recommendations`}>View all {recommendations.total}</a>
				{/if}
			</div>
			{#if recommendations.failed}
				<p class="status-message">Recommendations couldn't be loaded right now.</p>
			{:else if recommendations.items.length === 0}
				<p class="status-message">No recommendations for this anime yet.</p>
			{:else}
				<div class="card-grid">
					{#each recommendations.items as recommendation (recommendation.entry.id)}
						<AnimeCard anime={recommendation.entry} />
					{/each}
				</div>
			{/if}
		{/await}
	</section>

	<ReviewsSection reviews={data.reviews} {malId} signedIn={Boolean(data.user)} />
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
		grid-template-columns: 280px minmax(0, 1fr);
		gap: 40px;
		margin-top: 24px;
	}

	.poster {
		overflow: hidden;
		align-self: start;
		aspect-ratio: 2 / 3;
		border-radius: 14px;
		background: var(--surface);
	}

	.poster img {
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

	.group-title {
		margin: 24px 0 10px;
		color: var(--muted);
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.alt-title {
		margin: 6px 0 0;
		color: var(--muted);
	}

	.stats {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 12px;
		margin: 24px 0;
	}

	.stats > div {
		padding: 14px 16px;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
	}

	.stats dt,
	.facts dt {
		color: var(--muted);
		font-size: 0.78rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.stats dd {
		margin: 4px 0 0;
		font-size: 1.3rem;
		font-weight: 700;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.chips a{
		display: inline-block;
		padding: 6px 12px;
		border: 1px solid var(--border);
		border-radius: 999px;
		color: inherit;
		font-size: 0.85rem;
		text-decoration: none;
	}

	.chips a:hover {
		border-color: var(--accent);
		color: var(--accent);
	}

	.chips.muted a {
		color: var(--muted);
	}

	.synopsis {
		margin: 0;
		color: var(--muted);
		line-height: 1.75;
		white-space: pre-line;
	}

	.facts {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px 24px;
		margin: 0;
	}

	.facts dd {
		margin: 2px 0 0;
	}

	.capitalize {
		text-transform: capitalize;
	}

	.trailer {
		aspect-ratio: 16 / 9;
		overflow: hidden;
		border-radius: 12px;
		background: var(--surface);
	}

	.trailer iframe {
		width: 100%;
		height: 100%;
		border: 0;
	}

	.extra-section {
		margin-top: 56px;
	}

	.section-title {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 20px;
	}

	.extra-section h2 {
		margin: 0 0 20px;
		font-size: 1.5rem;
		letter-spacing: -0.03em;
	}

	.section-title h2 {
		margin: 0;
	}

	.section-title a {
		color: var(--accent);
		font-size: 0.9rem;
		font-weight: 600;
		text-decoration: none;
	}

	.card-grid {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 20px;
	}

	.status-message {
		margin: 0;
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

		.poster {
			width: min(240px, 60%);
		}

		.stats {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.facts {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 600px) {
		.card-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px;
		}
	}
</style>