<script>
	import AuthForm from '#lib/components/AuthForm.svelte';

	/** @type {{ data: import('./$types').PageData, form: { email?: string, error?: string } | null }} */
	let { data, form } = $props();

	const fields = [
		{ name: 'email', label: 'Email', type: 'email', autocomplete: 'email' },
		{ name: 'password', label: 'Password', type: 'password', autocomplete: 'current-password' }
	];
</script>

<svelte:head>
	<title>Sign in</title>
</svelte:head>

<AuthForm
	title="Welcome back"
	subtitle="Sign in to track anime and write reviews."
	{fields}
	values={{ email: form?.email ?? '' }}
	error={form?.error ?? ''}
	submitLabel="Sign in"
	alternate={{ text: 'New here?', label: 'Create an account', href: '/register' }}
/>