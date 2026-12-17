
import { useState } from "react";

function ChatAssistant({ analysis, scans  }) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [language, setLanguage] = useState("en-IN");

    
    const startListening = () => {
      const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;
    
      if (!SpeechRecognition) {
        setError("Speech recognition is unavailable in this browser.");
        return;
      }
    
      window.speechSynthesis?.cancel();
    
      const recognition = new SpeechRecognition();
    
      recognition.lang = language;
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
    
      recognition.onstart = () => {
        setListening(true);
        setError("");
      };
    
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript.trim();
      
        if (transcript) {
          setQuestion(transcript);
          sendMessage(transcript);
        }
      };
    
      recognition.onerror = (event) => {
        setError(`Speech recognition error: ${event.error}`);
      };
    
      recognition.onend = () => {
        setListening(false);
      };
    
      recognition.start();
    };

    const stopSpeaking = () => {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    };
    const speakAnswer = (text) => {
      if (!("speechSynthesis" in window)) {
        setError("Speech output is not supported in this browser.");
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);

      utterance.lang = language;
      utterance.rate = 0.95;
      utterance.pitch = 1;

      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);

      window.speechSynthesis.speak(utterance);
    };

  const sendMessage = async (spokenText) => {
    const text = (spokenText ?? question).trim();

    if (!text || !analysis || loading) return;

    const updatedMessages = [
      ...messages,
      { role: "user", content: text },
    ];

    setMessages(updatedMessages);
    setQuestion("");
    setLoading(true);
    setError("");

    try {
      const response = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: text,
          analysis: {
            current_scan: analysis,
            previous_scans: scans,
          },
          conversation_history: messages,
          language: language === "hi-IN" ? "Hindi" : "English",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to get a response.");
      }

      setMessages([
        ...updatedMessages,
        { role: "assistant", content: data.answer },
      ]);
      speakAnswer(data.answer);

    } catch (err) {
      setError(err.message);
      setMessages(messages);
      setQuestion(text);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-8 bg-slate-900 rounded-2xl p-5 text-white">

      <h2 className="text-2xl font-semibold mb-2">
        Talk to NaviVoice
      </h2>

      <p className="text-slate-400 text-sm mb-5">
        Ask questions about your surroundings.
      </p>

      <div
        className="space-y-4 max-h-80 overflow-y-auto mb-5"
        aria-live="polite"
      >
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${
              message.role === "user"
                ? "justify-end"
                : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] rounded-2xl p-3 ${
                message.role === "user"
                  ? "bg-teal-600"
                  : "bg-slate-800"
              }`}
            >
              <p className="text-xs opacity-70 mb-1">
                {message.role === "user" ? "You" : "NaviVoice"}
              </p>

              <p>{message.content}</p>
            </div>
          </div>
        ))}

        {loading && (
          <p className="text-teal-400 text-sm" role="status">
            NaviVoice is thinking...
          </p>
        )}
      </div>

      {error && (
        <p className="text-red-400 text-sm mb-3" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3 mb-4">

        <label htmlFor="voice-language" className="text-sm text-slate-300">
          Voice language:
        </label>

        <select
          id="voice-language"
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
          className="bg-slate-800 rounded-lg p-2 text-sm"
        >
          <option value="en-IN">English</option>
          <option value="hi-IN">Hindi</option>
        </select>

        {speaking && (
          <button
            type="button"
            onClick={stopSpeaking}
            className="bg-red-600 rounded-lg px-3 py-2 text-sm"
          >
            Stop speaking
          </button>
        )}

      </div>
      
        <form
          onSubmit={(event) => {
            event.preventDefault();
            sendMessage();
          }}
          className="flex gap-2"
        >
          <button
            type="button"
            onClick={startListening}
            disabled={loading || listening}
            aria-label="Ask NaviVoice using your voice"
            className={`voice-orb-button ${
              listening ? "is-listening" : ""
            }`}
          >
            {listening ? "🎙️" : "✦"}
          </button>
      
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask something about the room..."
            disabled={loading}
            className="flex-1 min-w-0 rounded-xl bg-slate-800 p-3 outline-none focus:ring-2 focus:ring-teal-500"
          />
        
          <button
            type="submit"
            disabled={!question.trim() || loading}
            className="bg-teal-500 px-5 rounded-xl font-semibold disabled:opacity-40"
          >
            Send
          </button>
        </form>
      
        {speaking && (
          <p className="text-teal-400 text-sm mt-3" aria-live="polite">
            NaviVoice is speaking...
          </p>
        )}
        
    </div>
  );
}

export default ChatAssistant;
