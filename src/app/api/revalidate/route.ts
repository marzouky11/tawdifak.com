import { revalidatePath, revalidateTag } from 'next/cache';
import { timingSafeEqual } from 'node:crypto';

// Called by the tawdifak-ads GitHub Action right after it publishes new ads,
// so they show up on the site without waiting for the hourly cache refresh.
// Protected by the REVALIDATE_SECRET environment variable (set it in Vercel).

const TAGS = [
  'stats',
  'jobs-home', 'jobs-list',
  'workers-home', 'workers-list',
  'competitions-home', 'competitions-list',
  'immigration-home', 'immigration-list',
];

const PAGES = ['/', '/jobs', '/competitions', '/immigration', '/workers'];

function isAuthorized(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const expected = process.env.REVALIDATE_SECRET;
  const given = request.headers.get('x-revalidate-secret') ?? '';

  if (!expected || expected.length < 16 || !isAuthorized(given, expected)) {
    return Response.json({ ok: false }, { status: 401 });
  }

  // Expire immediately (not stale-while-revalidate) so the very next visit shows the new ad.
  for (const tag of TAGS) {
    revalidateTag(tag, { expire: 0 });
  }
  for (const page of PAGES) {
    revalidatePath(page);
  }
  return Response.json({ ok: true });
}
