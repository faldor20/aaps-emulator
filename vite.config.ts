import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const generatedWorkspaceGlobs = [
    '**/.direnv/**',
    '**/.devenv/**',
    '**/node_modules/**',
    '**/.bg-shell/**',
    '**/.worktrees/**',
    '**/.gsd/**',
];

export default defineConfig({
    plugins: [tailwindcss(), sveltekit()],
    server: {
        fs: {
            allow: [new URL('./packages/aaps-calc-engine', import.meta.url).pathname]
        },
        watch: {
            // Generated shells and agent worktrees are not source-of-truth code for this
            // app. Ignoring them keeps Vite from doing redundant work on large copies of
            // the repo.
            ignored: generatedWorkspaceGlobs,
        }
    },
    test: {
        // Vitest should only execute the project source tree, not generated GSD or git
        // worktree mirrors that happen to contain their own stale test snapshots.
        exclude: generatedWorkspaceGlobs,
    }
});
