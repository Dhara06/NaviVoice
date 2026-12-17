import { useEffect, useRef, useState } from "react";

const API = "/api";

const T = {
  "en-IN": {
    tip: "To silence me at any time, say stop.",
    bye: "Netra is off. The microphone and camera are closed. Tap the screen to start again.",
    paused: "Paused. Say Netra when you need me.",
    first: "Please say scan first.",
    welcome: "Hello, I am Netra. I help you understand the space around you. Hold your phone upright, facing forward, and say scan. To ask a question, start with my name, like, Netra, where is the door? You can also say repeat, help, Hindi, pause, or close. To interrupt me, tap the screen.",
    changed: "Language changed to English.",
    offline: "Cannot reach the server. Check your internet, then try again.",
    timeout: "This is taking too long. Please try again.",
    auth: "The service refused access. Please ask someone to check the app settings.",
    server: "The server had a problem. Please try again.",
    mic: "I cannot use the microphone. Allow microphone permission, then try again.",
    hold: "Hold still.",
    working: "Scanning. Please wait.",
    busy: "Still working. Press stop to cancel.",
    dark: "It is too dark. Turn towards a light and try again.",
    ready: "Say scan, or say Netra and your question.",
    listening: "Listening",
    noHear: "I did not hear you. Tap and try again.",
    noScan: "Nothing to repeat yet.",
    help: "Say scan, repeat, Hindi, new session, pause, or close. For a question, say Netra first.",
    cleared: "New session started.",
    camera: "I cannot open the camera. Allow camera permission, then tap again.",
    fail: "Something went wrong. Check your connection and try again.",
    noMic: "Voice input is not supported in this browser. You can still scan.",
    stopped: "Stopped.",
  },
  "hi-IN": {
    tip: "मुझे कभी भी चुप करने के लिए रुको कहें।",
    bye: "नेत्रा बंद है। माइक और कैमरा बंद हैं। दोबारा शुरू करने के लिए स्क्रीन दबाएँ।",
    paused: "मैं ठहर गई हूँ। ज़रूरत हो तो नेत्रा कहें।",
    first: "पहले स्कैन कहें।",
    welcome: "नमस्ते, मैं नेत्रा हूँ। मैं आसपास की जगह समझने में मदद करती हूँ। फ़ोन सामने की ओर सीधा पकड़ें और स्कैन कहें। सवाल पूछने के लिए पहले मेरा नाम लें, जैसे, नेत्रा, दरवाज़ा कहाँ है? आप दोबारा, मदद, इंग्लिश ठहरो या बंद करो भी कह सकते हैं। मुझे रोकने के लिए स्क्रीन दबाएँ।",
    changed: "भाषा हिन्दी कर दी गई है।",
    offline: "सर्वर से संपर्क नहीं हो रहा। इंटरनेट जाँचकर फिर कोशिश करें।",
    timeout: "बहुत समय लग रहा है। फिर कोशिश करें।",
    auth: "सेवा ने अनुमति नहीं दी। किसी से ऐप की सेटिंग जाँचने को कहें।",
    server: "सर्वर में समस्या है। फिर कोशिश करें।",
    mic: "माइक नहीं चल रहा। माइक की अनुमति देकर फिर कोशिश करें।",
    hold: "स्थिर रहें।",
    working: "स्कैन हो रहा है। कृपया रुकें।",
    busy: "अभी काम चल रहा है। रद्द करने के लिए स्टॉप दबाएँ।",
    dark: "बहुत अंधेरा है। रोशनी की ओर मुड़कर फिर कोशिश करें।",
    ready: "स्कैन या देखो कहें, या नेत्रा कहकर सवाल पूछें।",
    listening: "सुन रहा हूँ",
    noHear: "सुनाई नहीं दिया। बटन दबाकर फिर बोलें।",
    noScan: "दोहराने के लिए अभी कुछ नहीं है।",
    help: "स्कैन, दोबारा, इंग्लिश, नया सत्र ठहरो या बंद करो कहें। सवाल से पहले नेत्रा कहें।",
    cleared: "नया सत्र शुरू हुआ।",
    camera: "कैमरा नहीं खुल रहा। अनुमति दें और फिर दबाएँ।",
    fail: "कुछ गड़बड़ हुई। कनेक्शन जाँचकर फिर कोशिश करें।",
    noMic: "इस ब्राउज़र में आवाज़ इनपुट उपलब्ध नहीं है। आप स्कैन कर सकते हैं।",
    stopped: "रोक दिया।",
  },
};

