"use client";

import { useRef, useState } from "react";
import { Mic, Square } from "lucide-react";

interface VoiceRecorderButtonProps {
  onRecorded: (blob: Blob) => Promise<void> | void;
  disabled?: boolean;
  label?: string;
}

export function VoiceRecorderButton({
  onRecorded,
  disabled = false,
  label = "Record voice note",
}: VoiceRecorderButtonProps) {
  const [recording, setRecording] = useState(false);
  const [micError, setMicError] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  async function toggleRecording() {
    setMicError("");
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError("Microphone recording is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size > 0) {
          await onRecorded(blob);
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setMicError("Mic permission was denied or no microphone was found.");
    }
  }

  return (
    <div style={{ display: "grid", gap: "0.35rem" }}>
      <button
        type="button"
        className={`btn ${recording ? "btn-recording" : ""}`}
        onClick={toggleRecording}
        disabled={disabled}
      >
        {recording ? <Square size={15} aria-hidden="true" /> : <Mic size={15} aria-hidden="true" />}
        {recording ? "Stop & Save Voice Note" : label}
      </button>
      {micError && <span className="hint" style={{ color: "#f29b9b" }}>{micError}</span>}
    </div>
  );
}
