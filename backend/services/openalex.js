import { reconstructAbstract } from './textUtils.js';

const UA = 'CuralinkResearchBot/1.0 (mailto:dev@localhost)';

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA },
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw new Error(`OpenAlex ${res.status}`);
  return res.json();
}

function mapWork(w) {
  const title =
    typeof w.title === 'string'
      ? w.title
      : w.display_name || w.title || '';
  const year =
    w.publication_year ||
    (w.publication_date && parseInt(String(w.publication_date).slice(0, 4), 10)) ||
    null;
  const abstract = reconstructAbstract(w.abstract_inverted_index);
  const authors = (w.authorships || [])
    .slice(0, 12)
    .map((a) => a.author?.display_name)
    .filter(Boolean);
  const doi = w.doi?.replace('https://doi.org/', '') || null;
  const url =
    w.primary_location?.landing_page_url ||
    w.id ||
    (doi ? `https://doi.org/${doi}` : null);

  return {
    source: 'OpenAlex',
    openAlexId: w.id,
    title,
    abstract,
    authors,
    year,
    url,
    citedByCount: w.cited_by_count || 0,
  };
}

/**
 * Deep retrieval: multiple pages, up to `target` works before ranking elsewhere.
 */
export async function fetchOpenAlexWorks(search, options = {}) {
  const perPage = Math.min(options.perPage || 200, 200);
  const maxPages = options.maxPages || 2;
  const results = [];

  for (let page = 1; page <= maxPages; page++) {
    const q = new URLSearchParams({
      search,
      'per-page': String(perPage),
      page: String(page),
      sort: 'relevance_score:desc',
    });
    const url = `https://api.openalex.org/works?${q}`;
    const data = await fetchJson(url);
    const batch = (data.results || []).map(mapWork);
    results.push(...batch);
    if (batch.length === 0 || batch.length < perPage) break;
  }

  return results;
}
