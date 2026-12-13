<script>
	import { toasts, dismiss } from '#lib/stores/toast.svelte.js';
</script>

<div class="toasts" aria-live="polite">
	{#each toasts.items as item (item.id)}
		<div class="toast {item.kind}" role={item.kind === 'error' ? 'alert' : 'status'}>
			<span class="icon" aria-hidden="true">
				{item.kind === 'success' ? '✓' : item.kind === 'error' ? '!' : 'i'}
			</span>
			<p>{item.message}</p>
			{#if item.action}
				<button
					type="button"
					class="action"
					onclick={() => {
						item.action?.run();
						dismiss(item.id);
					}}
				>
					{item.action.label}
				</button>
			{/if}
			<button type="button" aria-label="Dismiss message" onclick={() => dismiss(item.id)}>
				✕
			</button>
		</div>
	{/each}
</div>

<style>
	.toasts {
		position: fixed;
		right: 20px;
		bottom: 20px;
		z-index: 90;
		display: grid;
		width: min(360px, calc(100% - 40px));
		gap: 10px;
		pointer-events: none;
	}

		.action {
		padding: 4px 10px;
		border: 1px solid var(--accent);
		border-radius: 8px;
		color: var(--accent);
		font-size: 0.82rem;
		font-weight: 700;
	}

	.toast {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 14px;
		border: 1px solid var(--border);
		border-left-width: 3px;
		border-radius: 12px;
		background: var(--surface-raised);
		box-shadow: 0 8px 24px rgb(0 0 0 / 45%);
		pointer-events: auto;
		animation: fade-in 160ms ease;
	}

	.toast.success {
		border-left-color: var(--accent);
	}

	.toast.error {
		border-left-color: #e5484d;
	}

	.toast.info {
		border-left-color: var(--muted);
	}

	.icon {
		display: grid;
		width: 22px;
		height: 22px;
		flex: none;
		place-items: center;
		border-radius: 50%;
		background: var(--border);
		font-size: 0.75rem;
		font-weight: 700;
	}

	.success .icon {
		color: var(--accent);
	}

	.error .icon {
		color: #ff8589;
	}

	p {
		flex: 1;
		margin: 0;
		font-size: 0.9rem;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}

	button {
		flex: none;
		padding: 4px;
		border: 0;
		background: transparent;
		color: var(--muted);
		font: inherit;
		font-size: 0.8rem;
		cursor: pointer;
	}

	@keyframes fade-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.toast {
			animation: none;
		}
	}
</style>