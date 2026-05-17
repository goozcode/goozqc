import { Router } from 'express';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export const correctionsRouter = Router();
const stage2Dir = join(__dirname, '../../../correction-history/stage2-normalized');

correctionsRouter.get('/search', (req, res) => {
  if (!existsSync(stage2Dir)) return res.json([]);

  const q = String(req.query.q ?? '').toLowerCase().trim();
  const category = req.query.category ? String(req.query.category) : null;
  const severity = req.query.severity ? String(req.query.severity) : null;
  const limit = Math.min(Number(req.query.limit ?? 50), 200);

  const files = readdirSync(stage2Dir).filter(f => f.endsWith('.json'));
  const results: object[] = [];

  for (const file of files) {
    if (results.length >= limit) break;
    try {
      const r = JSON.parse(readFileSync(join(stage2Dir, file), 'utf8'));
      // Strip embedding from response payload
      const { embedding: _emb, ...record } = r;

      if (category && record.category !== category) continue;
      if (severity && record.severity !== severity) continue;

      if (q) {
        const haystack = [
          record.page, record.section, record.originalText,
          record.correctedText, record.rationale, (record.tags ?? []).join(' '),
        ].join(' ').toLowerCase();
        if (!haystack.includes(q)) continue;
      }

      results.push(record);
    } catch {
      // skip malformed files
    }
  }

  res.json(results);
});
