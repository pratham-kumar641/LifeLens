const fs = require('fs');
const path = require('path');

const MIME_MAP = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain'
};

const getMimeType = (filePath) => {
  const ext = path.extname(filePath || '').toLowerCase();
  return MIME_MAP[ext] || 'application/octet-stream';
};

const resolveProvider = (configuredProvider) => {
  const pref = (configuredProvider || 'mock').toLowerCase();
  if (pref === 'openai' && process.env.OPENAI_API_KEY) return 'openai';
  if (pref === 'gemini' && process.env.GEMINI_API_KEY) return 'gemini';
  if (pref !== 'mock') {
    if (process.env.GEMINI_API_KEY) return 'gemini';
    if (process.env.OPENAI_API_KEY) return 'openai';
  }
  return 'mock';
};

const callOpenAIChat = async ({ systemPrompt, userContent, jsonMode = false, model = 'gpt-4o-mini' }) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is not configured.');

  const body = {
    model,
    temperature: 0.2,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent }
    ]
  };
  if (jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
};

const callGeminiGenerate = async ({ systemPrompt, parts, jsonMode = false, model = 'gemini-2.5-flash' }) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not configured.');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.2,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {})
    }
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
};

const callOpenAIWhisper = async (filePath) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is not configured.');

  const buffer = fs.readFileSync(filePath);
  const blob = new Blob([buffer], { type: getMimeType(filePath) });
  const form = new FormData();
  form.append('file', blob, path.basename(filePath));
  form.append('model', 'whisper-1');

  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI Whisper error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  return data.text || '';
};

const callOpenAIEmbedding = async (text) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is not configured.');

  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'text-embedding-3-small',
      input: text
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI Embedding error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  return data.data?.[0]?.embedding || [];
};

const callGeminiEmbedding = async (text) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not configured.');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'models/text-embedding-004',
      content: { parts: [{ text }] }
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini Embedding error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  return data.embedding?.values || [];
};

module.exports = {
  getMimeType,
  resolveProvider,
  callOpenAIChat,
  callGeminiGenerate,
  callOpenAIWhisper,
  callOpenAIEmbedding,
  callGeminiEmbedding
};
