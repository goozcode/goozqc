import { Router } from 'express';
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SourceOfTruth } from '../../../schemas/index';

export const eventsRouter = Router();
const eventsDir = join(__dirname, '../../../events');

eventsRouter.get('/', (_req, res) => {
  if (!existsSync(eventsDir)) return res.json([]);
  const slugs = readdirSync(eventsDir).filter(f =>
    statSync(join(eventsDir, f)).isDirectory(),
  );
  res.json(slugs);
});

eventsRouter.get('/:slug/sot', (req, res) => {
  const p = join(eventsDir, req.params.slug, 'source-of-truth.json');
  if (!existsSync(p)) return res.status(404).json({ error: 'Event not found' });
  res.json(JSON.parse(readFileSync(p, 'utf8')));
});

eventsRouter.put('/:slug/sot', (req, res) => {
  const p = join(eventsDir, req.params.slug, 'source-of-truth.json');
  if (!existsSync(p)) return res.status(404).json({ error: 'Event not found' });
  const body = { ...req.body, updatedAt: new Date().toISOString() };
  const parsed = SourceOfTruth.safeParse(body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues.map(i => i.message).join('; ') });
  }
  writeFileSync(p, JSON.stringify(parsed.data, null, 2));
  res.json({ ok: true });
});
