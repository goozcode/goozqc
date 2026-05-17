import { Router } from 'express';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export const runsRouter = Router();
const runDir = join(__dirname, '../../../audit_reports/run-status');

function readRun(file: string) {
  return JSON.parse(readFileSync(join(runDir, file), 'utf8'));
}

runsRouter.get('/', (_req, res) => {
  if (!existsSync(runDir)) return res.json([]);
  const files = readdirSync(runDir)
    .filter(f => f.endsWith('.json') && f !== 'latest.json')
    .map(f => {
      const r = readRun(f);
      return {
        runId: r.runId,
        timestamp: r.timestamp,
        resultClass: r.resultClass,
        specVersion: r.specVersion,
        durationMs: r.durationMs,
        assertionFailureCount: r.assertionFailures?.length ?? 0,
      };
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  res.json(files);
});

runsRouter.get('/latest', (_req, res) => {
  const p = join(runDir, 'latest.json');
  if (!existsSync(p)) return res.status(404).json({ error: 'No runs yet' });
  res.json(readRun('latest.json'));
});

runsRouter.get('/:id', (req, res) => {
  const p = join(runDir, `${req.params.id}.json`);
  if (!existsSync(p)) return res.status(404).json({ error: 'Not found' });
  res.json(readRun(`${req.params.id}.json`));
});
