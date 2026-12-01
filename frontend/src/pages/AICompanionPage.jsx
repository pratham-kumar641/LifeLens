import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  BotMessageSquare,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  ShieldCheck,
  History,
  Trash2,
  Calendar,
  MapPin,
  HelpCircle,
  Loader2,
  User,
  HeartHandshake,
  Languages,
  Mic,
  MicOff
} from 'lucide-react';
import { chatService, patientService } from '../services';
import { getMediaUrl } from '../services/api';
import { LoadingSpinner } from '../components/LoadingState';

const samplePromptsEn = [
  'Tell me about my wedding.',
  'Where did I work?',
  'Who was present at my wedding?',
  'Tell me about my childhood.',
  'What was my first job?',
  'Where did the family go on vacation?',
  'How did the family celebrate Diwali?'
];

const samplePromptsHi = [
  'मेरी शादी के बारे में बताइए।',
  'मेरा बचपन कहाँ बीता?',
  'मेरी पहली नौकरी क्या थी?',
  'परिवार छुट्टियों में कहाँ गया था?',
  'दिवाली कैसे मनाई गई?'
];

const AICompanionPage = () => {
  const { id: patientId } = useParams();

  const [patient, setPatient] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputQuestion, setInputQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [language, setLanguage] = useState('en'); // 'en' | 'hi'
  const [isListening, setIsListening] = useState(false);

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const initChat = async () => {
      setInitialLoading(true);
      try {
        const [patRes, chatRes] = await Promise.all([
          patientService.getPatientById(patientId),
          chatService.getChatHistory(patientId)
        ]);

        setPatient(patRes.patient);

        if (chatRes.history && chatRes.history.length > 0) {
          const loaded = [];
          chatRes.history.forEach((h) => {
            loaded.push({ sender: 'user', text: h.question, timestamp: h.timestamp });
            loaded.push({
              sender: 'assistant',
              text: h.answer,
              sources: h.retrievedEventIds?.map(e => ({
                title: e.eventName,
                date: e.date,
                location: e.location,
                media: (e.sourceFiles || []).map(f => ({
                  id: f._id,
                  fileType: f.fileType,
                  fileUrl: f.fileUrl,
                  title: f.title || f.originalName
                }))
              })),
              timestamp: h.timestamp
            });
          });
          setMessages(loaded);
        } else {
          // Welcome greeting
          setMessages([
            {
              sender: 'assistant',
              text: `Hello ${patRes.patient?.name ? patRes.patient.name.split(' ')[0] : 'there'}! I am your LifeLens Memory Companion. You can ask me anything about your life history, your family, your wedding, or your career milestones, and I will gently remind you using your verified memories.`,
              timestamp: new Date()
            }
          ]);
        }
      } catch (err) {
        console.error('Failed to load chat initialization:', err);
      } finally {
        setInitialLoading(false);
      }
    };

    initChat();
  }, [patientId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const speakText = (text, langOverride = language) => {
    if (!('speechSynthesis' in window) || !ttsEnabled) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const targetLang = langOverride === 'hi' ? 'hi-IN' : 'en-US';
    utterance.lang = targetLang;
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const matchingVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith(langOverride === 'hi' ? 'hi' : 'en')
    );
    if (matchingVoice) utterance.voice = matchingVoice;
    utterance.rate = 0.9; // Calm, slower pace for elderly comfort
    utterance.pitch = 1.0;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const toggleVoiceInput = () => {
    if (!speechSupported) return;
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = language === 'hi' ? 'hi-IN' : 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript && transcript.trim()) {
        setInputQuestion(transcript);
        handleSend(transcript);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleSend = async (questionText) => {
    const q = (questionText || inputQuestion).trim();
    if (!q) return;

    setInputQuestion('');
    const userMsg = { sender: 'user', text: q, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await chatService.queryCompanion(patientId, q, 'patient', language);
      const assistantMsg = {
        sender: 'assistant',
        text: res.data.answer,
        sources: res.data.sources,
        timestamp: res.data.timestamp
      };

      setMessages((prev) => [...prev, assistantMsg]);

      // Automatically speak response if TTS enabled
      if (ttsEnabled) {
        speakText(res.data.answer, language);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text:
            language === 'hi'
              ? 'अभी आपकी यादें देखने में थोड़ी कठिनाई हो रही है। कृपया फिर से पूछें।'
              : "I'm having a little trouble checking your memories right now. Please try asking again.",
          timestamp: new Date()
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (window.confirm('Clear memory chat conversation history?')) {
      try {
        await chatService.clearChatHistory(patientId);
        setMessages([
          {
            sender: 'assistant',
            text: `Conversation history cleared. What would you like to recall today, ${patient?.name?.split(' ')[0] || 'friend'}?`,
            timestamp: new Date()
          }
        ]);
        window.speechSynthesis.cancel();
      } catch (err) {
        alert('Failed to clear: ' + err.message);
      }
    }
  };

  if (initialLoading) {
    return <LoadingSpinner message="Connecting to patient's RAG Memory Twin..." />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-teal-950 p-6 rounded-3xl text-white shadow-xl flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shadow-md">
            <BotMessageSquare className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight">
                AI Memory Companion
              </h1>
              <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                Strict RAG Grounding
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Conversing with <strong className="text-white">{patient?.name || 'Patient'}</strong>&apos;s verified life memories
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Language Selector: English / Hindi */}
          <div className="flex items-center bg-white/10 border border-white/20 rounded-xl p-1 text-xs font-bold">
            <Languages className="w-3.5 h-3.5 text-indigo-300 mx-1.5" />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                language === 'en' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                language === 'hi' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
              }`}
            >
              हिंदी
            </button>
          </div>

          {/* Audio TTS toggle */}
          <button
            onClick={() => {
              if (isSpeaking) window.speechSynthesis.cancel();
              setTtsEnabled(!ttsEnabled);
            }}
            title={ttsEnabled ? 'Disable Voice Playback' : 'Enable Voice Playback'}
            className={`p-2.5 rounded-xl border transition cursor-pointer ${
              ttsEnabled
                ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                : 'bg-white/10 text-slate-300 border-white/20 hover:bg-white/20'
            }`}
          >
            {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={handleClearHistory}
            title="Clear Chat History"
            className="p-2.5 bg-white/10 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-white/20 rounded-xl transition cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Conversation Container */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs flex flex-col h-[560px] overflow-hidden">
        {/* Messages Scroll Area */}
        <div className="flex-1 p-6 overflow-y-auto space-y-5">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-3 ${
                msg.sender === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.sender === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-teal-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-1">
                  <HeartHandshake className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[82%] space-y-2 ${
                  msg.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`p-4 rounded-3xl text-sm leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-gradient-to-r from-teal-700 to-indigo-800 text-white rounded-tr-xs shadow-xs font-medium'
                      : 'bg-slate-50 border border-slate-200 text-slate-800 rounded-tl-xs shadow-2xs font-normal'
                  }`}
                >
                  {msg.text}
                </div>

                {/* Grounded Memory Sources Citations & Related Media */}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="space-y-2 pt-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                      <span className="text-slate-400 font-bold flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                        Memory Sources:
                      </span>
                      {msg.sources.map((s, sIdx) => (
                        <span
                          key={sIdx}
                          className="bg-indigo-50 text-indigo-800 font-bold px-2 py-0.5 rounded-md border border-indigo-100 flex items-center gap-1"
                        >
                          <span>{s.title}</span>
                          {s.date && <span className="text-indigo-400 font-normal">({s.date})</span>}
                        </span>
                      ))}
                    </div>

                    {/* Related Photographs & Media from Retrieved Memories */}
                    {msg.sources.some((s) => s.media && s.media.length > 0) && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {msg.sources.flatMap((s) => s.media || []).slice(0, 4).map((m, mIdx) =>
                          m.fileType === 'image' ? (
                            <a
                              key={m.id || mIdx}
                              href={getMediaUrl(m.fileUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group block rounded-xl overflow-hidden border border-slate-200 shadow-2xs hover:border-indigo-400 transition"
                              title={m.title || 'View related memory photo'}
                            >
                              <img
                                src={getMediaUrl(m.fileUrl)}
                                alt={m.title || 'Memory photo'}
                                className="w-24 h-20 object-cover group-hover:scale-105 transition-transform"
                              />
                            </a>
                          ) : (
                            <a
                              key={m.id || mIdx}
                              href={getMediaUrl(m.fileUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-[11px] font-semibold text-slate-700 hover:border-indigo-400 hover:text-indigo-700 transition flex items-center gap-1.5"
                            >
                              <span className="uppercase text-[10px] font-bold text-indigo-600">{m.fileType}</span>
                              <span className="truncate max-w-[140px]">{m.title || 'Open file'}</span>
                            </a>
                          )
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {msg.sender === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-1 font-bold text-xs">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs animate-pulse">
                <HeartHandshake className="w-4 h-4" />
              </div>
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-3xl rounded-tl-xs flex items-center gap-2 text-xs font-medium text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                <span>Searching {patient?.name?.split(' ')[0] || 'patient'}&apos;s verified memory twin...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Memory Question Chips */}
        <div className="px-6 py-2.5 bg-slate-50/80 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto text-xs">
          <span className="text-slate-400 font-bold text-[11px] whitespace-nowrap flex items-center gap-1 mr-1">
            <Sparkles className="w-3 h-3 text-indigo-500" /> {language === 'hi' ? 'पूछें:' : 'Ask:'}
          </span>
          {(language === 'hi' ? samplePromptsHi : samplePromptsEn).map((prompt, pIdx) => (
            <button
              key={pIdx}
              onClick={() => handleSend(prompt)}
              disabled={loading}
              className="px-3 py-1 bg-white hover:bg-indigo-50 hover:text-indigo-900 border border-slate-200 rounded-full text-slate-700 font-medium text-xs whitespace-nowrap shadow-2xs transition cursor-pointer disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-white border-t border-slate-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputQuestion}
              onChange={(e) => setInputQuestion(e.target.value)}
              disabled={loading}
              placeholder={
                language === 'hi'
                  ? 'अपनी यादों के बारे में पूछें (जैसे "मेरी शादी के बारे में बताइए")...'
                  : "Ask a question about your memories (e.g. 'Tell me about my wedding' or 'Where did I work?')..."
              }
              className="flex-1 px-4 py-3 rounded-2xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium"
            />

            {speechSupported && (
              <button
                type="button"
                onClick={toggleVoiceInput}
                disabled={loading}
                title={isListening ? 'Stop Listening' : language === 'hi' ? 'बोलकर पूछें' : 'Speak Your Question'}
                className={`p-3 rounded-2xl shadow-sm transition cursor-pointer ${
                  isListening
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-teal-100 hover:bg-teal-200 text-teal-900'
                }`}
              >
                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
            )}

            <button
              type="submit"
              disabled={loading || !inputQuestion.trim()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white p-3 rounded-2xl shadow-sm transition cursor-pointer disabled:opacity-50"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AICompanionPage;
