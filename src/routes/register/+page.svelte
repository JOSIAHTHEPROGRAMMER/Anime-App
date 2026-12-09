<script>
	import AuthForm from '#lib/components/AuthForm.svelte';

	/**
	 * @type {{
	 *   data: import('./$types').PageData,
	 *   form: { username?: string, email?: string, error?: string } | null
	 * }}
	 */
	let { data, form } = $props();

	const fields = [
		{ name: 'username', label: 'Username', type: 'text', autocomplete: 'username' },
		{ name: 'email', label: 'Email', type: 'email', autocomplete: 'email' },
		{ name: 'password', label: 'Password', type: 'password', autocomplete: 'new-password' },
		{
			name: 'confirmPassword',
			label: 'Confirm password',
			type: 'password',
			autocomplete: 'new-password'
		}
	];
</script>

<svelte:head>
	<title>Create account</title>
</svelte:head>

<AuthForm
	title="Create your account"
	subtitle="Track what you watch and share what you think."
	{fields}
	values={{ username: form?.username ?? '', email: form?.email ?? '' }}
	error={form?.error ?? ''}
	submitLabel="Create account"
	alternate={{ text: 'Already registered?', label: 'Sign in', href: '/login' }}
/>