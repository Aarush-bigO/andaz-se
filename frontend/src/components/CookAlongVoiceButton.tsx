"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, Send, Volume2, VolumeX, X } from "lucide-react";
import type { RecipeProject } from "@/lib/types";

type TabId = "recipe" | "cues" | "pan-check" | "pantry";

interface CookAlongVoiceButtonProps {
  activeProject: RecipeProject | null;
  onSwitchTab: (tab: TabId) => void;
  onScrollToStudio: () => void;
  onOpenUpload: () => void;
  onNotify: (message: string) => void;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

const QUICK_COMMANDS = [
  "Read Step 1",
  "Next step",
  "Thoda sa?",
  "Check my pan",
  "Open pantry",
];

const PREFERRED_VOICE_NAMES = [
  "google हिन्दी",
  "google english (india)",
  "veena",
  "lekha",
  "rishi",
  "aditi",
  "neerja",
  "prabhat",
  "google uk english female",
  "samantha",
  "moira",
  "karen",
];

function pickBestVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  for (const target of PREFERRED_VOICE_NAMES) {
    const match = voices.find((v) => v.name.toLowerCase().includes(target));
    if (match) return match;
  }

  const enIn = voices.find((v) => v.lang.toLowerCase() === "en-in");
  if (enIn) return enIn;

  const hiIn = voices.find((v) => v.lang.toLowerCase().startsWith("hi"));
  if (hiIn) return hiIn;

  const enNatural = voices.find(
    (v) =>
      v.lang.toLowerCase().startsWith("en") &&
      (v.name.toLowerCase().includes("natural") ||
        v.name.toLowerCase().includes("neural") ||
        v.name.toLowerCase().includes("google") ||
        v.name.toLowerCase().includes("enhanced")),
  );
  if (enNatural) return enNatural;

  return voices.find((v) => v.lang.toLowerCase().startsWith("en")) ?? voices[0];
}

