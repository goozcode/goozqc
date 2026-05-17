import { useState, useRef } from 'react';
import { Spinner } from '../components/Spinner';

interface JobState {
  jobId: string;
  status: 'running' | 'done' | 'failed';
  log: string[];
}

function TriggerCard({
  title,
  description,
  endpoint,
  note,
  urls,
}: {
  title: string;
  description: string;
  endpoint: string;
  note?: string;
  urls: string[];
}) {
  const [job, setJob] = useState<JobState | null>(null);
  const [busy, setBusy] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const start = async () => {
    setBusy(true);
    setJob(null);

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: urls.filter(u => u.trim()) }),
    });
    const { jobId } = await res.json() as { jobId: string };

    setJob({ jobId, status: 'running', log: [] });

    pollRef.current = setInterval(async () => {
      const r = await fetch(`/api/trigger/${jobId}`);
      const data = await r.json() as JobState;
      setJob(data);
      if (data.status !== 'running') {
        if (pollRef.current) clearInterval(pollRef.current);
        setBusy(false);
      }
    }, 2000);
  };

  const isDone = job?.status === 'done';
  const isFailed = job?.status === 'failed';

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col gap-4">
      <div>
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        <p className="text-sm text-slate-500 mt-1">{description}</p>
        {note && <p className="text-xs text-amber-600 mt-1">{note}</p>}
      </div>

      <button
        onClick={start}
        disabled={busy}
        className="self-start flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium disabled:opacity-50 hover:bg-slate-700 transition-colors"
      >
        {busy && <Spinner size="sm" />}
        {busy ? 'Running…' : 'Run'}
      </button>

      {job && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {job.status === 'running' && <Spinner size="sm" />}
            {isDone && <span className="text-emerald-600 text-sm font-medium">✅ Completed</span>}
            {isFailed && <span className="text-red-600 text-sm font-medium">❌ Failed</span>}
          </div>
          {job.log.length > 0 && (
            <pre className="bg-slate-950 text-slate-200 text-xs rounded-lg p-3 overflow-auto max-h-64 font-mono whitespace-pre-wrap">
              {job.log.filter(Boolean).join('\n')}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}

export function TriggerControls() {
  const [urlInputs, setUrlInputs] = useState<string[]>(['']);

  const updateUrl = (i: number, val: string) => {
    setUrlInputs(prev => prev.map((u, idx) => idx === i ? val : u));
  };

  const addUrl = () => setUrlInputs(prev => [...prev, '']);

  const removeUrl = (i: number) => {
    setUrlInputs(prev => prev.length > 1 ? prev.filter((_, idx) => idx !== i) : ['']);
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-1">Trigger</h2>
        <p className="text-sm text-slate-500">Optionally specify a target URL to audit. Leave blank to use the URL from source-of-truth.json.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-medium text-slate-700 mb-3">Target URL(s)</h3>
        <div className="space-y-2">
          {urlInputs.map((url, i) => (
            <div key={i} className="flex gap-2 items-center">
              <input
                type="url"
                value={url}
                onChange={e => updateUrl(i, e.target.value)}
                placeholder="https://web.cvent.com/event/…"
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400 font-mono"
              />
              <button
                onClick={() => removeUrl(i)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none px-1"
                title="Remove"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <button
          onClick={addUrl}
          className="mt-3 text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1"
        >
          <span className="text-base leading-none">+</span> Add another URL
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TriggerCard
          title="Tier 1 — Playwright"
          description="Runs the deterministic spec against the live Cvent site. Takes ~15 seconds. Result is written to audit_reports/run-status/latest.json."
          endpoint="/api/trigger/tier1"
          urls={urlInputs}
        />
        <TriggerCard
          title="Tier 2 — Semantic Review"
          description="Claude browses the site, reads content, and flags semantic issues against the Source of Truth. Takes 5–10 minutes."
          endpoint="/api/trigger/tier2"
          note="Requires ANTHROPIC_API_KEY + OPENAI_API_KEY on the server."
          urls={urlInputs}
        />
      </div>
    </div>
  );
}
