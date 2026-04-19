/**
 * Expands user intent into search strings for APIs (disease + query + optional location cues).
 * @param {{ disease?: string, additionalQuery?: string, location?: string, message?: string }} input
 */
export function buildExpandedQueries(input) {
  const disease = (input.disease || '').trim();
  const add = (input.additionalQuery || '').trim();
  const loc = (input.location || '').trim();
  const message = (input.message || '').trim();

  const parts = [disease, add].filter(Boolean);
  const corePublicationQuery = parts.length ? parts.join(' ')
    : message;

  const withLocation = [corePublicationQuery, loc].filter(Boolean).join(' ');

  const trialCondition = disease || message.split(/\s+/).slice(0, 8).join(' ') || 'health';
  const trialTerm = [add, message !== add ? message : '', loc]
    .filter(Boolean)
    .join(' ')
    .trim();

  const publicationSearch = withLocation || corePublicationQuery || message;

  return {
    /** Primary merged query for PubMed / OpenAlex */
    publicationSearch,
    /** Shorter condition for ClinicalTrials `query.cond` */
    trialCondition,
    /** Free-text refinement for trials */
    trialTerm: trialTerm || add || message,
    /** For logging / UI */
    displayExpanded:
      [disease && add ? `${add} + ${disease}` : null, loc ? `near ${loc}` : null]
        .filter(Boolean)
        .join(' · ') || publicationSearch,
  };
}
