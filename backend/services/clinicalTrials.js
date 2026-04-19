async function fetchStudiesPage(params) {
  const q = new URLSearchParams({
    format: 'json',
    pageSize: String(params.pageSize || 100),
    ...params,
  });
  const url = `https://clinicaltrials.gov/api/v2/studies?${q}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`ClinicalTrials.gov ${res.status}`);
  return res.json();
}

function firstContact(contacts) {
  if (!contacts) return { name: '', phone: '', email: '' };
  const c = Array.isArray(contacts) ? contacts[0] : contacts;
  return {
    name: c?.name || '',
    phone: c?.phone || c?.phoneExt || '',
    email: c?.email || '',
  };
}

function mapStudy(study) {
  const idMod = study.protocolSection?.identificationModule || {};
  const statusMod = study.protocolSection?.statusModule || {};
  const elig = study.protocolSection?.eligibilityModule || {};
  const locMod = study.protocolSection?.contactsLocationsModule || {};
  const locations = locMod.locations || [];
  const locSummary = locations
    .slice(0, 6)
    .map((l) => {
      const parts = [l.facility, l.city, l.state, l.country].filter(Boolean);
      return parts.join(', ');
    })
    .filter(Boolean);

  const central = firstContact(locMod.centralContacts);
  const overall = statusMod.overallStatus || '';

  return {
    nctId: idMod.nctId || study.nctId || '',
    title: idMod.briefTitle || idMod.officialTitle || '',
    status: overall,
    eligibilityCriteria: elig.eligibilityCriteria || '',
    locations: locSummary,
    contact: central,
    url: idMod.nctId ? `https://clinicaltrials.gov/study/${idMod.nctId}` : '',
  };
}

/**
 * Paginated retrieval for a broad candidate pool.
 */
export async function fetchClinicalTrials(condition, term, options = {}) {
  const maxPages = options.maxPages || 3;
  const pageSize = options.pageSize || 100;
  const collected = [];
  let pageToken = undefined;

  for (let i = 0; i < maxPages; i++) {
    const params = {
      'query.cond': condition.slice(0, 500),
      pageSize,
    };
    if (term) params['query.term'] = term.slice(0, 500);
    if (pageToken) params.pageToken = pageToken;

    const data = await fetchStudiesPage(params);
    const studies = (data.studies || []).map(mapStudy);
    collected.push(...studies);
    pageToken = data.nextPageToken;
    if (!pageToken || !studies.length) break;
  }

  return collected;
}
