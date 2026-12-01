/**
 * Parse flexible memory date strings (e.g., "1985-02-15", "1979-07", "1965", "February 15, 1985")
 * into a sortable Date object, or null if uncertain/unparseable.
 */
const parseMemoryDate = (dateStr = '') => {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  if (!trimmed || /unknown|uncertain|pending/i.test(trimmed)) return null;

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const d = new Date(`${trimmed}T00:00:00.000Z`);
    return isNaN(d.getTime()) ? null : d;
  }

  // YYYY-MM
  if (/^\d{4}-\d{2}$/.test(trimmed)) {
    const d = new Date(`${trimmed}-01T00:00:00.000Z`);
    return isNaN(d.getTime()) ? null : d;
  }

  // YYYY
  if (/^\d{4}$/.test(trimmed)) {
    const d = new Date(`${trimmed}-01-01T00:00:00.000Z`);
    return isNaN(d.getTime()) ? null : d;
  }

  // General Date.parse fallback (e.g., "February 15, 1985", "July 1979")
  const parsed = Date.parse(trimmed);
  if (!isNaN(parsed)) {
    return new Date(parsed);
  }

  // Extract 4-digit year anywhere in the string as last resort
  const yearMatch = trimmed.match(/\b(19\d{2}|20\d{2})\b/);
  if (yearMatch) {
    return new Date(`${yearMatch[1]}-01-01T00:00:00.000Z`);
  }

  return null;
};

const isUncertainDate = (dateStr = '') => {
  if (!dateStr || typeof dateStr !== 'string') return true;
  const trimmed = dateStr.trim();
  return !trimmed || /unknown|uncertain|pending/i.test(trimmed);
};

module.exports = { parseMemoryDate, isUncertainDate };
