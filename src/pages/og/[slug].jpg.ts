import type { APIRoute, GetStaticPaths } from 'astro';
import { getPosts, type Post } from '../../data/posts';
import { ogCard } from '../../data/og-card';

export const getStaticPaths = (async () => {
  const posts = await getPosts();
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ post: Post }> = async ({ props }) => {
  const { title, image } = props.post.data;
  return new Response(new Uint8Array(await ogCard(title, image)), { headers: { 'Content-Type': 'image/jpeg' } });
};
