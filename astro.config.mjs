import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://contexthub.uk',
  trailingSlash: 'always',
  // The critical CSS is in the document, so the first paint needs no second request.
  build: { inlineStylesheets: 'always' },
});
