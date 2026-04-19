import { buildExpandedQueries } from './queryExpansion.js';
import { fetchOpenAlexWorks } from './openalex.js';
import { fetchPubMedForQuery } from './pubmed.js';
import { fetchClinicalTrials } from './clinicalTrials.js';
import { tokenize } from './textUtils.js';
import {
  dedupePublications,
  scorePublication,
  scoreTrial,
  snippetFromText,
  takeTopScored,
} from './ranking.js';

const PUB_LIMIT = 8;
const TRIAL_LIMIT = 8;

function attachSnippets(pubs, trials, queryTokens) {
  const publications = pubs.map((p) => ({
    ...p,
    supportingSnippet: snippetFromText(p.abstract || p.title, queryTokens),
  }));
  const clinicalTrials = trials.map((t) => ({
    ...t,
    supportingSnippet: snippetFromText(
      t.eligibilityCriteria || t.title,
      queryTokens
    ),
  }));
  return { publications, clinicalTrials };
}

/**
 * Full pipeline: expand query → parallel deep fetch → rank → top-K with snippets.
 */
export async function runRetrieval(userPayload) {
  const expanded = buildExpandedQueries({
    disease: userPayload.disease,
    additionalQuery: userPayload.additionalQuery,
    location: userPayload.location,
    message: userPayload.message,
  });

  const pubQuery = expanded.publicationSearch;

  const [openAlexRaw, pubmedRaw, trialsRaw] = await Promise.all([
    fetchOpenAlexWorks(pubQuery, { perPage: 200, maxPages: 2 }).catch((e) => {
      console.error('OpenAlex', e.message);
      return [];
    }),
    fetchPubMedForQuery(pubQuery, 200).catch((e) => {
      console.error('PubMed', e.message);
      return [];
    }),
    fetchClinicalTrials(expanded.trialCondition, expanded.trialTerm, {
      pageSize: 100,
      maxPages: 3,
    }).catch((e) => {
      console.error('ClinicalTrials', e.message);
      return [];
    }),
  ]);

  const merged = [...openAlexRaw, ...pubmedRaw];
  const queryTokens = tokenize(pubQuery);
  const scores = merged.map((p) => scorePublication(p, queryTokens));
  const deduped = dedupePublications(merged, scores);
  const topPubs = takeTopScored(
    deduped,
    scorePublication,
    queryTokens,
    PUB_LIMIT
  );
  const topTrials = takeTopScored(
    trialsRaw,
    scoreTrial,
    queryTokens,
    TRIAL_LIMIT
  );

  const { publications, clinicalTrials } = attachSnippets(
    topPubs,
    topTrials,
    queryTokens
  );

  return {
    expandedQuery: expanded,
    stats: {
      openAlexCandidates: openAlexRaw.length,
      pubmedCandidates: pubmedRaw.length,
      mergedBeforeDedupe: merged.length,
      trialsCandidates: trialsRaw.length,
    },
    publications,
    clinicalTrials,
  };
}
