export function EmptyState({ icon = '📭', title, body }: { icon?: string; title: string; body?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-400">
      <span className="text-5xl mb-4">{icon}</span>
      <p className="text-lg font-medium text-slate-600">{title}</p>
      {body && <p className="text-sm mt-1 text-center max-w-sm">{body}</p>}
    </div>
  );
}
