import { Router } from 'express';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export const reviewsRouter = Router();
const reviewDir = join(__dirname, '../../../audit_reports/semantic-review');

reviewsRouter.get('/', (_req, res) => {
  if (!existsSync(reviewDir)) return res.json([]);
  const files = readdirSync(reviewDir)
    .filter(f => f.endsWith('.json') && f !== 'latest.json')
    .map(f => {
      const r = JSON.parse(readFileSync(join(reviewDir, f), 'utf8'));
      return {
        reviewId: r.reviewId,
        timestamp: r.timestamp,
        eventId: r.eventId,
        findingCount: r.findings?.length ?? 0,
        claudeModel: r.claudeModel,
      };
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  res.json(files);
});

reviewsRouter.get('/latest', (_req, res) => {
  const p = join(reviewDir, 'latest.json');
  if (!existsSync(p)) return res.status(404).json({ error: 'No reviews yet' });
  res.json(JSON.parse(readFileSync(p, 'utf8')));
});

reviewsRouter.get('/:id', (req, res) => {
  const p = join(reviewDir, `${req.params.id}.json`);
  if (!existsSync(p)) return res.status(404).json({ error: 'Not found' });
  res.json(JSON.parse(readFileSync(p, 'utf8')));
});
