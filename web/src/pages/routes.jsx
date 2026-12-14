/**
 * routes.jsx - the site's client routes, one { path, element } per page.
 *
 * The shell AppLayout renders exactly this list (plus the not-found catch-all),
 * so it is the site's route table. Keep the paths in sync with site.config.js
 * (the sitemap/SSR list) and pages/seo.js (the extra prerender routes).
 *
 * Site-owned: `update` never overwrites this file.
 */
import Home from './Home.jsx'
import Terms from './Terms.jsx'
import Privacy from './Privacy.jsx'

export const routes = [
  { path: '/', element: <Home /> },
  { path: '/terms', element: <Terms /> },
  { path: '/privacy', element: <Privacy /> },
]
