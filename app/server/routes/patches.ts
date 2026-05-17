import { Router } from 'express';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export const patchesRouter = Router();
const patchDir = join(__dirname, '../../../audit_reports/patch-history');

patchesRouter.get('/', (_req, res) => {
  if (!existsSync(patchDir)) return res.json([]);
  const patches = readdirSync(patchDir)
    .filter(f => f.endsWith('.json'))
    .map(f => JSON.parse(readFileSync(join(patchDir, f), 'utf8')))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  res.json(patches);
});
