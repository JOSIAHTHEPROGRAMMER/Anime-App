<script>
	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	/** @param {string} name */
	function initial(name) {
		return name.trim().slice(0, 1).toUpperCase() || '?';
	}

	/** @param {number} value */
	function format(value) {
		return value.toLocaleString('en-US');
	}

	const base = $derived(`/profile/${encodeURIComponent(data.username)}`);

	const tabs = $derived([
		{ key: 'followers', label: 'Followers', count: data.counts.followers },
		{ key: 'following', label: 'Following', count: data.counts.following }
	]);

	const emptyMessage = $derived(
		data.tab === 'followers'
			? `${data.username} doesn’t have any followers yet.`
			: `${data.username} isn’t following anyone yet.`
	);

	/**
	 * Link to a page of the current tab. Page 1 stays out of the URL.
	 *
	 * @param {number} page
	 * @returns {string}
	 */
	function pageHref(page) {
		const params = new URLSearchParams({ tab: data.tab });

		if (page > 1) params.set('page', String(page));

		return `${base}/connections?${params}`;
	}
</script>

<svelte:head>
	<title>{data.tab === 'followers' ? 'Followers' : 'Following'} · {data.username}</title>
</svelte:head>

<div class="page-container">
	<a class="back-link" href={base}>← Back to {data.username}</a>
	<h1>{data.username}</h1>

	<nav class="tabs" aria-label="Connections">
		{#each tabs as tab (tab.key)}
			<a
				href={`${base}/connections?tab=${tab.key}`}
				aria-current={data.tab === tab.key ? 'page' : undefined}
			>
				{tab.label} <span>{format(tab.count)}</span>
			</a>
		{/each}
	</nav>

	{#if data.failed}
		<p class="status-message" role="alert">This list couldn’t be loaded right now. Try refreshing.</p>
	{:else if data.people.length === 0}
		<p class="status-message">
			{data.page > 1 ? 'There’s nobody on this page.' : emptyMessage}
		</p>
		{#if data.page > 1}
			<p class="pager">
				<a href={pageHref(1)}>Back to the first page</a>
			</p>
		{/if}
	{:else}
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
						<span class="name">{person.username}</span>
					</a>
				</li>
			{/each}
		</ul>

		{#if data.page > 1 || data.hasMore}
			<nav class="pager" aria-label="Pagination">
				{#if data.page > 1}
					<a href={pageHref(data.page - 1)}>Previous</a>
				{/if}
				<span>Page {data.page}</span>
				{#if data.hasMore}
					<a href={pageHref(data.page + 1)}>Next</a>
				{/if}
			</nav>
		{/if}
	{/if}
</div>

<style>
	.page-container {
		width: min(640px, calc(100% - 48px));
		margin: 0 auto;
		padding: 40px 0 80px;
	}

	.back-link {
		color: var(--muted);
		font-size: 0.9rem;
		text-decoration: none;
	}

	h1 {
		margin: 14px 0 0;
		font-size: 2rem;
		letter-spacing: -0.04em;
		overflow-wrap: anywhere;
	}

	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 22px 0 26px;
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

	.tabs a[aria-current='page'] {
		border-color: var(--accent);
		color: var(--accent);
	}

	.people {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.people a {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 10px 14px;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
		color: inherit;
		text-decoration: none;
	}

	.avatar {
		display: grid;
		width: 40px;
		height: 40px;
		flex: none;
		place-items: center;
		overflow: hidden;
		border-radius: 50%;
		background: var(--accent);
		color: white;
		font-weight: 700;
	}

	.avatar img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.name {
		overflow: hidden;
		font-weight: 650;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.pager {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 20px;
		margin-top: 28px;
		color: var(--muted);
	}

	.pager a {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
	}

	.status-message {
		margin: 0;
		padding: 28px 24px;
		border: 1px dashed var(--border);
		border-radius: 14px;
		color: var(--muted);
		text-align: center;
	}

	@media (max-width: 600px) {
		.page-container {
			width: min(100% - 32px, 640px);
			padding-top: 24px;
		}
	}
</style>