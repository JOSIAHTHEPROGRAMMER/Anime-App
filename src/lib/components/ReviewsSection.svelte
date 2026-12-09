<script>
	import { page } from '$app/state';
	import ReviewCard from '#lib/components/ReviewCard.svelte';
	import ReviewForm from '#lib/components/ReviewForm.svelte';

	/**
	 * @type {{
	 *   reviews: {
	 *     failed: boolean,
	 *     items: import('#lib/server/reviews.js').Review[],
	 *     mine: import('#lib/server/reviews.js').Review | null,
	 *     summary: { count: number, average: number | null },
	 *     page: number,
	 *     hasMore: boolean
	 *   },
	 *   malId: number,
	 *   signedIn: boolean
	 * }}
	 */
	let { reviews, malId, signedIn } = $props();

	// The anime page's own form result: reviews share the page's actions.
	const form = $derived(
		/** @type {{ section?: string, error?: string, body?: string, rating?: number, reviewId?: string | null } | null} */ (
			page.form
		)
	);

	const reviewFailure = $derived(form?.section === 'review' && form.error ? form : null);
	const likeFailure = $derived(form?.section === 'like' && form.error ? form : null);

	const loginHref = $derived(
		`/login?redirectTo=${encodeURIComponent(`/anime/${malId}`)}`
	);

	const summary = $derived(reviews.summary);

	/** @param {number} target */
	function pageHref(target) {
		const params = new URLSearchParams(page.url.search);

		if (target > 1) {
			params.set('reviews', String(target));
		} else {
			params.delete('reviews');
		}

		const query = params.toString();

		return `${page.url.pathname}${query ? `?${query}` : ''}#reviews`;
	}
</script>

<section class="reviews" id="reviews">
	<div class="head">
		<h2>Reviews</h2>
		{#if summary.count > 0 && summary.average !== null}
			<p class="summary">
				<span class="star" aria-hidden="true">★</span>
				<strong>{summary.average}</strong>
				<span class="of">/10 from {summary.count.toLocaleString('en-US')}
					{summary.count === 1 ? 'review' : 'reviews'}</span>
			</p>
		{/if}
	</div>

	{#if reviews.failed}
		<p class="status-message">Reviews couldn’t be loaded right now.</p>
	{:else}
		<div class="mine">
			{#if !signedIn}
				<p class="prompt">
					<a href={loginHref}>Sign in</a> to rate this anime and write a review.
				</p>
			{:else if reviews.mine}
				<h3>Your review</h3>
				<ReviewCard
					review={reviews.mine}
					mine
					{signedIn}
					{loginHref}
					failure={reviewFailure}
				/>
			{:else}
				<h3>Write a review</h3>
				<ReviewForm failure={reviewFailure} />
			{/if}
		</div>

		{#if reviews.items.length === 0}
			<p class="status-message">
				{reviews.mine || summary.count > 0
					? 'No other reviews yet.'
					: 'No reviews yet. Be the first to write one.'}
			</p>
		{:else}
			<ul class="list">
				{#each reviews.items as review (review._id)}
					<li>
						<ReviewCard
							{review}
							{signedIn}
							{loginHref}
							likeError={likeFailure?.reviewId === review._id ? likeFailure.error : ''}
						/>
					</li>
				{/each}
			</ul>

			{#if reviews.page > 1 || reviews.hasMore}
				<nav class="pagination" aria-label="Review pages">
					{#if reviews.page > 1}
						<a href={pageHref(reviews.page - 1)}>Previous</a>
					{/if}
					<span>Page {reviews.page}</span>
					{#if reviews.hasMore}
						<a href={pageHref(reviews.page + 1)}>Next</a>
					{/if}
				</nav>
			{/if}
		{/if}
	{/if}
</section>

<style>
	.reviews {
		margin-top: 56px;
		scroll-margin-top: 80px;
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 8px 20px;
		margin-bottom: 20px;
	}

	h2 {
		margin: 0;
		font-size: 1.5rem;
		letter-spacing: -0.03em;
	}

	h3 {
		margin: 0 0 12px;
		font-size: 1rem;
	}

	.summary {
		display: flex;
		align-items: baseline;
		gap: 6px;
		margin: 0;
		font-size: 1.1rem;
	}

	.star {
		color: #ffc53d;
	}

	.of {
		color: var(--muted);
		font-size: 0.88rem;
	}

	.mine {
		margin-bottom: 28px;
		padding: 20px;
		border: 1px solid var(--border);
		border-radius: 14px;
	}

	.mine :global(.review) {
		border: 0;
		padding: 0;
		background: transparent;
	}

	.prompt {
		margin: 0;
		color: var(--muted);
	}

	.prompt a {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
	}

	.list {
		display: grid;
		gap: 14px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.pagination {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 20px;
		margin-top: 28px;
		color: var(--muted);
	}

	.pagination a {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
	}

	.status-message {
		margin: 0;
		color: var(--muted);
	}
</style>