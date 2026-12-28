import type { APIRoute } from 'astro';
import { site, url } from '../data/site';
import { getPosts } from '../data/posts';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async ({ site: origin }) => {
  if (!origin) return new Response('SITE is not set; no feed on local builds.\n', { status: 404 });
  const abs = (p: string) => new URL(url(p), origin).href;
  const posts = await getPosts();
  const items = posts
    .map((p) => {
      const link = abs(`/blog/${p.id}/`);
      return `    <item>
      <title>${esc(p.data.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${p.data.date.toUTCString()}</pubDate>
      <description>${esc(p.data.summary)}</description>
${p.data.tags.map((t) => `      <category>${esc(t)}</category>`).join('\n')}
    </item>`;
    })
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(site.title)}</title>
    <link>${abs('/')}</link>
    <description>${esc(site.description)}</description>
    <language>en</language>
    <atom:link href="${abs('/rss.xml')}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
