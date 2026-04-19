import { XMLParser } from 'fast-xml-parser';

const BASE = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';

async function fetchText(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`PubMed ${res.status}`);
  return res.text();
}

/** @param {string} query @param {number} retmax */
export async function pubmedSearchIds(query, retmax = 200) {
  const q = new URLSearchParams({
    db: 'pubmed',
    term: query,
    retmax: String(retmax),
    sort: 'pub date',
    retmode: 'json',
  });
  const url = `${BASE}/esearch.fcgi?${q}`;
  const data = await fetch(url, { signal: AbortSignal.timeout(45000) }).then((r) => r.json());
  const list = data.esearchresult?.idlist || [];
  return list.map(String);
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function authorList(article) {
  const al = article?.AuthorList?.Author;
  if (!al) return [];
  const arr = Array.isArray(al) ? al : [al];
  return arr
    .map((a) => {
      const last = a.LastName || a.CollectiveName;
      const initials = a.ForeName || a.Initials;
      if (last && initials) return `${last} ${initials}`;
      return last || initials || '';
    })
    .filter(Boolean)
    .slice(0, 12);
}

function parsePubmedXml(xml) {
  const parser = new XMLParser({
    ignoreAttributes: false,
    removeNSPrefix: true,
    isArray: (name) =>
      ['PubmedArticle', 'Author', 'AbstractText'].includes(name),
  });
  const doc = parser.parse(xml);
  const set = doc.PubmedArticleSet || doc;
  const articles = set.PubmedArticle;
  if (!articles) return [];
  const list = Array.isArray(articles) ? articles : [articles];
  const out = [];

  for (const pa of list) {
    const mc = pa.MedlineCitation;
    const pmid = mc?.PMID?.['#text'] || mc?.PMID || pa.PMID;
    const article = mc?.Article;
    const title =
      typeof article?.ArticleTitle === 'string'
        ? article.ArticleTitle
        : article?.ArticleTitle?.['#text'] || '';

    let abstract = '';
    const at = article?.Abstract?.AbstractText;
    if (typeof at === 'string') abstract = at;
    else if (Array.isArray(at)) {
      abstract = at
        .map((x) => (typeof x === 'string' ? x : x?.['#text'] || ''))
        .join(' ');
    } else if (at?.['#text']) abstract = at['#text'];

    const year =
      article?.Journal?.JournalIssue?.PubDate?.Year ||
      article?.ArticleDate?.Year ||
      null;

    const url = pmid ? `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` : null;

    out.push({
      source: 'PubMed',
      pmid: pmid ? String(pmid) : null,
      title,
      abstract,
      authors: authorList(article),
      year: year ? parseInt(String(year), 10) : null,
      url,
      citedByCount: 0,
    });
  }
  return out;
}

/** Fetch details for IDs in batches of `batchSize` */
export async function pubmedFetchDetails(ids, batchSize = 180) {
  if (!ids.length) return [];
  const batches = chunk(ids, batchSize);
  const all = [];
  for (const batch of batches) {
    const q = new URLSearchParams({
      db: 'pubmed',
      id: batch.join(','),
      retmode: 'xml',
    });
    const xml = await fetchText(`${BASE}/efetch.fcgi?${q}`);
    all.push(...parsePubmedXml(xml));
  }
  return all;
}

export async function fetchPubMedForQuery(search, retmax = 200) {
  const ids = await pubmedSearchIds(search, retmax);
  return pubmedFetchDetails(ids);
}
