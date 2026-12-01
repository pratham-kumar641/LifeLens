const { resolveProvider, callOpenAIChat, callGeminiGenerate } = require('./providerClient');
const { isUncertainDate } = require('../../utils/dateParser');

const VALID_STAGES = ['childhood', 'education', 'career', 'marriage', 'family', 'travel', 'achievements', 'friends', 'other'];

/**
 * LLM AI Service (Pluggable OpenAI / Gemini / Grounded Offline Fallback)
 * Handles Information Extraction, Multi-Source Narrative Fusion, and Grounded RAG Memory Companion.
 */
class LLMService {
  async extractStructuredEvent(rawText, metadata = {}, fileType = 'image', patientContext = {}) {
    const activeProvider = resolveProvider(process.env.LLM_PROVIDER || 'mock');
    console.log(`[LLMService] Extracting structured event using provider: ${activeProvider}`);

    if (activeProvider === 'openai' || activeProvider === 'gemini') {
      try {
        const systemPrompt = `You are an information extraction assistant for LifeLens, a dementia care memory platform.
Extract a structured life event from the provided media text and caregiver clues.
CRITICAL RULES:
1. NEVER invent dates, names, relationships, or locations not supported by the text or caregiver clues.
2. If the date is not explicitly supported, set "date" to "Unknown Date (Needs Verification)" and include "date" in "uncertainFields".
3. If location or people are unknown, leave them empty and list them in "uncertainFields" if appropriate.
4. "lifeStage" must be one of: ${VALID_STAGES.join(', ')}.
Return strict JSON:
{
  "eventName": string,
  "date": string,
  "location": string,
  "people": string[],
  "lifeStage": string,
  "summary": string,
  "confidenceScore": number,
  "uncertainFields": string[],
  "needsVerificationReason": string
}`;

        const userText = `Patient: ${patientContext.name || 'Patient'}
Media Type: ${fileType}
Caregiver Clues: Title="${metadata.title || ''}", Date="${metadata.approxDate || ''}", Location="${metadata.location || ''}", People="${(metadata.people || []).join(', ')}", Category="${metadata.category || ''}", Notes="${metadata.description || ''}"
Extracted Content:
${rawText || '(none)'}`;

        const raw = activeProvider === 'openai'
          ? await callOpenAIChat({ systemPrompt, userContent: userText, jsonMode: true })
          : await callGeminiGenerate({ systemPrompt, parts: [{ text: userText }], jsonMode: true });

        const parsed = JSON.parse(raw);
        return {
          eventName: parsed.eventName || metadata.title || 'Untitled Memory Event',
          date: parsed.date || metadata.approxDate || 'Unknown Date (Needs Verification)',
          location: parsed.location ?? metadata.location ?? '',
          people: Array.from(new Set([...(metadata.people || []), ...(parsed.people || [])])).filter(Boolean),
          lifeStage: VALID_STAGES.includes(parsed.lifeStage) ? parsed.lifeStage : (metadata.category || 'other'),
          summary: parsed.summary || metadata.description || rawText || 'Memory uploaded for caregiver verification.',
          confidenceScore: typeof parsed.confidenceScore === 'number' ? Math.min(1, Math.max(0, parsed.confidenceScore)) : 0.75,
          uncertainFields: Array.isArray(parsed.uncertainFields) ? parsed.uncertainFields : [],
          needsVerificationReason: parsed.needsVerificationReason || ''
        };
      } catch (err) {
        console.warn(`[LLMService] Live extraction failed (${err.message}). Using offline extractor.`);
      }
    }

    return this._offlineExtractStructuredEvent(rawText, metadata, fileType, patientContext);
  }

