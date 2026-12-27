import { isAsrModelReady } from "./asr-model";
import { FaceclawVoiceControlBridge, voiceControlBridge, type PushToTalkOptions } from "./voice-control";
import { voiceActivity } from "../ui/shell/voice-activity";

export type ReplyEvent =
  | { kind: "listening"; text: string; input?: string }
  | { kind: "partial" | "final" | "error"; text: string }
  | { kind: "finishing" | "switching" };
export type ReplyMic = { finish(): void; cancel(): void };
type Notify = (event: ReplyEvent) => void;
const MIC_OWNER = "notification-reply";
const START_TIMEOUT_MS = 45_000;
const MAX_TAKE_MS = 90_000;
const STOP_TIMEOUT_MS = 12_000;

/**
 * A private bridge per take. Nothing subscribes to the assistant's transcript or
 * shares its cloud client, raw audio taps, recording destination or auto-send.
 */
export class ReplyDictation {
  private interrupt: (() => void) | null = null;
  get busy(): boolean { return this.interrupt !== null; }

  abort(): void { this.interrupt?.(); }

  start(options: PushToTalkOptions, notify: Notify): ReplyMic | string {
    if (!global.isAndroid) return "Requires Android";
    if (this.busy || voiceActivity.isActive() || voiceControlBridge.isCaptureHeld()) return "Microphone busy";
    const provider = options.provider;
    if (provider !== "onboard" && provider !== "onboard-whisper") return "Choose an on-device provider in Settings > Voice";
    const whisper = provider === "onboard-whisper";
    const model = whisper ? "Whisper" : "Moonshine";
    if (!isAsrModelReady(whisper ? "whisper-base-en" : "moonshine")) return `Download ${model} in Settings > Voice`;

    const bridge = new FaceclawVoiceControlBridge();
    let stopping = false;
    let canceled = false;
    let finalText = "";
    let failure = "";
    let timer: ReturnType<typeof setTimeout> | undefined;
    let started = false;
    const offTranscript = bridge.onTranscript(({ text, isFinal }) => {
      if (canceled) return;
      // Native finals replace the whole utterance. Never promote a live preview.
      if (isFinal && stopping) finalText = text.trim();
      else if (!isFinal && !stopping) notify({ kind: "partial", text });
    });
    let lastInput: string | undefined;
    const offStatus = bridge.onStatus(({ status, listening, input }) => {
      if (canceled) return;
      if (listening && !stopping) {
        if (!started) {
          // One deadline for the whole take, including a mid-take handoff.
          started = true;
          clearTimeout(timer);
          timer = setTimeout(() => finish(), MAX_TAKE_MS);
        } else if (lastInput === input) return;
        lastInput = input;
        notify({ kind: "listening", text: model, ...(input ? { input } : {}) });
      } else if (started && !stopping && status === "Switching to G2...") {
        notify({ kind: "switching" });
      } else if (status.startsWith("Ignored")) failure = "Voice did not match";
      else if (/failed|could not|needs an active|not downloaded/i.test(status)) failure = "Voice input unavailable";
    });
    const release = () => {
      if (this.interrupt !== interrupt) return;
      clearTimeout(timer);
      offTranscript();
      offStatus();
      this.interrupt = null;
      voiceActivity.setActive(false, MIC_OWNER);
    };
    const stop = () => {
      if (stopping) return;
      stopping = true;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!canceled) notify({ kind: "error", text: "Transcription timed out" });
        canceled = true;
        release();
      }, STOP_TIMEOUT_MS);
      try {
        void bridge.stopPushToTalk();
      } catch {
        failure = "Microphone stop failed";
        bridge.stop();
      }
    };
    // A tap and the recording limit can race. Only the first one requests
    // final transcription. Cancellation can still suppress the pending result.
    const finish = () => {
      if (!started || stopping || canceled || this.interrupt !== interrupt) return;
      stop();
      notify({ kind: "finishing" });
    };
    const cancel = () => {
      canceled = true;
      finalText = "";
      stop();
    };
    const interrupt = () => {
      if (canceled) return;
      cancel();
      notify({ kind: "error", text: "Recording interrupted" });
    };
    this.interrupt = interrupt;
    voiceActivity.setActive(true, MIC_OWNER);
    timer = setTimeout(() => {
      if (started || stopping) return;
      cancel();
      notify({ kind: "error", text: "Microphone start timed out" });
    }, START_TIMEOUT_MS);
    try {
      bridge.startPushToTalk({
        communicator: options.communicator, usePhoneMic: options.usePhoneMic,
        microphone: options.microphone,
        provider, elevenLabsApiKey: "", openAiApiKey: "", sonioxApiKey: "",
        speakerVerification: options.speakerVerification,
        noiseSuppression: options.noiseSuppression, beamFilter: options.beamFilter,
      });
    } catch {
      canceled = true;
      try { bridge.stop(); } finally { release(); }
      return "Cannot start microphone";
    }
    // onStopped is posted after the final transcript, even on native startup failure.
    void bridge.nativeCompletion().then(() => {
      if (this.interrupt !== interrupt) return;
      release();
      if (canceled) return;
      if (!stopping || failure || !finalText) {
        notify({ kind: "error", text: failure || (stopping ? "No speech detected" : "Recording interrupted") });
      } else {
        notify({ kind: "final", text: finalText });
      }
    });
    return { finish, cancel };
  }
}
