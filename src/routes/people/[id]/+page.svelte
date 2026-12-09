<script>
	/** @typedef {import('#lib/services/anime.js').Anime} Anime */

	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	const person = $derived(data.person);
	const id = $derived(person.externalIds.malId);
	const image = $derived(person.images.image ?? person.images.small ?? '');
	const initial = $derived(person.name.trim().slice(0, 1).toUpperCase() || '?');
	const birthday = $derived(formatDate(person.birthday));
	const website = $derived(safeUrl(person.websiteUrl));

	// Given and family names are only worth showing as a native-script name.
	const nativeName = $derived(
		/[^\x00-\x7F]/.test(`${person.familyName ?? ''}${person.givenName ?? ''}`)
			? `${person.familyName ?? ''}${person.givenName ?? ''}`.trim()
			: ''
	);

	const hasCredits = $derived(
		data.voiceRoles.total + data.staffCredits.total + data.mangaCredits.total > 0
	);

	/** @param {string | null | undefined} value */
	function formatDate(value) {
		if (!value) return '';

		const date = new Date(value);

		if (Number.isNaN(date.getTime())) return '';

		// MAL stores birthdays at midnight UTC, so format in UTC to avoid a day shift.
		return date.toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
			timeZone: 'UTC'
		});
	}

	/** @param {number | null | undefined} value */
	function formatNumber(value) {
		return typeof value === 'number' ? value.toLocaleString('en-US') : '';
	}

	/**
	 * Only plain http(s) links are rendered, never javascript: or data: URLs.
	 *
	 * @param {string | null | undefined} value
	 * @returns {string}
	 */
	function safeUrl(value) {
		if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return '';

		try {
			return new URL(value).href;
		} catch {
			return '';
		}
	}

	/** @param {Anime} anime */
	function animeTitle(anime) {
		return anime.titles.english || anime.titles.default || 'Untitled anime';
	}

	/** @param {Anime} anime */
	function animeImage(anime) {
		return anime.images.large ?? anime.images.image ?? '';
	}

	const facts = $derived(
		[
			['Family name', person.familyName],
			['Given name', person.givenName],
			['Birthday', birthday],
			['Favorites', formatNumber(person.favorites)]
		].filter(([, value]) => value)
	);
</script>

<svelte:head>
	<title>{person.name}</title>
	<meta name="description" content={`Profile and credits for ${person.name}.`} />
</svelte:head>