  _offlineExtractStructuredEvent(rawText, metadata, fileType, patientContext) {
    const text = (rawText || '').trim();
    const combined = `${text} ${metadata.title || ''} ${metadata.description || ''} ${metadata.originalName || ''}`.toLowerCase();

    const uncertainFields = [];
    const reasons = [];

    // Date: use caregiver clue, or extract a 4-digit year from extracted text, otherwise mark uncertain
    let date = (metadata.approxDate || '').trim();
    if (!date) {
      const yearMatch = text.match(/\b(19\d{2}|20\d{2})\b/);
      if (yearMatch) {
        date = yearMatch[1];
      } else {
        date = 'Unknown Date (Needs Verification)';
        uncertainFields.push('date');
        reasons.push('No explicit date found in media or caregiver clues.');
      }
    }

    const location = (metadata.location || '').trim();
    if (!location) {
      uncertainFields.push('location');
    }

    const people = Array.isArray(metadata.people) ? metadata.people.filter(Boolean) : [];
    if (people.length === 0 && patientContext.name) {
      people.push(patientContext.name);
      uncertainFields.push('people');
      reasons.push('Only patient name inferred; please verify other people present.');
    }

    // Infer life stage from caregiver category or general keywords
    let lifeStage = VALID_STAGES.includes(metadata.category) ? metadata.category : 'other';
    if (lifeStage === 'other') {
      if (/\b(wedding|marriage|bride|groom)\b/.test(combined)) lifeStage = 'marriage';
      else if (/\b(school|childhood|young)\b/.test(combined)) lifeStage = 'childhood';
      else if (/\b(college|university|degree|graduat|diploma)\b/.test(combined)) lifeStage = 'education';
      else if (/\b(job|appointment|career|office|engineer|work)\b/.test(combined)) lifeStage = 'career';
      else if (/\b(birth|son|daughter|family|birthday)\b/.test(combined)) lifeStage = 'family';
      else if (/\b(travel|trip|vacation|holiday)\b/.test(combined)) lifeStage = 'travel';
      else if (/\b(award|honor|achievement)\b/.test(combined)) lifeStage = 'achievements';
      else if (/\b(friend|friends)\b/.test(combined)) lifeStage = 'friends';
    }

    const eventName = (metadata.title || '').trim() ||
      (metadata.originalName ? metadata.originalName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ') : 'Uploaded Memory (Needs Review)');

    const summary = (metadata.description || '').trim() ||
      (text && !text.includes('Live speech-to-text is not configured') && !text.includes('Live OCR is not configured')
        ? text
        : `Uploaded ${fileType} "${eventName}". Please review and add details before publishing to the Digital Memory Twin.`);

    const confidenceScore = uncertainFields.length === 0 ? 0.78 : Math.max(0.4, 0.72 - uncertainFields.length * 0.1);
    if (uncertainFields.length > 0 && reasons.length === 0) {
      reasons.push(`Uncertain fields: ${uncertainFields.join(', ')}.`);
    }

    return {
      eventName,
      date,
      location,
      people: Array.from(new Set(people)),
      lifeStage,
      summary,
      confidenceScore: Number(confidenceScore.toFixed(2)),
      uncertainFields,
      needsVerificationReason: reasons.join(' ')
    };
  }

  async fuseSummaries(existingEvent, newCandidate, sourceCount = 2) {
    const combinedPeople = Array.from(new Set([
      ...(existingEvent.people || []),
      ...(newCandidate.people || [])
    ])).filter(Boolean);

    // Handle missing or conflicting dates carefully
    const existingUncertain = isUncertainDate(existingEvent.date);
    const candidateUncertain = isUncertainDate(newCandidate.date);
    const conflicts = Array.isArray(existingEvent.conflicts) ? [...existingEvent.conflicts] : [];

    let date = existingEvent.date;
    if (existingUncertain && !candidateUncertain) {
      date = newCandidate.date;
    } else if (!existingUncertain && !candidateUncertain && existingEvent.date !== newCandidate.date) {
      // Check if one is simply more specific (e.g., "1985-02-15" vs "1985")
      if (newCandidate.date.startsWith(existingEvent.date)) {
        date = newCandidate.date;
      } else if (!existingEvent.date.startsWith(newCandidate.date)) {
        conflicts.push({
          field: 'date',
          values: [existingEvent.date, newCandidate.date],
          resolution: `Kept "${existingEvent.date}" pending caregiver verification`
        });
      }
    }

    let location = existingEvent.location || newCandidate.location || '';
    if (existingEvent.location && newCandidate.location && existingEvent.location.toLowerCase() !== newCandidate.location.toLowerCase()) {
      if (newCandidate.location.toLowerCase().includes(existingEvent.location.toLowerCase())) {
        location = newCandidate.location;
      } else if (!existingEvent.location.toLowerCase().includes(newCandidate.location.toLowerCase())) {
        conflicts.push({
          field: 'location',
          values: [existingEvent.location, newCandidate.location],
          resolution: `Kept "${existingEvent.location}" pending caregiver verification`
        });
      }
    }

    const eventName = existingEvent.eventName || newCandidate.eventName;
    const lifeStage = (existingEvent.lifeStage && existingEvent.lifeStage !== 'other')
      ? existingEvent.lifeStage
      : (newCandidate.lifeStage || 'other');

    const activeProvider = resolveProvider(process.env.LLM_PROVIDER || 'mock');
    let summary = '';

    if (activeProvider === 'openai' || activeProvider === 'gemini') {
      try {
        const systemPrompt = `You synthesize multiple verified memory sources for a dementia patient's life story.
Combine the existing memory and the new source into one clear, warm, accurate narrative (2-4 sentences).
NEVER invent dates, people, or facts not present in the inputs.`;
        const userText = `Event: ${eventName}
Existing Summary: ${existingEvent.summary}
New Source Summary: ${newCandidate.summary}
People: ${combinedPeople.join(', ')}
Date: ${date}
Location: ${location || 'Unknown'}`;

        summary = activeProvider === 'openai'
          ? await callOpenAIChat({ systemPrompt, userContent: userText })
          : await callGeminiGenerate({ systemPrompt, parts: [{ text: userText }] });
      } catch (err) {
        console.warn(`[LLMService] Live fusion failed (${err.message}). Using structured merge.`);
      }
    }

    if (!summary) {
      const existingSum = (existingEvent.summary || '').trim();
      const newSum = (newCandidate.summary || '').trim();
      if (!newSum || existingSum.toLowerCase().includes(newSum.toLowerCase())) {
        summary = existingSum;
      } else {
        summary = `${existingSum} Additional detail (${sourceCount} linked sources): ${newSum}`;
      }
    }

    const uncertainFields = Array.from(new Set([
      ...(isUncertainDate(date) ? ['date'] : []),
      ...(!location ? ['location'] : []),
      ...(conflicts.map((c) => c.field))
    ]));

    const needsVerificationReason = conflicts.length > 0
      ? `Conflicting details detected (${conflicts.map((c) => `${c.field}: ${c.values.join(' vs ')}`).join('; ')}). Please verify.`
      : (uncertainFields.length > 0 ? `Please verify uncertain fields: ${uncertainFields.join(', ')}.` : '');

    return {
      eventName,
      date,
      location,
      people: combinedPeople,
      lifeStage,
      summary: summary.trim(),
      confidenceScore: Number(Math.min(0.98, ((existingEvent.confidenceScore || 0.7) + (newCandidate.confidenceScore || 0.7)) / 2).toFixed(2)),
      uncertainFields,
      conflicts,
      needsVerificationReason
    };
  }

  async answerQuestion(question, retrievedScoredEvents = [], patient = {}, language = 'en') {
    const lang = language === 'hi' ? 'hi' : 'en';
    const patientName = patient.name || 'you';
    const activeProvider = resolveProvider(process.env.LLM_PROVIDER || 'mock');
    console.log(`[LLMService] Answering memory question: "${question}" (Provider: ${activeProvider}, Lang: ${lang}, Candidates: ${retrievedScoredEvents.length})`);

    const RELEVANCE_THRESHOLD = 0.30;
    const candidates = retrievedScoredEvents.filter((item) => item.score >= RELEVANCE_THRESHOLD && item.event);
    const topScore = candidates.length > 0 ? candidates[0].score : 0;
    const validEvents = candidates.filter((item, idx) => idx === 0 || item.score >= topScore * 0.85);

    if (validEvents.length === 0) {
      return {
        answer:
          lang === 'hi'
            ? 'आपकी सहेजी गई यादों में इस बारे में पर्याप्त जानकारी नहीं है। आपके देखभालकर्ता यह याद जोड़ या सत्यापित कर सकते हैं।'
            : "I don't have enough information in your verified memories to answer that. A caregiver can add or confirm that memory for you.",
        usedEventIds: [],
        sources: []
      };
    }

    const citedEvents = activeProvider === 'openai' || activeProvider === 'gemini' ? validEvents : [validEvents[0]];
    const usedEventIds = citedEvents.map((v) => v.event._id);
    const sources = citedEvents.map((v) => ({
      id: v.event._id,
      title: v.event.eventName,
      date: v.event.date,
      location: v.event.location,
      lifeStage: v.event.lifeStage,
      score: Number(v.score.toFixed(2)),
      media: (v.event.sourceFiles || []).map((sf) => ({
        id: sf._id,
        fileType: sf.fileType,
        fileUrl: sf.fileUrl,
        title: sf.title || sf.originalName
      }))
    }));

    let answer = '';

    if (activeProvider === 'openai' || activeProvider === 'gemini') {
      try {
        const contextBlocks = validEvents.map((v, i) => {
          const e = v.event;
          return `[Memory ${i + 1}]
Title: ${e.eventName}
Date: ${e.date}
Location: ${e.location || 'Not specified'}
People: ${(e.people || []).join(', ') || 'Not specified'}
Details: ${e.summary}`;
        }).join('\n\n');

        const systemPrompt = `You are a warm, gentle, supportive Memory Companion for ${patientName}, an elderly person who may be experiencing memory loss.
STRICT RULES:
1. Answer ONLY using the verified memories provided below. NEVER invent people, dates, places, or events.
2. Keep sentences short, clear, warm, and easy to read.
3. Do NOT claim to be a doctor, diagnose conditions, or offer medical advice/treatment.
4. If the provided memories do not contain the specific answer, gently say you do not have that detail in their saved memories.
5. Respond in ${lang === 'hi' ? 'warm, simple Hindi (Devanagari script)' : 'warm, simple English'}.`;

        const userPrompt = `Verified Memories:\n${contextBlocks}\n\nQuestion: ${question}`;

        answer = activeProvider === 'openai'
          ? await callOpenAIChat({ systemPrompt, userContent: userPrompt })
          : await callGeminiGenerate({ systemPrompt, parts: [{ text: userPrompt }] });
      } catch (err) {
        console.warn(`[LLMService] Live RAG answer failed (${err.message}). Using grounded template.`);
      }
    }

    if (!answer) {
      // Grounded synthesis strictly from the top retrieved MemoryEvent(s) for THIS patient
      const top = validEvents[0].event;
      const meta = [];
      if (lang === 'hi') {
        if (top.date && !isUncertainDate(top.date)) meta.push(`वर्ष: ${top.date}`);
        if (top.location) meta.push(`स्थान: ${top.location}`);
        if (top.people && top.people.length > 0) meta.push(`साथ में: ${top.people.join(', ')}`);
        const base = `आपकी याद "${top.eventName}": ${top.summary}`;
        answer = meta.length > 0 ? `${base} (${meta.join(' • ')})` : base;
      } else {
        if (top.date && !isUncertainDate(top.date)) meta.push(`Date: ${top.date}`);
        if (top.location) meta.push(`Place: ${top.location}`);
        if (top.people && top.people.length > 0) meta.push(`With: ${top.people.join(', ')}`);
        answer = meta.length > 0 ? `${top.summary} (${meta.join(' • ')})` : top.summary;
      }
    }

    return {
      answer: answer.trim(),
      usedEventIds,
      sources
    };
  }
}

module.exports = new LLMService();
