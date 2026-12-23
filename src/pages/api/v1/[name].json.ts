import type { APIRoute } from 'astro';
import { api } from '../../../data/site';

export const getStaticPaths = () => Object.keys(api).map((name) => ({ params: { name } }));

export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(api[params.name!], null, 2), {
    headers: { 'Content-Type': 'application/json' },
  });
