/** Serves every feed: /feed.atom, /updates/feed.json, /topics/<topic>/feed.rss and so on. */
import type { APIRoute } from 'astro';
import { type Feed, feeds, formats } from '../lib/feeds';
import { absolute } from '../lib/site-data';
import { sitePath } from '../site.config.mjs';

type Format = keyof typeof formats;

export const getStaticPaths = () =>
  feeds().flatMap((feed) =>
    (Object.keys(formats) as Format[]).map((format) => ({
      params: { path: [feed.path, `feed.${format}`].filter(Boolean).join('/') },
      props: { feed, format },
    }))
  );

export const GET: APIRoute<{ feed: Feed; format: Format }> = ({ props: { feed, format }, params }) =>
  new Response(formats[format].render(feed, absolute(sitePath(`/${params.path}`))), {
    headers: { 'Content-Type': `${formats[format].type}; charset=utf-8` },
  });
