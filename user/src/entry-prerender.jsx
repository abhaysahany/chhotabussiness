import { renderToString } from 'react-dom/server';
import { prerender } from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import { AppContent } from './App.jsx';

export * from './seo/seoConfig';

/** Render a public route to HTML. Used only by scripts/prerender.mjs. */
export async function renderRoute(path) {
  const app = (
    <StaticRouter location={path}>
      <AppContent />
    </StaticRouter>
  );
  // The first pass waits for lazy routes to load, so the second can render them inline.
  const { prelude } = await prerender(app);
  await new Response(prelude).text();
  return renderToString(app);
}
