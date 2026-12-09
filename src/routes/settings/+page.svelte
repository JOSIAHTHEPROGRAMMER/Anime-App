<script>
	import { enhance } from '$app/forms';

	/**
	 * @type {{
	 *   data: import('./$types').PageData & { user: any },
	 *   form: { section?: string, error?: string, success?: boolean, username?: string, bio?: string } | null
	 * }}
	 */
	let { data, form } = $props();

	const MAX_BIO_LENGTH = 300;

	let busy = $state('');
	let bioValue = $state('');
	/** @type {string} */
	let preview = $state('');

	const user = $derived(data.user);
	const avatar = $derived(preview || user.avatarUrl || '');
	const initial = $derived(user.username.trim().slice(0, 1).toUpperCase() || '?');

	// Keep the counter in step with what the account currently has, or with what
	// the user typed before a failed save.
	$effect(() => {
		bioValue = form?.section === 'profile' && form.bio !== undefined ? form.bio : (user.bio ?? '');
	});

	/** @param {string} section */
	function errorFor(section) {
		return form?.section === section && form.error ? form.error : '';
	}

	/** @param {string} section */
	function savedFor(section) {
		return form?.section === section && form.success === true;
	}

	/**
	 * One in-flight request at a time per form. The section name drives the
	 * disabled state of that form's button.
	 *
	 * @param {string} section
	 */
	function track(section) {
		return (/** @type {{ cancel: () => void }} */ { cancel }) => {
			if (busy) {
				cancel();
				return;
			}

			busy = section;

			return async (
				/** @type {{ update: (options?: { reset?: boolean }) => Promise<void> }} */ { update }
			) => {
				try {
					await update({ reset: false });
					preview = '';
				} finally {
					busy = '';
				}
			};
		};
	}

	/** @param {Event & { currentTarget: HTMLInputElement }} event */
	function showPreview(event) {
		const file = event.currentTarget.files?.[0];

		if (preview) URL.revokeObjectURL(preview);

		preview = file ? URL.createObjectURL(file) : '';
	}
</script>

<svelte:head>
	<title>Settings</title>
</svelte:head>

