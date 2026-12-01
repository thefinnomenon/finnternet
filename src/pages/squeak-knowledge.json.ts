import type { APIRoute } from 'astro';
import { postPath, publishedPosts } from '../lib/posts';
import { assembleKnowledge } from '../lib/squeak/knowledge';

export const GET: APIRoute = async () => {
  const posts = (await publishedPosts()).filter(({ data }) => !data.demo);
  return Response.json(
    assembleKnowledge(
      posts.map((post) => ({
        key: post.data.translationKey,
        href: postPath(post),
        title: post.data.title,
        description: post.data.description,
        tags: post.data.tags,
        locations: post.data.locations,
      })),
    ),
  );
};
