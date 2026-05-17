import { test, expect, request } from '@playwright/test';
import { RunStatus, SourceOfTruth } from '../schemas';

const API = process.env.API_URL ?? 'http://localhost:3001';

test.describe('API ↔ schema smoke', () => {
  test.beforeAll(async () => {
    const ctx = await request.newContext();
    try {
      await ctx.get(`${API}/api/events`, { timeout: 2_000 });
    } catch {
      test.skip(
        true,
        `API not reachable at ${API}. Run "npm run dev:server" in another terminal, or set API_URL.`,
      );
    } finally {
      await ctx.dispose();
    }
  });

  test('GET /api/events returns the seeded event', async ({ request }) => {
    const res = await request.get(`${API}/api/events`);
    expect(res.ok()).toBe(true);
    const slugs = (await res.json()) as string[];
    expect(Array.isArray(slugs)).toBe(true);
    expect(slugs).toContain('aes-june-2026');
  });

  test('GET /api/events/:slug/sot matches the SourceOfTruth contract', async ({ request }) => {
    const res = await request.get(`${API}/api/events/aes-june-2026/sot`);
    expect(res.ok()).toBe(true);
    const parsed = SourceOfTruth.safeParse(await res.json());
    expect(parsed.success, parsed.success ? '' : JSON.stringify(parsed.error.issues, null, 2)).toBe(true);
  });

  test('GET /api/runs returns a sorted summary array', async ({ request }) => {
    const res = await request.get(`${API}/api/runs`);
    expect(res.ok()).toBe(true);
    const runs = (await res.json()) as Array<{ runId: string; timestamp: string }>;
    expect(Array.isArray(runs)).toBe(true);
    for (let i = 1; i < runs.length; i++) {
      expect(new Date(runs[i - 1].timestamp).getTime()).toBeGreaterThanOrEqual(
        new Date(runs[i].timestamp).getTime(),
      );
    }
  });

  test('GET /api/runs/latest matches the RunStatus contract', async ({ request }) => {
    const res = await request.get(`${API}/api/runs/latest`);
    if (res.status() === 404) test.skip(true, 'No runs on disk yet — skipping latest assertion.');
    expect(res.ok()).toBe(true);
    const parsed = RunStatus.safeParse(await res.json());
    expect(parsed.success, parsed.success ? '' : JSON.stringify(parsed.error.issues, null, 2)).toBe(true);
  });

  test('GET /api/patches returns an array', async ({ request }) => {
    const res = await request.get(`${API}/api/patches`);
    expect(res.ok()).toBe(true);
    expect(Array.isArray(await res.json())).toBe(true);
  });
});
