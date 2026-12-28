// @ts-check
import { defineConfig } from 'astro/config';

// Every Amplify deployment with a backend sets AMPLIFY_BACKEND_URL and
// AMPLIFY_BACKEND_PUBLISHABLE_KEY for the build; docker-compose.yml sets the local ones.
// Inlining them is safe: the publishable key only grants the `anon` role, and the
// events table lets `anon` insert and nothing else.
export default defineConfig({
  site: 'https://tonight-sky-stories.amplify.app', // absolute addresses for link previews
  vite: {
    define: {
      'import.meta.env.AMPLIFY_BACKEND_URL': JSON.stringify(process.env.AMPLIFY_BACKEND_URL ?? ''),
      'import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY': JSON.stringify(
        process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '',
      ),
    },
  },
});
