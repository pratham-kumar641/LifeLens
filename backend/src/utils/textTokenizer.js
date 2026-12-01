/**
 * Shared multilingual (English + Hindi Devanagari) tokenizer & query-term expander
 * so offline hash embeddings and keyword overlap work across English and Hindi queries.
 */

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'was', 'were', 'are', 'is', 'in', 'on', 'at',
  'to', 'of', 'a', 'an', 'my', 'me', 'tell', 'about', 'what', 'who', 'where',
  'when', 'did', 'do', 'you', 'your', 'our', 'can', 'please', 'remember',
  'get', 'got', 'has', 'have', 'had', 'his', 'her', 'their', 'they', 'how',
  'does', 'happen', 'happened', 'name', 'time', 'days', 'day', 'rajesh', 'sharma',
  // Common Hindi stop words
  'मेरी', 'मेरा', 'मेरे', 'के', 'बारे', 'में', 'बताइए', 'बताओ', 'कहाँ', 'कब',
  'क्या', 'कौन', 'था', 'थी', 'थे', 'है', 'हैं', 'और', 'से', 'को', 'की', 'का',
  'कैसे', 'गया', 'गई', 'गए', 'हुआ', 'हुई', 'थीं', 'मुझे', 'परिवार', 'राजेश', 'शर्मा'
]);

// English synonym & Hindi -> English memory domain expansion for offline cross-lingual retrieval
const TERM_EXPANSIONS = {
  'married': ['wedding', 'marriage', 'sunita'],
  'marriage': ['wedding', 'married', 'sunita'],
  'wedding': ['married', 'marriage', 'sunita'],
  'grow': ['childhood', 'punjab', 'village'],
  'grew': ['childhood', 'punjab', 'village'],
  'childhood': ['punjab', 'village', 'cricket'],
  'profession': ['job', 'career', 'teacher'],
  'work': ['job', 'career', 'teacher'],
  'job': ['career', 'teacher', 'profession'],
  'daughter': ['ananya', 'birth'],
  'vacation': ['trip', 'shimla', 'travel'],
  'trip': ['vacation', 'shimla', 'travel'],
  'retired': ['retirement', 'teaching'],
  'retirement': ['retired', 'teaching', 'colleagues'],
  'diwali': ['diyas', 'sweets', 'decorating'],
  'birthday': ['cake', 'celebrated'],
  'शादी': ['wedding', 'marriage', 'married', 'sunita'],
  'विवाह': ['wedding', 'marriage', 'married'],
  'बचपन': ['childhood', 'punjab', 'cricket'],
  'स्कूल': ['school', 'education', 'classmates'],
  'विद्यालय': ['school', 'education'],
  'कॉलेज': ['college', 'education', 'chandigarh'],
  'नौकरी': ['job', 'career', 'teacher'],
  'काम': ['job', 'career', 'work'],
  'पेशा': ['job', 'career', 'teacher'],
  'शिक्षक': ['teacher', 'career', 'retirement'],
  'बेटी': ['daughter', 'ananya', 'birth'],
  'पुत्री': ['daughter', 'ananya', 'birth'],
  'अनन्या': ['ananya', 'daughter'],
  'सुनीता': ['sunita', 'wedding'],
  'पत्नी': ['sunita', 'wedding', 'wife'],
  'जन्म': ['birth', 'daughter', 'ananya'],
  'छुट्टी': ['vacation', 'trip', 'shimla', 'travel'],
  'छुट्टियों': ['vacation', 'trip', 'shimla', 'travel'],
  'यात्रा': ['trip', 'travel', 'shimla', 'vacation'],
  'शिमला': ['shimla', 'travel', 'vacation'],
  'रिटायरमेंट': ['retirement', 'celebration', 'teaching'],
  'सेवानिवृत्ति': ['retirement', 'celebration', 'teaching'],
  'दिवाली': ['diwali', 'celebration', 'diyas'],
  'दीपावली': ['diwali', 'celebration', 'diyas'],
  'जन्मदिन': ['birthday', 'celebration', 'cake'],
  'पंजाब': ['punjab', 'childhood'],
  'चंडीगढ़': ['chandigarh'],
  'दोस्त': ['friends'],
  'मित्र': ['friends'],
  'क्रिकेट': ['cricket', 'childhood'],
  'परिवार': ['family']
};

const normalizeUnicodeText = (text = '') => {
  return String(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ')
    .trim();
};

const tokenizeForSearch = (text = '', minLength = 2) => {
  const rawTokens = normalizeUnicodeText(text)
    .split(/\s+/)
    .filter((t) => t.length >= minLength && !STOP_WORDS.has(t));

  const expanded = new Set(rawTokens);
  for (const token of rawTokens) {
    if (TERM_EXPANSIONS[token]) {
      for (const eng of TERM_EXPANSIONS[token]) {
        expanded.add(eng);
      }
    }
  }
  return Array.from(expanded);
};

module.exports = {
  STOP_WORDS,
  TERM_EXPANSIONS,
  normalizeUnicodeText,
  tokenizeForSearch
};
