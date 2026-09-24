import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  HeartHandshake,
  BotMessageSquare,
  History,
  Volume2,
  Calendar,
  MapPin,
  Users,
  Sparkles,
  ArrowLeft,
  Send,
  Loader2,
  Lock,
  Sun,
  Moon
} from 'lucide-react';
import { timelineService, patientService, chatService } from '../services';
import { LoadingSpinner } from '../components/LoadingState';

const PatientViewPage = () => {
  const { id: patientId } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('timeline'); // 'timeline' | 'companion'
  const [patient, setPatient] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);

  // Companion state in patient view
  const [messages, setMessages] = useState([]);
  const [inputQuestion, setInputQuestion] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [patRes, timeRes] = await Promise.all([
          patientService.getPatientById(patientId),
          timelineService.getTimeline(patientId, false)
        ]);
        setPatient(patRes.patient);
        setTimeline(timeRes.timeline || []);

        setMessages([
          {
            sender: 'assistant',
            text: `Hello ${patRes.patient?.name ? patRes.patient.name.split(' ')[0] : 'there'}! Welcome to your LifeLens Memory space. What beautiful memory would you like to recall today?`,
            timestamp: new Date()
          }
        ]);
      } catch (err) {
        console.error('Failed to load patient view data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [patientId]);

  const speak = (text) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.88;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const handleSendChat = async (qText) => {
    const q = (qText || inputQuestion).trim();
    if (!q) return;

    setInputQuestion('');
    setMessages((prev) => [...prev, { sender: 'user', text: q }]);
    setChatLoading(true);

    try {
      const res = await chatService.queryCompanion(patientId, q, 'patient');
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: res.data.answer,
          sources: res.data.sources
        }
      ]);
      speak(res.data.answer);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: "I couldn't recall that right now. Let's try another question about your life."
        }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-amber-50/40 flex items-center justify-center p-6">
        <LoadingSpinner message="Opening your memories..." size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fbfaf6] text-slate-900 flex flex-col justify-between">
      {/* Elderly High-Readability Header */}
      <header className="bg-white border-b-2 border-amber-200 sticky top-0 z-40 px-6 py-4 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white flex items-center justify-center shadow-md">
              <HeartHandshake className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-teal-950">
                {patient?.name}&apos;s Memories
              </h1>
              <p className="text-xs font-semibold text-slate-500">
                Your personal life story and cherished moments
              </p>
            </div>
          </div>

          {/* Navigation Pill Switches */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setActiveTab('timeline')}
              className={`px-4 py-2.5 rounded-2xl font-extrabold text-sm transition cursor-pointer flex items-center gap-2 ${
                activeTab === 'timeline'
                  ? 'bg-teal-700 text-white shadow-md'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <History className="w-5 h-5" />
              <span>Life Timeline</span>
            </button>

            <button
              onClick={() => setActiveTab('companion')}
              className={`px-4 py-2.5 rounded-2xl font-extrabold text-sm transition cursor-pointer flex items-center gap-2 ${
                activeTab === 'companion'
                  ? 'bg-indigo-700 text-white shadow-md'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <BotMessageSquare className="w-5 h-5" />
              <span>Talk to Companion</span>
            </button>

            <Link
              to="/dashboard"
              title="Return to Caregiver Portal"
              className="p-2.5 text-slate-400 hover:text-slate-800 rounded-2xl hover:bg-slate-100 transition cursor-pointer"
            >
              <Lock className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content View */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {activeTab === 'timeline' ? (
          <div className="space-y-8">
            <div className="bg-gradient-to-r from-teal-800 to-indigo-900 text-white p-6 rounded-3xl shadow-lg space-y-2">
              <h2 className="text-xl sm:text-2xl font-black">
                Your Life Journey Through Time
              </h2>
              <p className="text-sm text-teal-100 font-medium">
                Tap the speaker icon on any memory to listen to it read aloud.
              </p>
            </div>

            <div className="space-y-6">
              {timeline.map((evt, idx) => (
                <div
                  key={evt._id || idx}
                  className="bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-8 shadow-sm hover:border-teal-400 transition space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <span className="text-lg font-black text-teal-900 flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-teal-600" />
                      {evt.date}
                    </span>

                    <button
                      onClick={() => speak(`${evt.eventName}. ${evt.summary}`)}
                      className="bg-teal-50 hover:bg-teal-100 text-teal-900 font-bold text-xs px-3.5 py-1.5 rounded-xl border border-teal-200 flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4 text-teal-600" />
                      <span>Listen</span>
                    </button>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
                    {evt.eventName}
                  </h3>

                  <p className="text-base sm:text-lg text-slate-700 leading-relaxed font-medium bg-amber-50/50 p-4 rounded-2xl border border-amber-100">
                    {evt.summary}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-slate-600 pt-1">
                    {evt.location && (
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-rose-500" />
                        {evt.location}
                      </span>
                    )}

                    {evt.people && evt.people.length > 0 && (
                      <span className="flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-indigo-600" />
                        With: {evt.people.join(', ')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border-2 border-slate-200 shadow-md p-6 h-[550px] flex flex-col justify-between">
              {/* Message List */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                {messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] p-5 rounded-3xl text-base sm:text-lg leading-relaxed ${
                        m.sender === 'user'
                          ? 'bg-indigo-700 text-white font-semibold rounded-tr-xs'
                          : 'bg-teal-50 text-teal-950 border border-teal-200 font-medium rounded-tl-xs'
                      }`}
                    >
                      <p>{m.text}</p>
                      {m.sender === 'assistant' && (
                        <button
                          onClick={() => speak(m.text)}
                          className="mt-2 text-xs font-bold text-teal-800 flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Listen Again</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {chatLoading && (
                  <div className="bg-slate-100 p-4 rounded-3xl text-sm font-bold text-slate-500 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                    <span>Thinking about your memories...</span>
                  </div>
                )}
              </div>

              {/* Memory Question Starters */}
              <div className="pt-3 border-t border-slate-100 flex gap-2 overflow-x-auto pb-2">
                <button
                  onClick={() => handleSendChat('Tell me about my wedding.')}
                  className="bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  💍 Tell me about my wedding
                </button>
                <button
                  onClick={() => handleSendChat('Where did I work?')}
                  className="bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  🏢 Where did I work?
                </button>
                <button
                  onClick={() => handleSendChat('Tell me about my childhood.')}
                  className="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  🚲 My childhood memories
                </button>
              </div>

              {/* Chat Input */}
              <div className="pt-3 flex gap-2">
                <input
                  type="text"
                  value={inputQuestion}
                  onChange={(e) => setInputQuestion(e.target.value)}
                  placeholder="Type a question (e.g., 'Who was at my wedding?')..."
                  className="flex-1 px-4 py-3.5 rounded-2xl border-2 border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 text-base font-semibold"
                />
                <button
                  onClick={() => handleSendChat()}
                  disabled={!inputQuestion.trim() || chatLoading}
                  className="bg-indigo-700 hover:bg-indigo-800 text-white px-6 rounded-2xl font-bold text-sm flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-slate-400 border-t border-slate-200 bg-white">
        LifeLens &bull; An Intelligent Memory Twin for Dementia Care
      </footer>
    </div>
  );
};

export default PatientViewPage;
