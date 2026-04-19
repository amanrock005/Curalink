import { InferenceClient } from '@huggingface/inference';

/** Smaller instruct model; override with HUGGINGFACE_MODEL in .env */
const DEFAULT_MODEL = 'Qwen/Qwen2.5-1.5B-Instruct';

export function huggingFaceModel() {
  return process.env.HUGGINGFACE_MODEL || DEFAULT_MODEL;
}

function inferenceToken() {
  return process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY || '';
}

/**
 * Chat via Hugging Face Inference (serverless / router). No local GPU.
 * @param {{ role: 'user' | 'assistant' | 'system', content: string }[]} messages
 */
export async function huggingFaceChat(messages, model = huggingFaceModel()) {
  const token = inferenceToken();
  if (!token) {
    throw new Error(
      'Missing HF_TOKEN or HUGGINGFACE_API_KEY in .env (create a token at huggingface.co/settings/tokens)'
    );
  }

  const client = new InferenceClient(token);
  const out = await client.chatCompletion({
    model,
    messages,
    max_tokens: 2048,
    temperature: 0.3,
  });

  const text = out.choices?.[0]?.message?.content;
  if (typeof text === 'string' && text.length) return text;
  throw new Error('Hugging Face returned an empty response; try another HUGGINGFACE_MODEL or check model access on the Hub.');
}

export function buildContextBlock(retrieval) {
  const lines = [];
  let n = 1;
  for (const p of retrieval.publications || []) {
    const auth = (p.authors || []).slice(0, 4).join(', ');
    lines.push(
      `[${n}] PUBLICATION (${p.source}) | ${p.year || '?'} | ${p.title}\n` +
        `Authors: ${auth || 'N/A'}\n` +
        `URL: ${p.url || 'N/A'}\n` +
        `Excerpt: ${(p.supportingSnippet || '').slice(0, 900)}`
    );
    n++;
  }
  for (const t of retrieval.clinicalTrials || []) {
    lines.push(
      `[${n}] CLINICAL_TRIAL | ${t.status || 'status n/a'} | ${t.title}\n` +
        `NCT: ${t.nctId}\n` +
        `Locations: ${(t.locations || []).slice(0, 4).join('; ') || 'N/A'}\n` +
        `URL: ${t.url || 'N/A'}\n` +
        `Excerpt: ${(t.supportingSnippet || '').slice(0, 700)}`
    );
    n++;
  }
  return lines.join('\n\n');
}

export function buildSystemPrompt(profile, retrieval) {
  const ctx = buildContextBlock(retrieval);
  const profileBits = [
    profile.patientName && `Patient name (for tone only): ${profile.patientName}`,
    profile.disease && `Primary condition focus: ${profile.disease}`,
    profile.location && `Locale / care setting context: ${profile.location}`,
    profile.additionalQuery && `User topic / intent: ${profile.additionalQuery}`,
  ]
    .filter(Boolean)
    .join('\n');

  return `You are Curalink, a medical research assistant. You answer ONLY using the numbered sources below. If something is not supported by sources, say you cannot find it in the provided literature and avoid inventing citations.

Rules:
- Do not diagnose or prescribe. Frame outputs as research summaries, not medical advice.
- Every factual claim must cite one or more bracketed source numbers like [1] that appear in the list.
- Use clear sections in your reply matching: Condition overview, Research insights, Clinical trials, Important caveats.

User context:
${profileBits || 'General research query.'}

Expanded search focus: ${retrieval.expandedQuery?.displayExpanded || ''}

SOURCES (use only these):
${ctx || '(No sources retrieved — say retrieval failed briefly and do not fabricate.)'}`;
}
