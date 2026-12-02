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

// Detail pages: cache tag prefix (see getCached*ById in src/lib/data.ts) and page path.
const DETAIL: Record<string, { tag: string; path: string }> = {
  jobs: { tag: 'job-', path: '/jobs/' },
  competitions: { tag: 'comp-', path: '/competitions/' },
  immigration: { tag: 'imm-', path: '/immigration/' },
};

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

  // Optional body: { "items": [{ "section": "jobs", "id": "..." }] } → refresh those ad pages too.
  const body = await request.json().catch(() => null);
  const items: unknown[] = Array.isArray(body?.items) ? body.items.slice(0, 50) : [];
  for (const item of items) {
    const { section, id } = (item ?? {}) as { section?: string; id?: string };
    const detail = section ? DETAIL[section] : undefined;
    if (!detail || typeof id !== 'string' || !/^[A-Za-z0-9_-]{6,40}$/.test(id)) continue;
    revalidateTag(detail.tag + id, { expire: 0 });
    revalidatePath(detail.path + id);
  }
  return Response.json({ ok: true });
}