<div class="page-container">
	<header>
		<p class="eyebrow">Account</p>
		<h1>Settings</h1>
		<p class="intro">
			<a href={`/profile/${encodeURIComponent(user.username)}`}>View your public profile →</a>
		</p>
	</header>

	<section class="card">
		<h2>Profile picture</h2>

		<form
			class="avatar-form"
			method="post"
			action="?/avatar"
			enctype="multipart/form-data"
			use:enhance={track('avatar')}
		>
			<div class="avatar-preview">
				{#if avatar}
					<img src={avatar} alt={user.username} />
				{:else}
					<span aria-hidden="true">{initial}</span>
				{/if}
			</div>

			<div class="avatar-fields">
				<label class="file-label" for="avatar-input">Choose an image</label>
				<input
					id="avatar-input"
					type="file"
					name="avatar"
					accept="image/jpeg,image/png,image/webp"
					required
					onchange={showPreview}
				/>
				<p class="hint">JPG, PNG or WebP, up to 5 MB. It is cropped to a square.</p>

				<button type="submit" class="primary" disabled={busy === 'avatar'}>
					{busy === 'avatar' ? 'Uploading…' : 'Upload'}
				</button>
			</div>
		</form>

		{#if errorFor('avatar')}
			<p class="error" role="alert">{errorFor('avatar')}</p>
		{:else if savedFor('avatar')}
			<p class="saved" role="status">Profile picture updated.</p>
		{/if}
	</section>

	<section class="card">
		<h2>Profile</h2>

		<form method="post" action="?/profile" use:enhance={track('profile')}>
			<label class="field">
				<span>Username</span>
				<input
					type="text"
					name="username"
					value={form?.section === 'profile' && form.username !== undefined
						? form.username
						: user.username}
					maxlength="30"
					autocomplete="username"
					required
				/>
			</label>

			<label class="field">
				<span>Bio</span>
				<textarea name="bio" rows="4" maxlength={MAX_BIO_LENGTH} bind:value={bioValue}></textarea>
				<span class="counter">{bioValue.length} / {MAX_BIO_LENGTH}</span>
			</label>

			<button type="submit" class="primary" disabled={busy === 'profile'}>
				{busy === 'profile' ? 'Saving…' : 'Save profile'}
			</button>
		</form>

		{#if errorFor('profile')}
			<p class="error" role="alert">{errorFor('profile')}</p>
		{:else if savedFor('profile')}
			<p class="saved" role="status">Profile saved.</p>
		{/if}
	</section>

	<section class="card">
		<h2>Privacy</h2>

		<form method="post" action="?/privacy" use:enhance={track('privacy')}>
			<label class="check">
				<input type="checkbox" name="watchlistPublic" checked={user.watchlistPublic === true} />
				<span>
					<strong>Show my watchlist on my public profile</strong>
					<span class="hint">
						When this is off, other people can see your profile and reviews, but not what is on your
						list.
					</span>
				</span>
			</label>

			<button type="submit" class="primary" disabled={busy === 'privacy'}>
				{busy === 'privacy' ? 'Saving…' : 'Save privacy'}
			</button>
		</form>

		{#if errorFor('privacy')}
			<p class="error" role="alert">{errorFor('privacy')}</p>
		{:else if savedFor('privacy')}
			<p class="saved" role="status">Privacy setting saved.</p>
		{/if}
	</section>
</div>

<style>
	.page-container {
		width: min(720px, calc(100% - 48px));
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
		font-size: 0.9rem;
	}

	.intro a {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
	}

	.card {
		margin-top: 28px;
		padding: 24px;
		border: 1px solid var(--border);
		border-radius: 16px;
		background: var(--surface);
	}

	h2 {
		margin: 0 0 18px;
		font-size: 1.15rem;
	}

	form {
		display: grid;
		gap: 16px;
	}

	.avatar-form {
		grid-template-columns: 96px minmax(0, 1fr);
		align-items: center;
		gap: 20px;
	}

	.avatar-preview {
		display: grid;
		width: 96px;
		height: 96px;
		place-items: center;
		overflow: hidden;
		border-radius: 50%;
		background: var(--accent);
		color: white;
		font-size: 2.2rem;
		font-weight: 700;
	}

	.avatar-preview img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.avatar-fields {
		display: grid;
		justify-items: start;
		gap: 10px;
	}

	.avatar-fields input[type='file'] {
		max-width: 100%;
		color: var(--muted);
		font: inherit;
		font-size: 0.85rem;
	}

	.file-label {
		font-size: 0.85rem;
		font-weight: 600;
	}

	.field {
		display: grid;
		gap: 6px;
		font-size: 0.88rem;
		font-weight: 600;
	}

	.field input,
	.field textarea {
		padding: 11px 14px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: transparent;
		color: inherit;
		font: inherit;
		font-weight: 400;
	}

	.field textarea {
		resize: vertical;
	}

	.field input:focus-visible,
	.field textarea:focus-visible {
		border-color: var(--accent);
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}

	.counter {
		justify-self: end;
		color: var(--muted);
		font-size: 0.78rem;
		font-weight: 400;
	}

	.check {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		cursor: pointer;
	}

	.check input {
		width: 18px;
		height: 18px;
		margin-top: 3px;
		accent-color: var(--accent);
	}

	.check span {
		display: grid;
		gap: 4px;
	}

	.hint {
		margin: 0;
		color: var(--muted);
		font-size: 0.82rem;
		font-weight: 400;
		line-height: 1.5;
	}

	.primary {
		justify-self: start;
		min-height: 42px;
		padding: 0 22px;
		border: 0;
		border-radius: 10px;
		background: var(--accent);
		color: white;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.primary:disabled {
		cursor: progress;
		opacity: 0.6;
	}

	.error {
		margin: 14px 0 0;
		padding: 10px 14px;
		border: 1px solid #e5484d;
		border-radius: 10px;
		color: #ff8589;
		font-size: 0.88rem;
	}

	.saved {
		margin: 14px 0 0;
		color: #4ade80;
		font-size: 0.88rem;
	}

	@media (max-width: 600px) {
		.page-container {
			width: min(100% - 32px, 720px);
			padding-top: 24px;
		}

		.avatar-form {
			grid-template-columns: 1fr;
			justify-items: start;
		}
	}
</style>
