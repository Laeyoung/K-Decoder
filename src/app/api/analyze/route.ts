import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { ai, GEMINI_MODEL } from "@/lib/gemini";
import { parseKakaoChat, identifySpeakers, countUniqueSpeakers } from "@/lib/kakao-parser";
import { extractStatistics } from "@/lib/chat-statistics";
import { buildPrompt } from "@/lib/prompt-builder";
import { validateAnalysisRequest } from "@/lib/validators";
import type { AnalysisResult } from "@/types";

/**
 * Extract JSON from AI response text that may be wrapped in markdown code blocks.
 */
function extractJson(text: string): string {
  let cleaned = text.trim();
  // Strip markdown code block wrappers (```json ... ``` or ``` ... ```)
  const codeBlockMatch = cleaned.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/);
  if (codeBlockMatch) {
    cleaned = codeBlockMatch[1].trim();
  }
  return cleaned;
}

// Simple in-memory rate limiter (per IP, resets on server restart)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 10; // requests
const RATE_LIMIT_WINDOW_MS = 60_000; // per 1 minute

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }

  entry.count++;
  return entry.count > RATE_LIMIT_MAX;
}

export async function POST(request: NextRequest) {
  // Rate limiting
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { errorCode: "RATE_LIMITED" },
      { status: 429 },
    );
  }

  try {
    const body = await request.json();

    // Validate input
    const validation = validateAnalysisRequest(body);
    if (!validation.valid) {
      return NextResponse.json({ errorCode: "VALIDATION_FAILED" }, { status: 400 });
    }
    const data = validation.data;

    // Parse chat log
    const { messages, errors } = parseKakaoChat(data.chatLog);
    if (messages.length === 0) {
      return NextResponse.json(
        { errorCode: "PARSE_FAILED" },
        { status: 400 },
      );
    }

    // Extract statistics
    const totalSpeakers = countUniqueSpeakers(messages);
    const speakers = identifySpeakers(messages);
    const stats = extractStatistics(messages, speakers);

    // Build prompt and call Gemini
    const prompt = buildPrompt(data, stats, messages);

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            contextAnalysis: { type: Type.STRING },
            misunderstandingAnalysis: { type: Type.STRING },
            culturalInsights: { type: Type.STRING },
            communicationPattern: { type: Type.STRING },
            advice: { type: Type.STRING },
          },
          required: [
            "summary",
            "contextAnalysis",
            "misunderstandingAnalysis",
            "culturalInsights",
            "communicationPattern",
            "advice",
          ],
        },
        temperature: 0.7,
        maxOutputTokens: 4096,
      },
    });

    const text = response.text;
    if (!text) {
      return NextResponse.json(
        { errorCode: "AI_EMPTY_RESPONSE" },
        { status: 502 },
      );
    }

    // Parse and validate JSON response
    let result: AnalysisResult;
    try {
      result = JSON.parse(extractJson(text));
    } catch {
      return NextResponse.json(
        { errorCode: "AI_PARSE_FAILED" },
        { status: 502 },
      );
    }

    // Verify all expected fields exist
    const requiredFields: (keyof AnalysisResult)[] = [
      "summary",
      "contextAnalysis",
      "misunderstandingAnalysis",
      "culturalInsights",
      "communicationPattern",
      "advice",
    ];
    for (const field of requiredFields) {
      if (typeof result[field] !== "string") {
        return NextResponse.json(
          { errorCode: "AI_INCOMPLETE" },
          { status: 502 },
        );
      }
    }

    // Add group chat warning if more than 2 speakers detected
    if (totalSpeakers > 2) {
      result.warning = `group_chat_warning:${totalSpeakers}`;
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Analysis error:", error);

    // Return generic messages to avoid leaking internals
    if (error instanceof Error) {
      const msg = error.message;
      if (msg.includes("429") || msg.includes("quota")) {
        return NextResponse.json(
          { errorCode: "API_RATE_LIMIT" },
          { status: 429 },
        );
      }
    }

    return NextResponse.json(
      { errorCode: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}
