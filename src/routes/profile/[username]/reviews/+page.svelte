<script>
	/** @type {{ data: import('./$types').PageData }} */
	let { data } = $props();

	const base = $derived(`/profile/${encodeURIComponent(data.username)}`);

	/**
	 * @param {string} value
	 * @returns {string}
	 */
	function formatDate(value) {
		const parsed = new Date(value);

		return Number.isNaN(parsed.getTime())
			? ''
			: parsed.toLocaleDateString('en-US', {
					year: 'numeric',
					month: 'short',
					day: 'numeric',
					timeZone: 'UTC'
				});
	}

	/**
	 * @param {number} page
	 * @returns {string}
	 */
	function pageHref(page) {
		return page > 1 ? `${base}/reviews?page=${page}` : `${base}/reviews`;
	}

	const emptyMessage = $derived(
		data.page > 1
			? 'There’s nothing on this page.'
			: data.isMe
				? 'You haven’t written any reviews yet. Find an anime and share what you thought.'
				: `${data.username} hasn’t written any reviews yet.`
	);
</script>

<svelte:head>
	<title>Reviews · {data.username}</title>
</svelte:head>

<div class="page-container">
	<a class="back-link" href={base}>← Back to {data.username}</a>
	<h1>Reviews</h1>
	<p class="count">{data.total.toLocaleString('en-US')} {data.total === 1 ? 'review' : 'reviews'}</p>

	{#if data.failed}
		<p class="status-message" role="alert">
			Reviews couldn’t be loaded right now. Try refreshing the page.
		</p>
	{:else if data.reviews.length === 0}
		<div class="empty">
			<p>{emptyMessage}</p>
			{#if data.page > 1}
				<a class="inline" href={pageHref(1)}>Back to the newest</a>
			{:else if data.isMe}
				<a class="inline" href="/browse">Browse anime</a>
			{/if}
		</div>
	{:else}
		<ul class="reviews">
			{#each data.reviews as review (review._id)}
				<li>
					{#if review.malId !== null}
						<a class="poster" href={`/anime/${review.malId}`} tabindex="-1" aria-hidden="true">
							{#if review.imageUrl}
								<img src={review.imageUrl} alt="" loading="lazy" />
							{/if}
						</a>
					{:else}
						<span class="poster" aria-hidden="true">
							{#if review.imageUrl}
								<img src={review.imageUrl} alt="" loading="lazy" />
							{/if}
						</span>
					{/if}

					<div class="body">
						<div class="head">
							<h2>
								{#if review.malId !== null}
									<a href={`/anime/${review.malId}`}>
										{review.animeTitle || 'View this anime'}
									</a>
								{:else}
									{review.animeTitle || 'Unknown anime'}
								{/if}
							</h2>
							<p class="rating" aria-label={`Rated ${review.rating} out of 10`}>
								<span class="star" aria-hidden="true">★</span>
								<strong>{review.rating}</strong><span class="of">/10</span>
							</p>
						</div>

						<p class="text">{review.body}</p>

						<p class="foot">
							<span>♥ {review.likes}</span>
							{#if formatDate(review.createdAt)}
								<span>
									{formatDate(review.createdAt)}{review.updatedAt !== review.createdAt
										? ' · edited'
										: ''}
								</span>
							{/if}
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
</div>

<style>
	.page-container {
		width: min(760px, calc(100% - 48px));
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
	}

	.count {
		margin: 6px 0 24px;
		color: var(--muted);
		font-size: 0.9rem;
	}

	.reviews {
		display: grid;
		gap: 14px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.reviews li {
		display: flex;
		gap: 16px;
		padding: 14px;
		border: 1px solid var(--border);
		border-radius: 14px;
		background: var(--surface);
	}

	.poster {
		display: block;
		width: 72px;
		height: 104px;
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
		display: grid;
		flex: 1;
		min-width: 0;
		align-content: start;
		gap: 10px;
	}

	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
	}

	h2 {
		margin: 0;
		font-size: 1.05rem;
		line-height: 1.35;
		overflow-wrap: anywhere;
	}

	h2 a {
		color: inherit;
		text-decoration: none;
	}

	.rating {
		display: flex;
		flex: none;
		align-items: baseline;
		gap: 4px;
		margin: 0;
	}

	.star {
		color: #ffc53d;
	}

	.of {
		color: var(--muted);
		font-size: 0.8rem;
	}

	.text {
		margin: 0;
		line-height: 1.65;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}

	.foot {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
		margin: 0;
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
		margin: 0;
		color: var(--muted);
	}

	.empty {
		padding: 36px 24px;
		border: 1px dashed var(--border);
		border-radius: 14px;
		color: var(--muted);
		text-align: center;
	}

	.empty p {
		margin: 0 0 12px;
	}

	@media (max-width: 600px) {
		.page-container {
			width: min(100% - 32px, 760px);
			padding-top: 24px;
		}

		.poster {
			width: 56px;
			height: 80px;
		}
	}
</style>