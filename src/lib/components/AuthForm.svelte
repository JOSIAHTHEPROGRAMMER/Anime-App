<script>
	import { enhance } from '$app/forms';

	/**
	 * @typedef {object} Field
	 * @property {string} name
	 * @property {string} label
	 * @property {string} type
	 * @property {string} autocomplete
	 */

	/**
	 * @type {{
	 *   title: string,
	 *   subtitle?: string,
	 *   fields: Field[],
	 *   values?: Record<string, string>,
	 *   error?: string,
	 *   submitLabel: string,
	 *   alternate: { text: string, label: string, href: string }
	 * }}
	 */
	let { title, subtitle = '', fields, values = {}, error = '', submitLabel, alternate } = $props();

	let submitting = $state(false);

	/**
	 * Field definitions are hardcoded in our own pages, so the value is always valid.
	 *
	 * @param {string} value
	 * @returns {import('svelte/elements').FullAutoFill}
	 */
	function toAutofill(value) {
		return /** @type {import('svelte/elements').FullAutoFill} */ (value);
	}
</script>

<div class="auth-page">
	<form
		class="auth-card"
		method="post"
		novalidate
		use:enhance={() => {
			submitting = true;

			return async ({ update }) => {
				await update({ reset: false });
				submitting = false;
			};
		}}
	>
		<h1>{title}</h1>
		{#if subtitle}
			<p class="subtitle">{subtitle}</p>
		{/if}

		{#if error}
			<p class="error" role="alert">{error}</p>
		{/if}

		{#each fields as field (field.name)}
			<label>
				<span>{field.label}</span>
				<input
					name={field.name}
					type={field.type}
					autocomplete={toAutofill(field.autocomplete)}
					value={field.type === 'password' ? '' : (values[field.name] ?? '')}
					required
				/>
			</label>
		{/each}

		<button type="submit" disabled={submitting}>
			{submitting ? 'Please wait…' : submitLabel}
		</button>

		<p class="alternate">
			{alternate.text} <a href={alternate.href}>{alternate.label}</a>
		</p>
	</form>
</div>

<style>
	/* Centers the card horizontally and vertically in the space below the header. */
	.auth-page {
		display: grid;
		min-height: 70vh;
		place-items: center;
		padding: 48px 16px;
	}

	.auth-card {
		display: grid;
		gap: 16px;
		width: min(420px, 100%);
		padding: 32px;
		border: 1px solid var(--border);
		border-radius: 18px;
		background: var(--surface);
	}

	h1 {
		margin: 0;
		font-size: 1.8rem;
		letter-spacing: -0.03em;
	}

	.subtitle {
		margin: -8px 0 0;
		color: var(--muted);
	}

	label {
		display: grid;
		gap: 6px;
		font-size: 0.88rem;
		font-weight: 600;
	}

	input {
		min-height: 44px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: transparent;
		color: inherit;
		font: inherit;
		font-weight: 400;
	}

	input:focus-visible {
		border-color: var(--accent);
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}

	button {
		min-height: 46px;
		border: 0;
		border-radius: 10px;
		background: var(--accent);
		color: white;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	button:disabled {
		cursor: progress;
		opacity: 0.6;
	}

	.error {
		margin: 0;
		padding: 10px 14px;
		border: 1px solid #e5484d;
		border-radius: 10px;
		color: #ff8589;
		font-size: 0.9rem;
	}

	.alternate {
		margin: 0;
		color: var(--muted);
		font-size: 0.9rem;
		text-align: center;
	}

	.alternate a {
		color: var(--accent);
		font-weight: 600;
		text-decoration: none;
	}
</style>
