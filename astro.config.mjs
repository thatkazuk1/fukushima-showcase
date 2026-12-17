import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// The site is fully static. The home page must not redirect (Google verification rule).
export default defineConfig({
  site: 'https://fukushima.kazuki.uk',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [mdx()],
});
