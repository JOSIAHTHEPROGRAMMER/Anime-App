<script>
	import { applyAction, enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import ReviewForm from '#lib/components/ReviewForm.svelte';
	import { toast } from '#lib/stores/toast.svelte.js';

	/**
	 * @typedef {import('#lib/server/reviews.js').Review} Review
	 */

	/**
	 * @type {{
	 *   review: Review,
	 *   mine?: boolean,
	 *   signedIn: boolean,
	 *   loginHref: string,
	 *   failure?: { error?: string, body?: string, rating?: number } | null,
	 *   likeError?: string
	 * }}
	 */
	let { review, mine = false, signedIn, loginHref, failure = null, likeError = '' } = $props();

	let editing = $state(false);
	let confirmingDelete = $state(false);
	let pending = $state(false);
	let error = $state('');

	// A failed save returns here so the editor stays open with what was typed.
	$effect(() => {
		if (mine && failure) editing = true;
	});

	const initial = $derived(review.user.username.trim().slice(0, 1).toUpperCase() || '?');
	const profileHref = $derived(`/profile/${encodeURIComponent(review.user.username)}`);
	const date = $derived(formatDate(review.createdAt));
	const edited = $derived(review.updatedAt !== review.createdAt);

	/** @param {string} value */
	function formatDate(value) {
		const parsed = new Date(value);

		return Number.isNaN(parsed.getTime())
			? ''
			: parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
	}

	/**
	 * Ignores a second click while a request is in flight, then refreshes the
	 * page data so counts and states match the server.
	 *
	 * @param {{ cancel: () => void }} input
	 */
	function handle({ cancel }) {
		if (pending) {
			cancel();
			return;
		}

		pending = true;
		error = '';

		// Only a delete changes what the card is, so only a delete gets a success toast.
		const deleting = confirmingDelete;

		return async (/** @type {{ result: any }} */ { result }) => {
			try {
				if (result.type === 'redirect') {
					await applyAction(result);
					return;
				}

				if (result.type === 'failure' || result.type === 'error') {
					error =
						typeof result.data?.error === 'string'
							? result.data.error
							: 'Something went wrong. Please try again.';
					return;
				}

				if (deleting) toast.success('Review deleted');

				confirmingDelete = false;
				await refreshAll();
			} finally {
				pending = false;
			}
		};
	}
</script>

<article class="review" class:mine>
	<header>
		<a class="avatar" href={profileHref} aria-hidden="true" tabindex="-1">
			{#if review.user.avatarUrl}
				<img src={review.user.avatarUrl} alt="" loading="lazy" />
			{:else}
				<span>{initial}</span>
			{/if}
		</a>

		<div class="who">
			<a class="name" href={profileHref}>{review.user.username}</a>
			{#if mine}<span class="you">You</span>{/if}
			{#if date}
				<p class="when">{date}{edited ? ' · edited' : ''}</p>
			{/if}
		</div>

		<p class="rating" aria-label={`Rated ${review.rating} out of 10`}>
			<span class="star" aria-hidden="true">★</span>
			<strong>{review.rating}</strong><span class="of">/10</span>
		</p>
	</header>

	{#if editing}
		<ReviewForm
			initial={{ rating: review.rating, body: review.body }}
			{failure}
			oncancel={() => (editing = false)}
			onsaved={() => (editing = false)}
		/>
	{:else}
		<p class="body">{review.body}</p>

		<footer>
			{#if mine}
				<div class="owner">
					<span class="likes">♥ {review.likes}</span>

					<button type="button" class="link" onclick={() => (editing = true)}>Edit</button>

					{#if confirmingDelete}
						<form method="post" action="?/deleteReview" use:enhance={handle}>
							<span>Delete your review?</span>
							<button type="submit" class="danger" disabled={pending}>Yes, delete</button>
							<button type="button" class="link" onclick={() => (confirmingDelete = false)}>
								Cancel
							</button>
						</form>
					{:else}
						<button type="button" class="link" onclick={() => (confirmingDelete = true)}>
							Delete
						</button>
					{/if}
				</div>
			{:else if signedIn}
				<form method="post" action="?/like" use:enhance={handle}>
					<input type="hidden" name="reviewId" value={review._id} />
					<button
						type="submit"
						class="like"
						class:liked={review.likedByMe}
						disabled={pending}
						aria-pressed={review.likedByMe}
						aria-label={review.likedByMe ? 'Remove your like' : 'Like this review'}
					>
						{review.likedByMe ? '♥' : '♡'} {review.likes}
					</button>
				</form>
			{:else}
				<a class="like" href={loginHref} aria-label="Sign in to like this review">
					♡ {review.likes}
				</a>
			{/if}

			{#if error || likeError}
				<p class="error" role="alert">{error || likeError}</p>
			{/if}
		</footer>
	{/if}
</article>

<style>
	.review {
		display: grid;
		gap: 14px;
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 14px;
		background: var(--surface);
	}

	.review.mine {
		border-color: var(--accent);
	}

	header {
		display: flex;
		align-items: center;
		gap: 12px;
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
		text-decoration: none;
	}

	.avatar img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.who {
		display: flex;
		flex: 1;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 2px 8px;
		min-width: 0;
	}

	.name {
		overflow: hidden;
		color: inherit;
		font-weight: 650;
		text-decoration: none;
		text-overflow: ellipsis;
	}

	.you {
		padding: 1px 8px;
		border: 1px solid var(--accent);
		border-radius: 999px;
		color: var(--accent);
		font-size: 0.72rem;
		font-weight: 700;
	}

	.when {
		flex-basis: 100%;
		margin: 0;
		color: var(--muted);
		font-size: 0.78rem;
	}

	.rating {
		display: flex;
		flex: none;
		align-items: baseline;
		gap: 4px;
		margin: 0;
		font-size: 1.1rem;
	}

	.star {
		color: #ffc53d;
	}

	.of {
		color: var(--muted);
		font-size: 0.8rem;
	}

	.body {
		margin: 0;
		line-height: 1.7;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 16px;
	}

	.owner,
	.owner form {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 16px;
		font-size: 0.85rem;
	}

	.likes {
		color: var(--muted);
	}

	.like {
		padding: 6px 14px;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: transparent;
		color: var(--muted);
		font: inherit;
		font-size: 0.85rem;
		text-decoration: none;
		cursor: pointer;
	}

	.like.liked {
		border-color: var(--accent);
		color: var(--accent);
	}

	.like:disabled {
		cursor: progress;
		opacity: 0.6;
	}

	.link {
		padding: 0;
		border: 0;
		background: none;
		color: var(--muted);
		font: inherit;
		font-size: 0.85rem;
		text-decoration: underline;
		cursor: pointer;
	}

	.danger {
		padding: 6px 14px;
		border: 1px solid #e5484d;
		border-radius: 8px;
		background: transparent;
		color: #ff8589;
		font: inherit;
		font-size: 0.85rem;
		cursor: pointer;
	}

	.danger:disabled {
		cursor: progress;
		opacity: 0.6;
	}

	.error {
		flex-basis: 100%;
		margin: 0;
		color: #ff8589;
		font-size: 0.85rem;
	}
</style>