// Browsers do not report gender, so female voices are picked by name, best first
const FEMALE = {
  en: ["neerja", "heera", "veena", "isha", "samantha", "karen", "moira", "tessa", "zira", "female"],
  hi: ["swara", "kalpana", "lekha", "google हिन्दी", "female"],
};

function femaleVoice(lang) {
  const code = lang.slice(0, 2);
  const voices = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.startsWith(code));
  for (const name of FEMALE[code]) {
    const match = voices.find((v) => new RegExp(`(^|[^a-z])${name}`, "i").test(v.name));
    if (match) return match;
  }
  return null;
}

export default function CameraCapture() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const audioRef = useRef(null);
  const recRef = useRef(null);
  const abortRef = useRef(null);
  const runRef = useRef(0); // changes on Stop, so old tasks go quiet
  const busyRef = useRef(false);
  const scansRef = useRef([]);
  const historyRef = useRef([]);
  const lastRef = useRef("");

  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem("nv-lang") === "hi-IN" ? "hi-IN" : "en-IN";
    } catch {
      return "en-IN";
    }
  });
  const langRef = useRef(lang);
  const speechRef = useRef(0);
  const directRef = useRef(false); // set by a tap: next words need no name
  const pausedRef = useRef(false);
  const heardRef = useRef(null);
  const sayingRef = useRef(""); // what Netra is saying right now
  const bargeRef = useRef(null);
  const micOffRef = useRef(false); // stops repeated mic errors
  const [speaking, setSpeaking] = useState(false);
  const [status, setStatus] = useState("");
  const [started, setStarted] = useState(false);
  const [mode, setMode] = useState("idle"); // idle | busy | listening
  const t = T[lang];

  const speak = (text) =>
    new Promise((resolve) => {
      setStatus(text);
      sayingRef.current = text.toLowerCase();
      if (!window.speechSynthesis) return resolve();
      const ticket = ++speechRef.current;
      setSpeaking(true); // microphone closes so Netra does not hear herself
      window.speechSynthesis.cancel();
      setTimeout(() => {
        if (ticket !== speechRef.current) return resolve();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = langRef.current;
        const voice = femaleVoice(langRef.current);
        if (voice) u.voice = voice;
        const began = Date.now();
        const done = () => {
          clearInterval(check);
          if (ticket === speechRef.current) {
            sayingRef.current = "";
            setSpeaking(false);
          }
          resolve();
        };
        // Some phones never fire onend, so also poll
        const check = setInterval(() => {
          if (Date.now() - began > 3000 && !window.speechSynthesis.speaking) done();
        }, 500);
        u.onend = u.onerror = done;
        window.speechSynthesis.speak(u);
      }, 150);
    });

  // Low tone first, so an error is noticed even if speech fails
  const fail = (key) => {
    beep(220);
    return speak(T[langRef.current][key]);
  };

  const changeLanguage = (code) => {
    langRef.current = code;
    setLang(code);
    try {
      localStorage.setItem("nv-lang", code);
    } catch {}
    return speak(T[code].changed);
  };

  const beep = (freq = 660) => {
    const ctx = audioRef.current;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.frequency.value = freq;
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
    navigator.vibrate?.(60);
  };

  const start = async () => {
    audioRef.current ||= new AudioContext();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setStarted(true);
      const welcome = speak(t.welcome);
      const ticket = speechRef.current;
      welcome.then(() => ticket === speechRef.current && speak(t.tip));
    } catch {
      fail("camera");
    }
  };

  const post = async (path, options) => {
    abortRef.current = new AbortController();
    const timer = setTimeout(() => abortRef.current.abort(), 30000);
    try {
      const res = await fetch(API + path, {
        method: "POST",
        signal: abortRef.current.signal,
        ...options,
      });
      if (!res.ok) throw Object.assign(new Error("Request failed"), { status: res.status });
      return await res.json();
    } catch (err) {
      if (err instanceof TypeError) err.network = true;
      throw err;
    } finally {
      clearTimeout(timer);
    }
  };

  const chat = (question) =>
    post("/chat", {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        analysis: {
          current_scan: scansRef.current.at(-1).analysis,
          previous_scans: scansRef.current,
        },
        conversation_history: historyRef.current,
        language: lang === "hi-IN" ? "Hindi" : "English",
      }),
    });

  // Runs one task at a time and reports failures aloud
  const run = async (task) => {
    if (busyRef.current) return speak(t.busy);
    const id = ++runRef.current;
    const live = () => id === runRef.current;
    busyRef.current = true;
    setMode("busy");
    try {
      await task(live);
    } catch (err) {
      console.error(err);
      if (!live()) return;
      if (!navigator.onLine || err.network) fail("offline");
      else if (err.name === "AbortError") fail("timeout");
      else if (err.status === 401 || err.status === 403) fail("auth");
      else fail(err.status ? "server" : "fail");
    } finally {
      if (live()) {
        busyRef.current = false;
        setMode("idle");
      }
    }
  };

  const scan = () =>
    run(async (live) => {
      await speak(t.hold);
      if (!live()) return;

      const video = videoRef.current;
      if (!video.videoWidth || streamRef.current?.getTracks()[0].readyState !== "live") {
        setStarted(false);
        return fail("camera");
      }
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0);

      // Reject very dark frames before sending them
      const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let sum = 0;
      for (let i = 0; i < px.length; i += 400) sum += px[i] + px[i + 1] + px[i + 2];
      if (sum / (px.length / 400) / 3 < 35) return fail("dark");

      beep(880);
      speak(t.working);
      const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.85));
      const form = new FormData();
      form.append("file", blob, "washroom.jpg");
      const { analysis } = await post("/analyze", { body: form });
      if (!live()) return;

      scansRef.current.push({
        scanNumber: scansRef.current.length + 1,
        timestamp: new Date().toISOString(),
        analysis,
      });

      // Hazards first. Hindi goes through /chat so it is translated.
      const answer =
        lang === "hi-IN"
          ? (await chat("संभावित खतरे पहले बताएँ, फिर आसपास का छोटा वर्णन करें।")).answer
          : [
              ...analysis.possible_hazards.map(
                (h) => `Caution: ${h.description}, ${h.relative_position}.`
              ),
              analysis.environment_summary,
              ...analysis.landmarks
                .slice(0, 3)
                .map((l) => `${l.name}, ${l.relative_position}.`),
            ].join(" ");
      if (!live()) return;
      lastRef.current = answer;
      beep();
      speak(`${answer} ${t.ready}`);
    });

  const ask = (question) =>
    run(async (live) => {
      setStatus(question);
      const { answer } = await chat(question);
      if (!live()) return;
      historyRef.current.push(
        { role: "user", content: question },
        { role: "assistant", content: answer }
      );
      lastRef.current = answer;
      speak(answer);
    });

  const stop = () => {
    runRef.current++;
    busyRef.current = false;
    abortRef.current?.abort();
    recRef.current?.abort();
    setMode("idle");
    speak(t.stopped);
  };

  const repeat = () => speak(lastRef.current || t.noScan);

  // Turns everything off: mic, camera, requests and speech
  const shutdown = (announce = true) => {
    runRef.current++;
    busyRef.current = false;
    abortRef.current?.abort();
    recRef.current?.abort();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    scansRef.current = [];
    historyRef.current = [];
    lastRef.current = "";
    pausedRef.current = directRef.current = micOffRef.current = false;
    setStarted(false);
    setMode("idle");
    if (announce) return speak(T[langRef.current].bye);
    speechRef.current++;
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  };
  const shutdownRef = useRef(shutdown);
  shutdownRef.current = shutdown;

  // Close automatically when the user leaves the app or locks the phone
  useEffect(() => {
    const onHide = () => document.hidden && shutdownRef.current(false);
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  const handleSpeech = (text) => {
    let said = text.toLowerCase().trim().replace(/[.?!।,]/g, "");
    const wake = /(netra|neetra|nethra|नेत्रा|नेत्र)/;
    const named = wake.test(said);
    const direct = named || directRef.current;
    if (pausedRef.current && !direct) return;
    pausedRef.current = false;
    directRef.current = false;
    said = said.replace(wake, "").replace(/^\s*(hey|hello|हे)\s+/, "").trim();
    if (!said) {
      directRef.current = true;
      return beep();
    }
    const words = said.split(/\s+/);
    const has = (...list) => words.length <= 4 && list.some((w) => said.includes(w));
    if (["close", "close app","close the app", "exit", "goodbye", "good bye", "बंद करो", "बंद करें"].includes(said))
      return shutdown();
    if (
      has("scan", "capture", "स्कैन", "स्कॅन", "स्केन") ||
      ["देखो", "देखिए"].includes(said)
    )
      return scan();
    if (has("repeat", "दोबारा")) return repeat();
    if (has("pause", "stop listening", "ठहरो")) {
      pausedRef.current = true;
      return speak(T[langRef.current].paused);
    }
    if (has("stop", "रुको", "स्टॉप")) return stop();
    if (has("help", "मदद")) return speak(t.help);
    if (has("hindi", "हिंदी", "हिन्दी")) return changeLanguage("hi-IN");
    if (has("english", "इंग्लिश", "अंग्रेज़ी", "अंग्रेजी")) return changeLanguage("en-IN");
    if (has("new session", "नया सत्र")) {
      scansRef.current = [];
      historyRef.current = [];
      lastRef.current = "";
      return speak(t.cleared);
    }
    if (!direct) return; // ignore other people talking
    return scansRef.current.length ? ask(said) : speak(t.first);
  };
  heardRef.current = handleSpeech;

  // Words accepted while Netra is talking or working
  bargeRef.current = (heard) => {
    const said = (list) =>
      list.some((w) => heard.includes(w) && !sayingRef.current.includes(w));
    if (said(["close", "बंद करो"])) {
      sayingRef.current = "";
      shutdown();
      return true;
    }
    if (!said(["stop", "quiet", "स्टॉप", "रुको", "चुप"])) return false;
    runRef.current++;
    busyRef.current = false;
    abortRef.current?.abort();
    speechRef.current++;
    window.speechSynthesis?.cancel();
    sayingRef.current = "";
    setSpeaking(false);
    setMode("idle");
    beep();
    return true;
  };

  // Keeps the microphone open whenever Netra is not talking or working
  useEffect(() => {
    if (!started || micOffRef.current) return;
    const talking = speaking || mode === "busy";
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      micOffRef.current = true;
      fail("noMic");
      return;
    }
    let active = true;
    let timer;
    const open = () => {
      const rec = new SR();
      recRef.current = rec;
      rec.lang = lang;
      let delay = 400;
      rec.continuous = talking;
      rec.interimResults = true;
      let last = "";
      let wait;
      // iPhone may never mark a short word as final, so send it after a pause
      const send = () => {
        clearTimeout(wait);
        if (!active || !last) return;
        const text = last;
        last = "";
        heardRef.current(text);
        rec.abort();
      };
      let used = false;
      rec.onresult = (e) => {
        if (!talking) {
          last = Array.from(e.results, (r) => r[0].transcript).join(" ").trim();
          setStatus(last);
          clearTimeout(wait);
          if (e.results[e.results.length - 1].isFinal) send();
          else wait = setTimeout(send, 1200);
          return;
        }
        const heard = Array.from(e.results, (r) => r[0].transcript)
          .join(" ")
          .toLowerCase();
        if (!used && bargeRef.current(heard)) {
          used = true;
          rec.abort();
        }
      };
      rec.onerror = (e) => {
        if (["not-allowed", "service-not-allowed", "audio-capture"].includes(e.error)) {
          active = false;
          micOffRef.current = true;
          fail("mic");
        } else if (e.error === "network") delay = 8000;
        if (e.error === "network" && active) beep(220);
      };
      rec.onend = () => {
        if (!talking) send();
        if (active) timer = setTimeout(open, delay);
      };
      try {
        rec.start();
      } catch {
        timer = setTimeout(open, 1000);
      }
    };
    timer = setTimeout(open, 300);
    return () => {
      active = false;
      clearTimeout(timer);
      recRef.current?.abort();
    };
  }, [started, speaking, mode, lang]);

  const mainTap = () => {
    if (!started) {
      window.speechSynthesis?.speak(new SpeechSynthesisUtterance(" "));
      return start();
    }
    if (mode === "busy") return speak(t.busy);
    speechRef.current++;
    window.speechSynthesis?.cancel();
    setSpeaking(false);
    micOffRef.current = false; // a tap retries the microphone
    pausedRef.current = false;
    directRef.current = true;
    beep();
    setStatus(t.listening);
  };

  useEffect(
    () => () => {
      runRef.current++;
      recRef.current?.abort();
      window.speechSynthesis?.cancel();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    },
    []
  );

  const label = !started
    ? "Tap to start Netra"
    : mode === "busy"
      ? "Working"
      : speaking
        ? "Tap to interrupt"
        : "Netra is listening";

  return (
    <div className="nv">
      <header>
        <h1>NaviVoice</h1>
        <select
          aria-label="Voice language"
          value={lang}
          onChange={(e) => changeLanguage(e.target.value)}
        >
          <option value="en-IN">English</option>
          <option value="hi-IN">हिन्दी</option>
        </select>
      </header>

      <video ref={videoRef} playsInline muted aria-hidden="true" />
      <p className="nv-status">{status}</p>

      <button className={`nv-main ${mode === "busy" ? "busy" : started && !speaking ? "listening" : ""}`} onClick={mainTap}>
        {label}
      </button>

      <nav>
        <button onClick={scan} disabled={!started}>Scan</button>
        <button onClick={repeat}>Repeat</button>
        <button className="nv-stop" onClick={stop}>Stop</button>
        <button style={{ gridColumn: "1 / -1" }} onClick={() => shutdown()}>
          Close Netra
        </button>
      </nav>
    </div>
  );
}
