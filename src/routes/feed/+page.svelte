<script>
	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	const MINUTE = 60 * 1000;
	const HOUR = 60 * MINUTE;
	const DAY = 24 * HOUR;

	/**
	 * Elapsed time never depends on a time zone, so the server and the browser
	 * agree. Older items fall back to a UTC date.
	 *
	 * @param {string} value
	 */
	function ago(value) {
		const then = new Date(value).getTime();

		if (Number.isNaN(then)) return '';

		const elapsed = Math.max(0, Date.now() - then);

		if (elapsed < MINUTE) return 'just now';
		if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)} min ago`;
		if (elapsed < DAY) {
			const hours = Math.floor(elapsed / HOUR);

			return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
		}
		if (elapsed < 7 * DAY) {
			const days = Math.floor(elapsed / DAY);

			return `${days} ${days === 1 ? 'day' : 'days'} ago`;
		}

		return new Date(then).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			timeZone: 'UTC'
		});
	}

	/** @param {string} name */
	function initial(name) {
		return name.trim().slice(0, 1).toUpperCase() || '?';
	}

	/**
	 * @param {number} page
	 * @returns {string}
	 */
	function pageHref(page) {
		const params = new URLSearchParams();

		if (data.find) params.set('find', data.find);
		if (page > 1) params.set('page', String(page));

		const query = params.toString();

		return query ? `/feed?${query}` : '/feed';
	}

	const isEmpty = $derived(!data.failed && data.items.length === 0);
</script>

<svelte:head>
	<title>Activity feed</title>
</svelte:head>

<div class="page-container">
	<header>
		<p class="eyebrow">Community</p>
		<h1>Activity feed</h1>
		<p class="intro">What the people you follow have been watching and reviewing.</p>
	</header>

	<section class="finder" aria-labelledby="finder-heading">
		<h2 id="finder-heading">Find people to follow</h2>

		<form method="get" action="/feed">
			<input
				type="search"
				name="find"
				value={data.find}
				placeholder="Search by username"
				aria-label="Search for people by username"
				minlength="2"
				maxlength="50"
			/>
			<button type="submit">Search</button>
			{#if data.find}
				<a class="clear" href="/feed">Clear</a>
			{/if}
		</form>

		{#if data.find && !data.searching}
			<p class="status-message">Type at least 2 characters.</p>
		{:else if data.peopleFailed}
			<p class="status-message" role="alert">Search isn’t available right now.</p>
		{:else if data.searching && data.people.length === 0}
			<p class="status-message">No one found for “{data.find}”.</p>
		{:else if data.people.length > 0}
			<ul class="people">
				{#each data.people as person (person._id)}
					<li>
						<a href={`/profile/${encodeURIComponent(person.username)}`}>
							<span class="avatar" aria-hidden="true">
								{#if person.avatarUrl}
									<img src={person.avatarUrl} alt="" loading="lazy" />
								{:else}
									{initial(person.username)}
								{/if}
							</span>
							<span class="person-text">
								<strong>{person.username}</strong>
								{#if person.bio}<span class="bio">{person.bio}</span>{/if}
							</span>
							{#if person.isFollowing}<span class="tag">Following</span>{/if}
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section aria-labelledby="activity-heading">
		<h2 id="activity-heading" class="section-title">Recent activity</h2>

		{#if data.failed}
			<p class="status-message" role="alert">
				The feed couldn’t be loaded right now. Try refreshing the page.
			</p>
		{:else if isEmpty && data.page > 1}
			<p class="status-message">
				There’s nothing on this page. <a class="inline" href="/feed">Back to the latest</a>
			</p>
		{:else if isEmpty}
			<div class="empty">
				<p class="title">Nothing here yet.</p>
				<p>
					Follow a few people and their activity shows up here. Use the search above to find
					someone.
				</p>
			</div>
		{:else}
			<ul class="items">
				{#each data.items as item (item._id)}
					<li>
						{#if item.malId !== null}
							<a class="poster" href={`/anime/${item.malId}`} tabindex="-1" aria-hidden="true">
								{#if item.imageUrl}
									<img src={item.imageUrl} alt="" loading="lazy" />
								{/if}
							</a>
						{:else}
							<span class="poster" aria-hidden="true">
								{#if item.imageUrl}
									<img src={item.imageUrl} alt="" loading="lazy" />
								{/if}
							</span>
						{/if}

						<div class="body">
							<p class="sentence">
								<a class="user" href={`/profile/${encodeURIComponent(item.user.username)}`}>
									{item.user.username}
								</a>
								{item.action}
								{#if item.malId !== null}
									<a class="anime" href={`/anime/${item.malId}`}>{item.animeTitle}</a>
								{:else}
									<span class="anime-plain">{item.animeTitle}</span>
								{/if}
							</p>
							<p class="when">
								<time datetime={item.createdAt}>{ago(item.createdAt)}</time>
							</p>
						</div>
					</li>
				{/each}
			</ul>

			{#if data.page > 1 || data.hasMore}
				<nav class="pagination" aria-label="Pagination">
					{#if data.page > 1}
						<a href={pageHref(data.page - 1)}>Newer</a>
					{/if}
					<span>Page {data.page}</span>
					{#if data.hasMore}
						<a href={pageHref(data.page + 1)}>Older</a>
					{/if}
				</nav>
			{/if}
		{/if}
	</section>
</div>

<style>
	.page-container {
		width: min(760px, calc(100% - 48px));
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
		margin: 10px 0 0;
		color: var(--muted);
	}

	.finder {
		margin-top: 32px;
		padding: 20px;
		border: 1px solid var(--border);
		border-radius: 14px;
		background: var(--surface);
	}

	.finder h2,
	.section-title {
		margin: 0 0 14px;
		font-size: 1.1rem;
	}

	.section-title {
		margin-top: 40px;
		font-size: 1.4rem;
		letter-spacing: -0.03em;
	}

	.finder form {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
	}

	.finder input {
		flex: 1 1 220px;
		min-height: 44px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: transparent;
		color: inherit;
		font: inherit;
	}

	.finder button {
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

	.people {
		display: grid;
		gap: 6px;
		margin: 16px 0 0;
		padding: 0;
		list-style: none;
	}

	.people a {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 8px 10px;
		border-radius: 10px;
		color: inherit;
		text-decoration: none;
	}

	.avatar {
		display: grid;
		width: 36px;
		height: 36px;
		flex: none;
		place-items: center;
		overflow: hidden;
		border-radius: 50%;
		background: var(--accent);
		color: white;
		font-size: 0.85rem;
		font-weight: 700;
	}

	.avatar img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.person-text {
		display: grid;
		flex: 1;
		min-width: 0;
	}

	.bio {
		overflow: hidden;
		color: var(--muted);
		font-size: 0.82rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.tag {
		padding: 2px 10px;
		border: 1px solid var(--border);
		border-radius: 999px;
		color: var(--muted);
		font-size: 0.75rem;
	}

	.items {
		display: grid;
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.items li {
		display: flex;
		gap: 14px;
		padding: 12px;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
	}

	.poster {
		display: block;
		width: 52px;
		height: 74px;
		flex: none;
		overflow: hidden;
		border-radius: 8px;
		background: var(--border);
	}

	.poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.body {
		min-width: 0;
	}

	.sentence {
		margin: 0;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}

	.user {
		color: inherit;
		font-weight: 700;
		text-decoration: none;
	}

	.anime {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
	}

	.anime-plain {
		font-weight: 600;
	}

	.when {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: 0.8rem;
	}

	.pagination {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 20px;
		margin-top: 28px;
		color: var(--muted);
	}

	.pagination a,
	.inline {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
	}

	.status-message {
		margin: 14px 0 0;
		color: var(--muted);
	}

	.empty {
		padding: 36px 24px;
		border: 1px dashed var(--border);
		border-radius: 14px;
		text-align: center;
	}

	.empty p {
		margin: 6px 0 0;
		color: var(--muted);
	}

	.empty .title {
		margin: 0;
		color: inherit;
		font-weight: 650;
	}

	@media (max-width: 600px) {
		.page-container {
			width: min(100% - 32px, 760px);
			padding-top: 24px;
		}
	}
</style>