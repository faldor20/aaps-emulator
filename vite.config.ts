import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	server: {
		fs: {
			allow: [new URL('./packages/aaps-calc-engine', import.meta.url).pathname]
		},
		"watch": {
			ignored
				: ['**/.direnv/**', '**/.devenv/**', '**/node_modules/**']

		}
	},
	test: {
		exclude: ['**/.direnv/**', '**/.devenv/**', '**/node_modules/**']
	}
});
