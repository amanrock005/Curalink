import { useCallback, useMemo, useRef, useState } from 'react';

const emptyProfile = {
  patientName: '',
  disease: '',
  additionalQuery: '',
  location: '',
};

function SourceBadge({ children, tone }) {
  const tones = {
    pubmed: 'bg-emerald-500/15 text-emerald-200 border-emerald-500/30',
    openalex: 'bg-sky-500/15 text-sky-200 border-sky-500/30',
    trial: 'bg-violet-500/15 text-violet-200 border-violet-500/30',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${tones[tone] || 'bg-white/10 text-slate-200'}`}
    >
      {children}
    </span>
  );
}

function PublicationCard({ p }) {
  const tone = p.source === 'PubMed' ? 'pubmed' : 'openalex';
  return (
    <article className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200">
      <div className="flex flex-wrap items-center gap-2">
        <SourceBadge tone={tone}>{p.source}</SourceBadge>
        {p.year ? (
          <span className="text-xs text-slate-400">{p.year}</span>
        ) : null}
      </div>
      <h4 className="mt-2 font-semibold leading-snug text-white">{p.title}</h4>
      <p className="mt-1 text-xs text-slate-400">
        {(p.authors || []).slice(0, 5).join(', ')}
        {(p.authors || []).length > 5 ? '…' : ''}
      </p>
      {p.supportingSnippet ? (
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          <span className="font-medium text-slate-400">Snippet: </span>
          {p.supportingSnippet}
        </p>
      ) : null}
      {p.url ? (
        <a
          href={p.url}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex text-xs font-medium text-teal-300 hover:text-teal-200"
        >
          Open source →
        </a>
      ) : null}
    </article>
  );
}

function TrialCard({ t }) {
  return (
    <article className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200">
      <div className="flex flex-wrap items-center gap-2">
        <SourceBadge tone="trial">Clinical trial</SourceBadge>
        {t.status ? (
          <span className="text-xs text-slate-400">{t.status}</span>
        ) : null}
        {t.nctId ? (
          <span className="font-mono text-[11px] text-slate-500">{t.nctId}</span>
        ) : null}
      </div>
      <h4 className="mt-2 font-semibold leading-snug text-white">{t.title}</h4>
      {t.locations?.length ? (
        <p className="mt-2 text-xs text-slate-400">
          <span className="font-medium text-slate-500">Locations: </span>
          {t.locations.slice(0, 4).join(' · ')}
        </p>
      ) : null}
      {(t.contact?.name || t.contact?.email || t.contact?.phone) ? (
        <p className="mt-2 text-xs text-slate-400">
          <span className="font-medium text-slate-500">Contact: </span>
          {[t.contact.name, t.contact.email, t.contact.phone]
            .filter(Boolean)
            .join(' · ')}
        </p>
      ) : null}
      {t.supportingSnippet ? (
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          <span className="font-medium text-slate-400">Eligibility excerpt: </span>
          {t.supportingSnippet}
        </p>
      ) : null}
      {t.url ? (
        <a
          href={t.url}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex text-xs font-medium text-teal-300 hover:text-teal-200"
        >
          View on ClinicalTrials.gov →
        </a>
      ) : null}
    </article>
  );
}

function AssistantMessage({ block }) {
  const [tab, setTab] = useState('answer');
  const pubs = block.publications || [];
  const trials = block.clinicalTrials || [];

  const tabs = useMemo(
    () => [
      { id: 'answer', label: 'Synthesis' },
      { id: 'publications', label: `Publications (${pubs.length})` },
      { id: 'trials', label: `Trials (${trials.length})` },
    ],
    [pubs.length, trials.length]
  );

  return (
    <div className="max-w-3xl rounded-2xl border border-teal-500/20 bg-gradient-to-br from-slate-900/90 to-slate-950/95 p-5 shadow-xl shadow-teal-950/20">
      {block.expandedQuery ? (
        <p className="mb-3 text-[11px] text-teal-200/80">
          <span className="font-semibold text-teal-100/90">Retrieval focus: </span>
          {block.expandedQuery.displayExpanded}
        </p>
      ) : null}
      {block.llmError ? (
        <div className="mb-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
          LLM offline or error — showing retrieved sources below. ({block.llmError})
        </div>
      ) : null}
      {block.retrievalStats ? (
        <p className="mb-3 text-[10px] text-slate-500">
          Pool: OpenAlex {block.retrievalStats.openAlexCandidates} · PubMed{' '}
          {block.retrievalStats.pubmedCandidates} · merged{' '}
          {block.retrievalStats.mergedBeforeDedupe} · trials{' '}
          {block.retrievalStats.trialsCandidates}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-1 border-b border-white/10 pb-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              tab === t.id
                ? 'bg-teal-500/25 text-teal-50'
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'answer' ? (
        <div className="prose prose-invert mt-4 max-w-none">
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-100">
            {block.content}
          </div>
        </div>
      ) : null}
      {tab === 'publications' ? (
        <div className="mt-4 grid gap-3">
          {pubs.length ? (
            pubs.map((p, i) => <PublicationCard key={`${p.url}-${i}`} p={p} />)
          ) : (
            <p className="text-sm text-slate-500">No publications in this reply.</p>
          )}
        </div>
      ) : null}
      {tab === 'trials' ? (
        <div className="mt-4 grid gap-3">
          {trials.length ? (
            trials.map((t, i) => <TrialCard key={`${t.nctId}-${i}`} t={t} />)
          ) : (
            <p className="text-sm text-slate-500">No trials in this reply.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default function App() {
  const [profile, setProfile] = useState(emptyProfile);
  const [conversationId, setConversationId] = useState(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState([]);
  const bottomRef = useRef(null);

  const scrollToBottom = () =>
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;
    setLoading(true);
    setError('');
    setInput('');
    setMessages((m) => [...m, { role: 'user', content: text }]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId,
          message: text,
          patientName: profile.patientName || undefined,
          disease: profile.disease || undefined,
          additionalQuery: profile.additionalQuery || undefined,
          location: profile.location || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || res.statusText);
      setConversationId(data.conversationId);
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: data.assistant.content,
          publications: data.assistant.publications,
          clinicalTrials: data.assistant.clinicalTrials,
          expandedQuery: data.assistant.expandedQuery,
          retrievalStats: data.assistant.retrievalStats,
          llmError: data.assistant.llmError,
        },
      ]);
      setTimeout(scrollToBottom, 80);
    } catch (e) {
      setError(e.message);
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: `Request failed: ${e.message}. Is the API running on port 3000?`,
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(scrollToBottom, 80);
    }
  }, [conversationId, input, loading, profile]);

  const newSession = () => {
    setConversationId(null);
    setMessages([]);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col lg:flex-row">
        <aside className="border-b border-white/10 bg-slate-900/50 p-6 lg:w-[340px] lg:border-b-0 lg:border-r">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                Curalink
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Research companion — publications (OpenAlex + PubMed) and trials
                (ClinicalTrials.gov), synthesized with an open-source Hugging Face model (cloud inference).
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Patient name <span className="font-normal normal-case text-slate-600">(optional)</span>
            </label>
            <input
              className="w-full rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2 text-sm outline-none ring-teal-500/40 focus:ring-2"
              value={profile.patientName}
              onChange={(e) =>
                setProfile((p) => ({ ...p, patientName: e.target.value }))
              }
              placeholder="e.g. John Smith"
            />
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Disease / condition
            </label>
            <input
              className="w-full rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2 text-sm outline-none ring-teal-500/40 focus:ring-2"
              value={profile.disease}
              onChange={(e) =>
                setProfile((p) => ({ ...p, disease: e.target.value }))
              }
              placeholder="e.g. Parkinson’s disease"
            />
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Topic / intent
            </label>
            <input
              className="w-full rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2 text-sm outline-none ring-teal-500/40 focus:ring-2"
              value={profile.additionalQuery}
              onChange={(e) =>
                setProfile((p) => ({ ...p, additionalQuery: e.target.value }))
              }
              placeholder="e.g. deep brain stimulation"
            />
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Location <span className="font-normal normal-case text-slate-600">(optional)</span>
            </label>
            <input
              className="w-full rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2 text-sm outline-none ring-teal-500/40 focus:ring-2"
              value={profile.location}
              onChange={(e) =>
                setProfile((p) => ({ ...p, location: e.target.value }))
              }
              placeholder="e.g. Toronto, Canada"
            />
          </div>

          <button
            type="button"
            onClick={newSession}
            className="mt-6 w-full rounded-lg border border-white/15 bg-white/5 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
          >
            New conversation
          </button>
          <p className="mt-4 text-[10px] leading-relaxed text-slate-600">
            Not medical advice. Verify all citations at the original sources.
          </p>
        </aside>

        <main className="flex flex-1 flex-col">
          <header className="border-b border-white/10 px-6 py-4">
            <h2 className="text-sm font-semibold text-white">Session</h2>
            <p className="text-xs text-slate-500">
              {conversationId
                ? `Conversation ${String(conversationId).slice(-6)} — follow-ups keep your condition context.`
                : 'Start by setting your condition, then ask a question.'}
            </p>
          </header>

          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
            {messages.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-slate-900/30 p-8 text-center">
                <p className="text-sm text-slate-400">
                  Try: “Latest treatment options for lung cancer” or set condition
                  to <span className="text-slate-200">diabetes</span> and ask about
                  recruiting trials.
                </p>
              </div>
            ) : null}
            {messages.map((msg, idx) =>
              msg.role === 'user' ? (
                <div key={idx} className="flex justify-end">
                  <div className="max-w-xl rounded-2xl bg-teal-600/90 px-4 py-3 text-sm text-white shadow-lg">
                    {msg.content}
                  </div>
                </div>
              ) : (
                <div key={idx} className="flex justify-start">
                  <AssistantMessage block={msg} />
                </div>
              )
            )}
            {loading ? (
              <p className="text-xs text-slate-500">Retrieving literature…</p>
            ) : null}
            {error ? (
              <p className="text-xs text-red-400">{error}</p>
            ) : null}
            <div ref={bottomRef} />
          </div>

          <footer className="border-t border-white/10 p-4">
            <div className="mx-auto flex max-w-3xl gap-2">
              <textarea
                rows={2}
                className="min-h-[48px] flex-1 resize-none rounded-xl border border-white/10 bg-slate-900/80 px-4 py-3 text-sm outline-none ring-teal-500/30 focus:ring-2"
                placeholder="Ask a question…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
              />
              <button
                type="button"
                onClick={send}
                disabled={loading}
                className="self-end rounded-xl bg-teal-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-teal-400 disabled:opacity-50"
              >
                Send
              </button>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
