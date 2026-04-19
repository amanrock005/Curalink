import { normalizeTitle, tokenize, tokenOverlapScore } from './textUtils.js';

const CURRENT_YEAR = new Date().getFullYear();

/**
 * Hybrid score: lexical relevance + recency + credibility (citations / venue proxy).
 */
export function scorePublication(pub, queryTokens) {
  const blob = tokenize(
    [pub.title, pub.abstract, ...(pub.authors || [])].join(' ')
  );
  const relevance = tokenOverlapScore(queryTokens, blob);
  const year = pub.year && pub.year > 1900 ? pub.year : 2000;
  const recency = Math.max(0, Math.min(1, (year - 1990) / (CURRENT_YEAR - 1990)));
  const credibility = Math.min(1, Math.log10(1 + (pub.citedByCount || 0)) / 4);

  return 0.55 * relevance + 0.28 * recency + 0.17 * credibility;
}

export function scoreTrial(trial, queryTokens) {
  const blob = tokenize(
    [trial.title, trial.eligibilityCriteria, ...(trial.locations || [])].join(' ')
  );
  const relevance = tokenOverlapScore(queryTokens, blob);
  const statusBoost =
    /RECRUITING|ENROLLING|ACTIVE/i.test(trial.status || '') ? 0.15 : 0;
  return relevance + statusBoost;
}

/** Dedupe publications by normalized title; keep best score */
export function dedupePublications(pubs, scoredList) {
  const best = new Map();
  for (let i = 0; i < scoredList.length; i++) {
    const pub = pubs[i];
    const key = normalizeTitle(pub.title);
    if (!key) continue;
    const s = scoredList[i];
    const prev = best.get(key);
    if (!prev || s > prev.score) best.set(key, { pub, score: s });
  }
  return [...best.values()].sort((a, b) => b.score - a.score).map((x) => x.pub);
}

export function takeTopScored(items, scoreFn, queryTokens, limit) {
  const scored = items.map((it) => ({
    item: it,
    score: scoreFn(it, queryTokens),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.item);
}

/** Snippet for attribution (~320 chars) */
export function snippetFromText(text, queryTokens) {
  if (!text) return '';
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= 360) return t;
  if (!queryTokens.length) return `${t.slice(0, 357)}…`;
  const lower = t.toLowerCase();
  let bestIdx = 0;
  for (const tok of queryTokens) {
    const idx = lower.indexOf(tok);
    if (idx >= 0) {
      bestIdx = Math.max(0, idx - 40);
      break;
    }
  }
  const slice = t.slice(bestIdx, bestIdx + 360);
  return slice.length < t.length ? `${slice}…` : slice;
}
