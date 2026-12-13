<script>
	import { onMount, tick } from 'svelte';

	/**
	 * @typedef {{ value: string, label: string }} Option
	 */

	/** @type {{ name?: string, options: Option[], value?: string, label: string, onchange?: (value: string) => void }} */
	let { name = '', options, value = $bindable(''), label, onchange = () => {} } = $props();

	// Before hydration (and with JavaScript off) a plain <select> is rendered, so
	// forms keep working. After mount it is swapped for the styled version.
	let mounted = $state(false);
	let open = $state(false);

	/** @type {HTMLElement | undefined} */
	let root = $state();
	/** @type {HTMLButtonElement | undefined} */
	let button = $state();
	/** @type {HTMLElement | undefined} */
	let list = $state();

	let typed = '';
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let typedTimer;

	onMount(() => {
		mounted = true;
	});

	const selected = $derived(options.find((option) => option.value === value));

	function items() {
		return list ? /** @type {HTMLElement[]} */ ([...list.querySelectorAll('[role="option"]')]) : [];
	}

	/** @param {number} index */
	function focusOption(index) {
		const all = items();

		if (all.length === 0) return;

		all[Math.min(Math.max(index, 0), all.length - 1)].focus();
	}

	async function openList() {
		open = true;
		await tick();
		focusOption(Math.max(0, options.findIndex((option) => option.value === value)));
	}

	/** @param {boolean} [restoreFocus] */
	function close(restoreFocus = false) {
		open = false;

		if (restoreFocus) button?.focus();
	}

	/** @param {string} next */
	function choose(next) {
		if (next !== value) {
			value = next;
			onchange(next);
		}

		close(true);
	}

	/** @param {KeyboardEvent} event */
	function handleButtonKeydown(event) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			openList();
		}
	}

	/** @param {KeyboardEvent} event */
	function handleListKeydown(event) {
		const all = items();
		const current = all.indexOf(/** @type {HTMLElement} */ (document.activeElement));

		switch (event.key) {
			case 'ArrowDown':
				event.preventDefault();
				focusOption(current + 1);
				break;
			case 'ArrowUp':
				event.preventDefault();
				focusOption(current - 1);
				break;
			case 'Home':
				event.preventDefault();
				focusOption(0);
				break;
			case 'End':
				event.preventDefault();
				focusOption(all.length - 1);
				break;
			case 'Enter':
			case ' ':
				event.preventDefault();
				if (current >= 0) choose(options[current].value);
				break;
			case 'Escape':
				event.preventDefault();
				close(true);
				break;
			case 'Tab':
				close();
				break;
			default:
				// Typing a letter jumps to the next option that starts with it.
				if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
					clearTimeout(typedTimer);
					typed += event.key.toLowerCase();
					typedTimer = setTimeout(() => (typed = ''), 600);

					const start = typed.length === 1 ? current + 1 : current;
					const ordered = [...options.keys()].map((_, i) => (start + i) % options.length);
					const match = ordered.find((i) => options[i].label.toLowerCase().startsWith(typed));

					if (match !== undefined) focusOption(match);
				}
		}
	}

	/** @param {MouseEvent} event */
	function handleWindowClick(event) {
		if (open && root && !root.contains(/** @type {Node} */ (event.target))) {
			close();
		}
	}
</script>

<svelte:window onclick={handleWindowClick} />

{#if !mounted}
	<select class="native" {name} aria-label={label}>
		{#each options as option}
			<option value={option.value} selected={option.value === value}>{option.label}</option>
		{/each}
	</select>
{:else}
	<div class="dropdown" bind:this={root}>
		{#if name}
			<input type="hidden" {name} {value} />
		{/if}

		<button
			type="button"
			class="trigger"
			aria-label={`${label}: ${selected?.label ?? ''}`}
			aria-haspopup="listbox"
			aria-expanded={open}
			bind:this={button}
			onclick={() => (open ? close() : openList())}
			onkeydown={handleButtonKeydown}
		>
			<span class="current">{selected?.label ?? ''}</span>
			<span class="caret" aria-hidden="true">▾</span>
		</button>

		{#if open}
			<ul class="list" role="listbox" aria-label={label} bind:this={list} onkeydown={handleListKeydown}>
				{#each options as option (option.value)}
					<li
						role="option"
						tabindex="-1"
						aria-selected={option.value === value}
						class:selected={option.value === value}
						onclick={() => choose(option.value)}
						onkeydown={() => {}}
					>
						{option.label}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
{/if}

<style>
	.dropdown {
		position: relative;
		display: inline-block;
		min-width: var(--dropdown-min-width, 160px);
	}

	.trigger,
	.native {
		min-height: 44px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--surface);
		color: inherit;
		font: inherit;
		font-size: 0.9rem;
	}

	.native {
		min-width: var(--dropdown-min-width, 160px);
	}

	.trigger {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		text-align: left;
		cursor: pointer;
	}

	.trigger:hover,
	.trigger[aria-expanded='true'] {
		border-color: var(--accent);
		color: var(--accent);
	}

	.current {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.caret {
		flex: none;
		color: var(--muted);
		font-size: 0.8rem;
	}

	.list {
		position: absolute;
		top: calc(100% + 6px);
		left: 0;
		z-index: 40;
		min-width: 100%;
		max-height: 280px;
		margin: 0;
		padding: 6px;
		overflow-y: auto;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
		box-shadow: 0 12px 32px rgb(0 0 0 / 50%);
		list-style: none;
	}

	li {
		padding: 9px 12px;
		border-radius: 8px;
		font-size: 0.9rem;
		white-space: nowrap;
		cursor: pointer;
	}

	li:hover,
	li:focus-visible {
		background: var(--border);
		color: var(--accent);
		outline: none;
	}

	li.selected {
		color: var(--accent);
		font-weight: 600;
	}
</style>