"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Mic, Square, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Message {
    id: string;
    text: string;
    isNuance: boolean;
}

export function LiveDecoder() {
    const t = useTranslations("live");
    const [isListening, setIsListening] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);

    const wsRef = useRef<WebSocket | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const workletNodeRef = useRef<AudioWorkletNode | null>(null);
    const setupCompleteRef = useRef(false);
    const transcriptionBufferRef = useRef("");

    const connectToGemini = async () => {
        try {
            setIsLoading(true);
            setError(null);

            // Fetch API key securely from local route
            const res = await fetch("/api/live-key");
            const data = await res.json();
            if (!data.apiKey) throw new Error("API Key not found");

            const url = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${data.apiKey}`;
            const ws = new WebSocket(url);
            wsRef.current = ws;

            ws.onopen = () => {
                console.log("[LiveDecoder] WebSocket connected, sending setup...");
                // Send setup message — wait for setupComplete before sending audio
                ws.send(JSON.stringify({
                    setup: {
                        model: "models/gemini-2.5-flash-native-audio-latest",
                        generationConfig: {
                            responseModalities: ["AUDIO"]
                        },
                        outputAudioTranscription: {},
                        systemInstruction: {
                            parts: [{
                                text: "You are an AI decoding Korean culture in real-time for a foreigner. Listen to the Korean audio. When you detect idioms, cultural metaphors, 'nunchi' (nuance), or high-context expressions, start your response with 'Cultural note:' and briefly explain the cultural meaning for foreigners in English. If nothing culturally significant, just provide a brief English translation of what was said. Keep responses concise."
                            }]
                        }
                    }
                }));
            };

            ws.onmessage = (event) => {
                try {
                    // parse the response blob/text
                    if (event.data instanceof Blob) {
                        const reader = new FileReader();
                        reader.onload = () => {
                            handleServerMessage(reader.result as string);
                        };
                        reader.readAsText(event.data);
                    } else {
                        handleServerMessage(event.data);
                    }
                } catch (e) {
                    console.error("Error parsing Gemini message", e);
                }
            };

            ws.onerror = () => {
                setError("WebSocket error connecting to Gemini Live API");
                stopListening();
            };

            ws.onclose = () => {
                stopListening();
            };

        } catch (e) {
            console.error(e);
            setError("Failed to start Live Decoder.");
            setIsLoading(false);
        }
    };

    const handleServerMessage = (dataString: string) => {
        try {
            const parsed = JSON.parse(dataString);

            // Server confirms setup is done — now safe to start audio
            if (parsed.setupComplete) {
                console.log("[LiveDecoder] Setup complete, starting audio capture...");
                setupCompleteRef.current = true;
                startAudioCapture();
                return;
            }

            // Accumulate output transcription chunks (the model's spoken response as text)
            if (parsed.serverContent?.outputTranscription?.text) {
                transcriptionBufferRef.current += parsed.serverContent.outputTranscription.text;
            }

            // On turn complete, flush the accumulated transcription as a message
            if (parsed.serverContent?.turnComplete) {
                console.log("[LiveDecoder] Turn complete");
                const text = transcriptionBufferRef.current.trim();
                if (text) {
                    const isNuance = /^cultural\s*note\s*:/i.test(text);
                    const displayText = isNuance
                        ? text.replace(/^cultural\s*note\s*:\s*/i, "")
                        : text;
                    console.log("[LiveDecoder] Transcription:", text);
                    setMessages(prev => [...prev, {
                        id: Math.random().toString(36).substr(2, 9),
                        text: displayText,
                        isNuance
                    }]);
                }
                transcriptionBufferRef.current = "";
            }

            // Log model thinking text for debugging (native audio models emit reasoning here)
            if (parsed.serverContent?.modelTurn?.parts) {
                for (const part of parsed.serverContent.modelTurn.parts) {
                    if (part.text) {
                        console.log("[LiveDecoder] Model thinking:", part.text.substring(0, 200));
                    }
                }
            }
        } catch (e) {
            console.error("[LiveDecoder] Error parsing server message:", e);
        }
    };

    const startAudioCapture = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    channelCount: 1,
                    sampleRate: 16000,
                }
            });
            streamRef.current = stream;

            const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
                sampleRate: 16000
            });
            audioContextRef.current = audioContext;

            await audioContext.audioWorklet.addModule('/worklets/pcm16-audio-processor.js');

            const source = audioContext.createMediaStreamSource(stream);
            const workletNode = new AudioWorkletNode(audioContext, "pcm16-audio-processor");
            workletNodeRef.current = workletNode;

            workletNode.port.onmessage = (event) => {
                if (wsRef.current?.readyState === WebSocket.OPEN && setupCompleteRef.current) {
                    const base64 = event.data.base64;
                    wsRef.current.send(JSON.stringify({
                        realtimeInput: {
                            audio: {
                                mimeType: "audio/pcm;rate=16000",
                                data: base64
                            }
                        }
                    }));
                }
            };

            source.connect(workletNode);
            workletNode.connect(audioContext.destination);

            setIsListening(true);
            setIsLoading(false);
        } catch (e) {
            console.error(e);
            setError("Microphone access denied or error accessing audio");
            stopListening();
        }
    };

    const stopListening = () => {
        try { workletNodeRef.current?.disconnect(); } catch (e) { console.error("[LiveDecoder] worklet disconnect error:", e); }
        workletNodeRef.current = null;

        try { audioContextRef.current?.close(); } catch (e) { console.error("[LiveDecoder] audioContext close error:", e); }
        audioContextRef.current = null;

        try { streamRef.current?.getTracks().forEach(track => track.stop()); } catch (e) { console.error("[LiveDecoder] stream stop error:", e); }
        streamRef.current = null;

        try { wsRef.current?.close(); } catch (e) { console.error("[LiveDecoder] ws close error:", e); }
        wsRef.current = null;

        setupCompleteRef.current = false;
        transcriptionBufferRef.current = "";
        setIsListening(false);
        setIsLoading(false);
    };

    const toggleListen = () => {
        if (isListening) {
            stopListening();
        } else {
            setMessages([]);
            connectToGemini();
        }
    };

    useEffect(() => {
        return () => stopListening();
    }, []);

    return (
        <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-6">

            {error && (
                <div className="bg-destructive/10 text-destructive w-full p-4 rounded-lg flex items-center gap-3">
                    <AlertCircle className="w-5 h-5" />
                    <p>{error}</p>
                </div>
            )}

            <div className="relative w-32 h-32 flex items-center justify-center">
                {isListening && (
                    <div className="absolute inset-0 rounded-full animate-ping bg-primary/20 pointer-events-none" />
                )}
                <Button
                    onClick={toggleListen}
                    disabled={isLoading}
                    className={`w-24 h-24 rounded-full flex flex-col items-center justify-center gap-2 transition-all ${isListening
                        ? "bg-destructive hover:bg-destructive/90 text-destructive-foreground shadow-[0_0_30px_rgba(239,68,68,0.5)]"
                        : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_30px_rgba(236,72,153,0.3)]"
                        }`}
                >
                    {isLoading ? (
                        <Loader2 className="w-8 h-8 animate-spin" />
                    ) : isListening ? (
                        <Square className="w-8 h-8 fill-current" />
                    ) : (
                        <Mic className="w-10 h-10" />
                    )}
                </Button>
            </div>

            <p className="font-medium text-lg text-muted-foreground">
                {isLoading ? t("loading", { fallback: "Connecting..." }) : isListening ? t("listening") : t("start")}
            </p>

            <div className="w-full mt-8 flex flex-col gap-4">
                {messages.map((msg, i) => (
                    <div
                        key={msg.id + i}
                        className={`p-4 rounded-xl shadow-sm border ${msg.isNuance
                            ? "bg-primary/5 border-primary/20"
                            : "bg-card border-border"
                            } animate-in fade-in slide-in-from-bottom-4`}
                    >
                        {msg.isNuance && (
                            <span className="inline-block px-2 py-1 mb-2 text-xs font-semibold bg-primary text-primary-foreground rounded-full">
                                💡 Cultural Nuance
                            </span>
                        )}
                        <p className="text-foreground leading-relaxed">{msg.text}</p>
                    </div>
                ))}
                {messages.length === 0 && !isListening && (
                    <div className="text-center text-muted-foreground p-8 border border-dashed rounded-xl">
                        Click the button to start decoding Korean conversations in real-time.
                    </div>
                )}
            </div>

        </div>
    );
}