<div class="page-container">
	<a class="back-link" href="/people">← All people</a>

	<div class="detail">
		<div class="portrait">
			{#if image}
				<img src={image} alt={person.name} />
			{:else}
				<div class="portrait-placeholder" aria-hidden="true">{initial}</div>
			{/if}
		</div>

		<div class="info">
			<h1>{person.name}</h1>
			{#if nativeName}
				<p class="alt-title">{nativeName}</p>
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

			{#if person.alternateNames?.length}
				<h3 class="group-title">Also known as</h3>
				<ul class="chips">
					{#each person.alternateNames as name}
						<li><span>{name}</span></li>
					{/each}
				</ul>
			{/if}

			{#if website}
				<p class="website">
					<a href={website} target="_blank" rel="noopener noreferrer nofollow">Official website ↗</a>
				</p>
			{/if}

			{#if person.about}
				<h2>About</h2>
				<p class="about">{person.about}</p>
			{/if}
		</div>
	</div>

	{#if !hasCredits}
		<p class="status-message empty">No credits are listed for this person yet.</p>
	{/if}

	{#if data.voiceRoles.total > 0}
		<section class="extra-section">
			<div class="section-title">
				<h2>Voice acting roles</h2>
				{#if data.voiceRoles.total > data.voiceRoles.items.length}
					<a href={`/people/${id}/roles?tab=voice`}>View all {data.voiceRoles.total}</a>
				{/if}
			</div>
			<ul class="card-grid">
				{#each data.voiceRoles.items as credit}
					<li class="credit">
						<a class="credit-main" href={`/anime/${credit.anime.externalIds.malId}`}>
							<div class="credit-image">
								{#if animeImage(credit.anime)}
									<img src={animeImage(credit.anime)} alt="" loading="lazy" />
								{:else}
									<div class="image-placeholder">No image</div>
								{/if}
							</div>
							<h3>{animeTitle(credit.anime)}</h3>
						</a>
						<p class="credit-line">
							<a href={`/characters/${credit.character.externalIds.malId}`}>{credit.character.name}</a>
							{#if credit.role}· {credit.role}{/if}
						</p>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if data.staffCredits.total > 0}
		<section class="extra-section">
			<div class="section-title">
				<h2>Staff credits</h2>
				{#if data.staffCredits.total > data.staffCredits.items.length}
					<a href={`/people/${id}/roles?tab=staff`}>View all {data.staffCredits.total}</a>
				{/if}
			</div>
			<ul class="card-grid">
				{#each data.staffCredits.items as credit}
					<li class="credit">
						<a class="credit-main" href={`/anime/${credit.anime.externalIds.malId}`}>
							<div class="credit-image">
								{#if animeImage(credit.anime)}
									<img src={animeImage(credit.anime)} alt="" loading="lazy" />
								{:else}
									<div class="image-placeholder">No image</div>
								{/if}
							</div>
							<h3>{animeTitle(credit.anime)}</h3>
						</a>
						{#if credit.position}
							<p class="credit-line">{credit.position}</p>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if data.mangaCredits.total > 0}
		<section class="extra-section">
			<div class="section-title">
				<h2>Manga credits</h2>
			</div>
			<ul class="manga-list">
				{#each data.mangaCredits.items as credit}
					<li>
						{#if credit.manga.images.image ?? credit.manga.images.small}
							<img
								src={credit.manga.images.image ?? credit.manga.images.small}
								alt=""
								loading="lazy"
							/>
						{:else}
							<span class="manga-placeholder" aria-hidden="true"></span>
						{/if}
						<div>
							<h3>{credit.manga.titles.default}</h3>
							{#if credit.position}<p>{credit.position}</p>{/if}
						</div>
					</li>
				{/each}
			</ul>
			{#if data.mangaCredits.total > data.mangaCredits.items.length}
				<p class="status-message more">
					and {data.mangaCredits.total - data.mangaCredits.items.length} more
				</p>
			{/if}
		</section>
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

	.detail {
		display: grid;
		grid-template-columns: 280px minmax(0, 1fr);
		gap: 40px;
		margin-top: 24px;
	}

	.portrait {
		overflow: hidden;
		align-self: start;
		aspect-ratio: 3 / 4;
		border-radius: 14px;
		background: var(--surface);
	}

	.portrait img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.portrait-placeholder {
		display: grid;
		width: 100%;
		height: 100%;
		place-items: center;
		color: var(--muted);
		font-size: 4rem;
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
		grid-template-columns: repeat(2, minmax(0, 1fr));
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

	.website {
		margin: 20px 0 0;
	}

	.website a {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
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

	.section-title {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 20px;
	}

	.section-title h2 {
		margin: 0;
		font-size: 1.5rem;
		letter-spacing: -0.03em;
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

	.credit h3 {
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

	.manga-list {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.manga-list li {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 10px 14px;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
	}

	.manga-list img,
	.manga-placeholder {
		width: 44px;
		height: 60px;
		flex: none;
		border-radius: 6px;
		background: var(--border);
		object-fit: cover;
	}

	.manga-list h3 {
		margin: 0;
		font-size: 0.92rem;
		font-weight: 650;
	}

	.manga-list p {
		margin: 3px 0 0;
		color: var(--muted);
		font-size: 0.8rem;
	}

	.status-message {
		color: var(--muted);
	}

	.empty {
		margin-top: 48px;
	}

	.more {
		margin: 12px 0 0;
		font-size: 0.85rem;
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

		.portrait {
			width: min(240px, 60%);
		}

		.manga-list,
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