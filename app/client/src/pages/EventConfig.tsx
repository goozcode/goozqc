import { useEffect, useState } from 'react';
import type { SourceOfTruth } from '../types';
import { Spinner } from '../components/Spinner';

type Draft = SourceOfTruth;

function Field({
  label,
  value,
  onChange,
  type = 'text',
  mono = false,
  readOnly = false,
}: {
  label: string;
  value: string;
  onChange?: (v: string) => void;
  type?: string;
  mono?: boolean;
  readOnly?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-slate-500">{label}</label>
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={e => onChange?.(e.target.value)}
        className={`px-3 py-2 border rounded-lg text-sm focus:outline-none ${
          readOnly
            ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
            : 'border-slate-300 focus:ring-2 focus:ring-slate-400'
        } ${mono ? 'font-mono' : ''}`}
      />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <h3 className="text-sm font-semibold text-slate-700 mb-4 pb-2 border-b border-slate-100">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{children}</div>
    </div>
  );
}

export function EventConfig() {
  const [slug, setSlug] = useState('');
  const [slugs, setSlugs] = useState<string[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    fetch('/api/events')
      .then(r => r.json())
      .then((data: string[]) => {
        setSlugs(data);
        if (data.length > 0) setSlug(data[0]);
      });
  }, []);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setFeedback(null);
    fetch(`/api/events/${slug}/sot`)
      .then(r => r.json())
      .then(data => { setDraft(data as Draft); setLoading(false); });
  }, [slug]);

  const set = <K extends keyof Draft>(key: K, val: Draft[K]) =>
    setDraft(prev => prev ? { ...prev, [key]: val } : prev);

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setFeedback(null);
    const res = await fetch(`/api/events/${slug}/sot`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    });
    const data = await res.json() as { ok?: boolean; error?: string };
    setSaving(false);
    setFeedback(data.ok ? { ok: true, msg: 'Saved successfully.' } : { ok: false, msg: data.error ?? 'Save failed.' });
  };

  if (loading && !draft) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  if (!draft) return null;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Event Config</h2>
          <p className="text-sm text-slate-500 mt-0.5">Edit source-of-truth.json fields directly from the UI.</p>
        </div>
        <div className="flex items-center gap-3">
          {slugs.length > 1 && (
            <select
              value={slug}
              onChange={e => setSlug(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none"
            >
              {slugs.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          )}
          <button
            onClick={save}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium disabled:opacity-50 hover:bg-slate-700 transition-colors"
          >
            {saving && <Spinner size="sm" />}
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      {feedback && (
        <div className={`px-4 py-2 rounded-lg text-sm ${feedback.ok ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {feedback.msg}
        </div>
      )}

      <Section title="Identity (read-only)">
        <Field label="Schema Version" value={draft.schemaVersion} readOnly />
        <Field label="Event ID" value={draft.eventId} readOnly mono />
        <Field label="Slug" value={draft.slug} readOnly mono />
        <Field label="Created At" value={draft.createdAt} readOnly />
      </Section>

      <Section title="Basics">
        <div className="md:col-span-2">
          <Field label="Event Name" value={draft.eventName} onChange={v => set('eventName', v)} />
        </div>
        <Field label="Start Date (YYYY-MM-DD)" value={draft.dates.start} onChange={v => set('dates', { ...draft.dates, start: v })} />
        <Field label="End Date (YYYY-MM-DD)" value={draft.dates.end} onChange={v => set('dates', { ...draft.dates, end: v })} />
        <Field label="Time Zone" value={draft.dates.timeZone} onChange={v => set('dates', { ...draft.dates, timeZone: v })} />
      </Section>

      <Section title="Location">
        <div className="md:col-span-2">
          <Field label="Venue" value={draft.location.venue} onChange={v => set('location', { ...draft.location, venue: v })} />
        </div>
        <Field label="Address" value={draft.location.address} onChange={v => set('location', { ...draft.location, address: v })} />
        <Field label="City" value={draft.location.city} onChange={v => set('location', { ...draft.location, city: v })} />
        <Field label="State" value={draft.location.state} onChange={v => set('location', { ...draft.location, state: v })} />
        <Field label="Country" value={draft.location.country} onChange={v => set('location', { ...draft.location, country: v })} />
      </Section>

      <Section title="URLs">
        <div className="md:col-span-2">
          <Field label="Welcome URL" value={draft.urls.welcome} onChange={v => set('urls', { ...draft.urls, welcome: v })} mono />
        </div>
        <div className="md:col-span-2">
          <Field label="Register URL" value={draft.urls.register} onChange={v => set('urls', { ...draft.urls, register: v })} mono />
        </div>
        <div className="md:col-span-2">
          <Field label="Vanity URL (optional)" value={draft.urls.vanity ?? ''} onChange={v => set('urls', { ...draft.urls, vanity: v || undefined })} mono />
        </div>
      </Section>

      <Section title="Contact">
        <Field label="Mailbox Name" value={draft.contact.mailboxName} onChange={v => set('contact', { ...draft.contact, mailboxName: v })} />
        <Field label="Mailto Link" value={draft.contact.mailtoLink} onChange={v => set('contact', { ...draft.contact, mailtoLink: v })} mono />
        <Field label="Hours of Operation" value={draft.contact.hoursOfOperation} onChange={v => set('contact', { ...draft.contact, hoursOfOperation: v })} />
        <Field label="Time Zone" value={draft.contact.timeZone} onChange={v => set('contact', { ...draft.contact, timeZone: v })} />
      </Section>

      <Section title="Travel Policy">
        <Field label="Hotel — Days Before" value={String(draft.travelPolicy.hotel.extensionDaysBefore)} onChange={v => set('travelPolicy', { ...draft.travelPolicy, hotel: { ...draft.travelPolicy.hotel, extensionDaysBefore: Number(v) } })} type="number" />
        <Field label="Hotel — Days After" value={String(draft.travelPolicy.hotel.extensionDaysAfter)} onChange={v => set('travelPolicy', { ...draft.travelPolicy, hotel: { ...draft.travelPolicy.hotel, extensionDaysAfter: Number(v) } })} type="number" />
        <Field label="Air — Days Before" value={String(draft.travelPolicy.air.extensionDaysBefore)} onChange={v => set('travelPolicy', { ...draft.travelPolicy, air: { ...draft.travelPolicy.air, extensionDaysBefore: Number(v) } })} type="number" />
        <Field label="Air — Days After" value={String(draft.travelPolicy.air.extensionDaysAfter)} onChange={v => set('travelPolicy', { ...draft.travelPolicy, air: { ...draft.travelPolicy.air, extensionDaysAfter: Number(v) } })} type="number" />
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="ground"
            checked={draft.travelPolicy.ground.applicable}
            onChange={e => set('travelPolicy', { ...draft.travelPolicy, ground: { applicable: e.target.checked } })}
            className="w-4 h-4 rounded border-slate-300"
          />
          <label htmlFor="ground" className="text-sm text-slate-600">Ground transportation applicable</label>
        </div>
      </Section>

      <Section title="Compliance">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-500">Client Affiliation</label>
          <select
            value={draft.clientAffiliation}
            onChange={e => set('clientAffiliation', e.target.value as Draft['clientAffiliation'])}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            {['AES', 'ACTM', 'MIC', 'TAS', 'MERRILL', 'none'].map(a => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2 mt-5">
          <input
            type="checkbox"
            id="bac"
            checked={draft.bac.applicable}
            onChange={e => set('bac', { ...draft.bac, applicable: e.target.checked })}
            className="w-4 h-4 rounded border-slate-300"
          />
          <label htmlFor="bac" className="text-sm text-slate-600">BAC number applicable</label>
        </div>
        {draft.bac.applicable && (
          <div className="md:col-span-2">
            <Field label="BAC Expected Value (optional)" value={draft.bac.expectedValue ?? ''} onChange={v => set('bac', { ...draft.bac, expectedValue: v || undefined })} mono />
          </div>
        )}
      </Section>
    </div>
  );
}
