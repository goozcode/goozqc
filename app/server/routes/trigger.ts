import { Router } from 'express';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';

export const triggerRouter = Router();

const repoRoot = join(__dirname, '../../..');

interface Job {
  status: 'running' | 'done' | 'failed';
  exitCode: number | null;
  log: string[];
  startedAt: number;
}

const jobs = new Map<string, Job>();

// Clean up jobs older than 10 minutes
setInterval(() => {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [id, job] of jobs) {
    if (job.startedAt < cutoff && job.status !== 'running') jobs.delete(id);
  }
}, 60_000);

function startJob(cmd: string[], env: NodeJS.ProcessEnv): string {
  const jobId = randomUUID();
  const job: Job = { status: 'running', exitCode: null, log: [], startedAt: Date.now() };
  jobs.set(jobId, job);

  const child = spawn(cmd[0], cmd.slice(1), {
    cwd: repoRoot,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const push = (line: string) => {
    job.log.push(line);
    if (job.log.length > 500) job.log.shift(); // cap log size
  };

  child.stdout.on('data', (d: Buffer) => d.toString().split('\n').forEach(push));
  child.stderr.on('data', (d: Buffer) => d.toString().split('\n').forEach(push));

  child.on('close', code => {
    job.status = code === 0 ? 'done' : 'failed';
    job.exitCode = code;
  });

  return jobId;
}

triggerRouter.post('/tier1', (req, res) => {
  const { urls } = req.body as { urls?: string[] };
  const targetUrl = urls?.find(u => u.trim()) ?? '';
  const jobId = startJob(['npx', 'tsx', 'lib/orchestrate.ts'], {
    ...(targetUrl ? { TARGET_URL: targetUrl } : {}),
  });
  res.json({ jobId, status: 'started' });
});

triggerRouter.post('/tier2', (req, res) => {
  const { urls } = req.body as { urls?: string[] };
  const targetUrl = urls?.find(u => u.trim()) ?? '';
  const jobId = startJob(['npx', 'tsx', 'lib/runTier2Review.ts'], {
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY ?? '',
    OPENAI_API_KEY: process.env.OPENAI_API_KEY ?? '',
    ...(targetUrl ? { TARGET_URL: targetUrl } : {}),
  });
  res.json({ jobId, status: 'started' });
});

triggerRouter.get('/:jobId', (req, res) => {
  const job = jobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json({ status: job.status, exitCode: job.exitCode, log: job.log });
});
