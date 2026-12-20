// Cloudflare Pages Function: robots.txt dengan URL sitemap absolut sesuai domain (staging/production).
import { robotsTxt } from '../src/seo.ts'

export function onRequestGet(ctx: { request: Request }): Response {
  return new Response(robotsTxt(new URL(ctx.request.url).origin), { headers: { 'content-type': 'text/plain; charset=utf-8' } })
}
