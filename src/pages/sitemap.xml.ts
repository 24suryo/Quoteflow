import type { APIRoute } from 'astro';

const SITE_URL = 'https://quoteflow-38x.pages.dev';

export const GET: APIRoute = async () => {
  // Kumpulkan semua file halaman dari src/pages secara dinamis saat build
  const pageModules = import.meta.glob('/src/pages/**/*.astro');
  const staticPaths = new Set<string>();

  for (const filePath of Object.keys(pageModules)) {
    // Abaikan rute dinamis [slug] / [category] mentah; akan ditangani di bawah jika ada data module
    if (filePath.includes('[')) continue;

    let route = filePath
      .replace('/src/pages', '')
      .replace(/\.astro$/, '');

    if (route === '/index') {
      route = '/';
    } else if (route.endsWith('/index')) {
      route = route.replace(/\/index$/, '/');
    } else {
      route = `${route}/`;
    }

    staticPaths.add(route);
  }

  // Ambil daftar slug dari data proyek jika tersedia
  const dataModules = import.meta.glob('/src/data/**/*.{ts,js,json}', { eager: true });
  for (const mod of Object.values(dataModules) as Record<string, any>[]) {
    for (const exportedValue of Object.values(mod)) {
      if (!Array.isArray(exportedValue)) continue;

      for (const item of exportedValue) {
        if (!item || typeof item !== 'object') continue;

        // Pola slug string tunggal (misal blog atau quote)
        if (typeof item.slug === 'string') {
          if (item.quote || item.text) {
            staticPaths.add(`/quote/${item.slug}/`);
          } else if (item.title && (item.content || item.body || item.excerpt)) {
            staticPaths.add(`/blog/${item.slug}/`);
          }
        }

        // Pola slug dwibahasa { en: '...', id: '...' }
        if (item.slug && typeof item.slug === 'object') {
          if (typeof item.slug.en === 'string') {
            if (item.quote || item.text) {
              staticPaths.add(`/quote/${item.slug.en}/`);
            } else if (item.title) {
              staticPaths.add(`/blog/${item.slug.en}/`);
            } else if (item.name) {
              staticPaths.add(`/quotes/${item.slug.en}/`);
            }
          }
          if (typeof item.slug.id === 'string') {
            if (item.quote || item.text) {
              staticPaths.add(`/id/quote/${item.slug.id}/`);
            } else if (item.title) {
              staticPaths.add(`/id/blog/${item.slug.id}/`);
            } else if (item.name) {
              staticPaths.add(`/id/quotes/${item.slug.id}/`);
            }
          }
        }
      }
    }
  }

  const sortedUrls = Array.from(staticPaths).sort();
  const lastmod = new Date().toISOString().split('T')[0];

  const xmlItems = sortedUrls
    .map(
      (path) => `  <url>
    <loc>${SITE_URL}${path}</loc>
    <lastmod>${lastmod}</lastmod>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlItems}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