export function CookAlongVoiceButton({
  activeProject,
  onSwitchTab,
  onScrollToStudio,
  onOpenUpload,
  onNotify,
}: CookAlongVoiceButtonProps) {
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [stepCursor, setStepCursor] = useState(0);
  const [typedCmd, setTypedCmd] = useState("");
  const [voiceLabel, setVoiceLabel] = useState("Auto en-IN");
  const [lastHeard, setLastHeard] = useState("");
  const [lastReply, setLastReply] = useState(
    "Namaste! Haath free rakho, main saath-saath guide karunga. Tap Mic or pick a quick command.",
  );
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const selectedVoiceRef = useRef<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    setStepCursor(0);
  }, [activeProject?.id]);

  // Preload best natural voice (Chrome populates getVoices() asynchronously)
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      const best = pickBestVoice(voices);
      selectedVoiceRef.current = best;
      if (best) {
        setVoiceLabel(`${best.name} (${best.lang})`);
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  const speakReply = useCallback(
    (text: string) => {
      if (muted || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        const best = selectedVoiceRef.current ?? pickBestVoice(window.speechSynthesis.getVoices());
        if (best) {
          utter.voice = best;
          utter.lang = best.lang;
        } else {
          utter.lang = "en-IN";
        }
        utter.rate = 0.96;
        utter.pitch = 1.03;
        utter.onstart = () => setSpeaking(true);
        utter.onend = () => setSpeaking(false);
        utter.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(utter);
      } catch {
        setSpeaking(false);
      }
    },
    [muted],
  );

  const handleCommand = useCallback(
    (rawText: string) => {
      const cmd = rawText.trim();
      if (!cmd) return;
      const q = cmd.toLowerCase();
      setLastHeard(cmd);

      const cook = activeProject?.cook_name ?? "Dadi";
      const steps = activeProject?.steps ?? [];
      let reply = "";

      if (q.includes("pan") || q.includes("kadai") || q.includes("check") || q.includes("sahi")) {
        onSwitchTab("pan-check");
        onScrollToStudio();
        reply = `Chalo live pan check khol diya. Ek photo daalo, main ${cook} ke frame se match karke bataunga.`;
      } else if (
        q.includes("pantry") ||
        q.includes("grocery") ||
        q.includes("blinkit") ||
        q.includes("zepto") ||
        q.includes("instamart") ||
        q.includes("cart") ||
        q.includes("sabzi") ||
        q.includes("samaan")
      ) {
        onSwitchTab("pantry");
        onScrollToStudio();
        reply = "Pantry basket khol diya hai. Blinkit, Zepto, aur Instamart ka cheapest split ready hai.";
      } else if (
        q.includes("cue") ||
        q.includes("thoda") ||
        q.includes("andaaz") ||
        q.includes("ask") ||
        q.includes("ghee") ||
        q.includes("kitna")
      ) {
        onSwitchTab("cues");
        onScrollToStudio();
        const firstCue = activeProject?.vague_cues[0];
        if (firstCue) {
          reply = `${cook} ne bola "${firstCue.phrase}". ${firstCue.resolved_meaning}`;
        } else {
          reply = `${cook} ke visual cues khol diye hain.`;
        }
      } else if (q.includes("upload") || q.includes("record") || q.includes("add recipe")) {
        onOpenUpload();
        reply = "Uploader khol diya hai. Apna kitchen video record ya upload karo.";
      } else if (q.includes("next") || q.includes("agla")) {
        onSwitchTab("recipe");
        onScrollToStudio();
        if (steps.length > 0) {
          const nextIdx = (stepCursor + 1) % steps.length;
          setStepCursor(nextIdx);
          const s = steps[nextIdx];
          reply = `Step ${s.step_number}, ${s.title}. ${s.structured_instruction}`;
        } else {
          reply = "Koi recipe select karo, phir main step by step guide karunga.";
        }
      } else if (q.includes("step") || q.includes("read") || q.includes("recipe") || q.includes("shuru")) {
        onSwitchTab("recipe");
        onScrollToStudio();
        const s = steps[0];
        if (s) {
          setStepCursor(0);
          reply = `Chalo shuru karte hain. Step 1, ${s.title}. ${s.structured_instruction}`;
        } else {
          reply = "Visual recipe steps dikha raha hoon.";
        }
      } else if (q.includes("top") || q.includes("home")) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        reply = "Top pe aa gaye.";
      } else {
        reply = `Suna maine "${cmd}". Bolo "Read Step 1", "Next step", "Thoda sa?", ya "Check my pan".`;
      }

      setLastReply(reply);
      onNotify(`Voice Chef: ${reply.slice(0, 68)}${reply.length > 68 ? "..." : ""}`);
      speakReply(reply);
    },
    [activeProject, onNotify, onOpenUpload, onScrollToStudio, onSwitchTab, speakReply, stepCursor],
  );

  function toggleListen() {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setLastReply("Is browser mein live mic supported nahi hai. Quick buttons ya neeche type karo.");
      return;
    }

    try {
      const rec = new SR();
      rec.lang = "en-IN";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      recRef.current = rec;
      setListening(true);

      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript ?? "";
        if (transcript) {
          handleCommand(transcript);
        }
      };
      rec.onerror = () => {
        setListening(false);
        setLastReply("Aawaz clear nahi aayi. Dobara Mic dabao ya command type karo.");
      };
      rec.onend = () => {
        setListening(false);
      };
      rec.start();
    } catch {
      setListening(false);
      setLastReply("Mic permission nahi mili. Quick buttons ya text box use karo.");
    }
  }

  function handleTypedSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!typedCmd.trim()) return;
    handleCommand(typedCmd);
    setTypedCmd("");
  }

  return (
    <div className="voice-concierge-root">
      {open && (
        <aside className="voice-concierge-panel" aria-label="Hands-free cook-along voice concierge">
          <div className="voice-concierge-head">
            <span className="step-badge">
              <Volume2 size={12} aria-hidden="true" />
              {speaking ? "Speaking..." : "Cook-Along Voice"}
            </span>
            <div style={{ display: "inline-flex", gap: "0.25rem", alignItems: "center" }}>
              <button
                type="button"
                className="toast-close"
                onClick={() => {
                  const next = !muted;
                  setMuted(next);
                  if (next && typeof window !== "undefined" && "speechSynthesis" in window) {
                    window.speechSynthesis.cancel();
                    setSpeaking(false);
                  }
                }}
                aria-label={muted ? "Unmute voice replies" : "Mute voice replies"}
                title={muted ? "Unmute" : "Mute"}
              >
                {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </button>
              <button
                type="button"
                className="toast-close"
                onClick={() => setOpen(false)}
                aria-label="Close voice concierge"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="voice-concierge-body">
            {lastHeard && (
              <p className="voice-heard">
                <span>You:</span> &ldquo;{lastHeard}&rdquo;
              </p>
            )}
            <p className="voice-reply">{lastReply}</p>
            <div className="voice-meta-row">
              <span className="hint" style={{ fontSize: "0.68rem" }}>
                Voice: {voiceLabel}
              </span>
              <button
                type="button"
                className="voice-replay-link"
                onClick={() => speakReply(lastReply)}
              >
                Replay
              </button>
            </div>
          </div>

          <div className="voice-quick-row">
            {QUICK_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                className="filter-pill voice-quick-chip"
                onClick={() => handleCommand(cmd)}
              >
                {cmd}
              </button>
            ))}
          </div>

          <form className="voice-type-row" onSubmit={handleTypedSubmit}>
            <input
              type="text"
              value={typedCmd}
              onChange={(e) => setTypedCmd(e.target.value)}
              placeholder='Ask e.g. "kitna ghee?"'
              aria-label="Type a cook-along command"
              className="voice-type-input"
            />
            <button type="submit" className="voice-send-btn" aria-label="Send command">
              <Send size={14} aria-hidden="true" />
            </button>
          </form>

          <button
            type="button"
            className={`btn btn-primary btn-compact ${listening ? "btn-recording" : ""}`}
            style={{ inlineSize: "100%" }}
            onClick={toggleListen}
          >
            {listening ? <MicOff size={15} aria-hidden="true" /> : <Mic size={15} aria-hidden="true" />}
            {listening ? "Listening... Tap to stop" : "Tap to speak (Hinglish / EN)"}
          </button>
        </aside>
      )}

      <button
        type="button"
        className={`voice-fab ${open ? "active" : ""} ${listening ? "listening" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Toggle hands-free Hinglish voice concierge"
      >
        <Mic size={18} aria-hidden="true" />
        <span>Voice Chef</span>
      </button>
    </div>
  );
}
