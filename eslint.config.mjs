export default [
	{
		ignores: [ 'packages/sdk-js/docs/**', 'packages/sdk-js/example/browser/example*.js' ]
	},
	{
		rules: {
			'no-debugger': 'error',
			'no-dupe-args': 'error',
			'no-dupe-keys': 'error',
			'no-duplicate-case': 'error',
			'no-invalid-regexp': 'error',
			'no-unreachable': 'error',
			'valid-typeof': 'error'
		}
	}
];
