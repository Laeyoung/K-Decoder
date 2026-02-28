import type {
  AnalysisRequest,
  ChatStatistics,
  ParsedMessage,
} from "@/types";
import { COUNTRIES } from "./countries";

function getCountryName(code: string, locale: string): string {
  const country = COUNTRIES.find((c) => c.value === code);
  if (!country) return code;
  return locale === "ko" ? country.labelKo : country.labelEn;
}

function formatProfile(
  label: string,
  profile: AnalysisRequest["userProfile"],
  locale: string,
): string {
  const role = profile.role === "korean" ? "Korean" : "Foreigner";
  const country =
    profile.role === "foreigner" && profile.country
      ? `, Country: ${getCountryName(profile.country, locale)}`
      : "";
  return `${label}: ${role}${country}`;
}

function formatStatistics(stats: ChatStatistics): string {
  const lines = [
    `Total messages: ${stats.totalMessages}`,
    `Conversation span: ${stats.conversationDays} days`,
    `Average messages/day: ${stats.averageMessagesPerDay}`,
  ];

  if (stats.firstMessageDate && stats.lastMessageDate) {
    lines.push(
      `Period: ${stats.firstMessageDate.toISOString().split("T")[0]} ~ ${stats.lastMessageDate.toISOString().split("T")[0]}`,
    );
  }

  // Peak hours
  const peakHours = Object.entries(stats.timeDistribution)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([h, c]) => `${h}:00 (${c} msgs)`)
    .join(", ");
  lines.push(`Peak hours: ${peakHours}`);

  for (const speaker of stats.speakers) {
    lines.push("");
    lines.push(`[${speaker.name}]`);
    lines.push(`  Messages: ${speaker.messageCount}`);
    lines.push(`  Avg message length: ${speaker.averageMessageLength} chars`);
    lines.push(`  Emoticons: ${speaker.emoticonCount}`);
    lines.push(`  Photos: ${speaker.photoCount}`);
    lines.push(`  Conversation initiations: ${speaker.conversationInitiations}`);
    if (speaker.averageReplyTimeMinutes !== null) {
      lines.push(
        `  Avg reply time: ${speaker.averageReplyTimeMinutes} minutes`,
      );
    }
  }

  return lines.join("\n");
}

/**
 * Extract representative excerpts from the chat:
 * - first 15 messages, last 15 messages, plus up to 20 from the middle
 */
function extractExcerpts(messages: ParsedMessage[], maxTotal = 50): string {
  if (messages.length <= maxTotal) {
    return messages
      .map(
        (m) =>
          `[${m.speaker}] [${m.date.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}] ${m.content}`,
      )
      .join("\n");
  }

  const head = messages.slice(0, 15);
  const tail = messages.slice(-15);
  const middleStart = Math.floor(messages.length / 2) - 10;
  const middle = messages.slice(middleStart, middleStart + 20);

  const format = (msgs: ParsedMessage[]) =>
    msgs
      .map(
        (m) =>
          `[${m.speaker}] [${m.date.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}] ${m.content}`,
      )
      .join("\n");

  return [
    "--- Beginning of chat ---",
    format(head),
    `\n--- Middle (around message #${middleStart}) ---`,
    format(middle),
    `\n--- End of chat (last 15 messages) ---`,
    format(tail),
  ].join("\n");
}

export function buildPrompt(
  request: AnalysisRequest,
  stats: ChatStatistics,
  messages: ParsedMessage[],
): string {
  const lang = request.locale === "ko" ? "Korean" : "English";

  return `You are an expert cultural analyst and communication mediator specializing in cross-cultural interactions between Koreans and people from other cultural backgrounds (particularly Western/Low-context cultures).

Analyze the following KakaoTalk conversation data and provide insightful analysis on cultural differences and misunderstandings.

## Context

${formatProfile("User (the person requesting analysis)", request.userProfile, request.locale)}
${formatProfile("Partner", request.partnerProfile, request.locale)}

## Chat Statistics

${formatStatistics(stats)}

## Chat Excerpts

${extractExcerpts(messages)}

## Instructions

1. **Context Analysis (상황/맥락 분석)**: Assess the overall context of the relationship and conversation. Understand the baseline dynamics between the two speakers.

2. **Intentions & Misunderstandings (의도 및 오해 분석)**: Analyze potential misunderstandings arising from the difference between **relationship-oriented High-context culture** (Korea) and **individual-oriented Low-context culture** (Western/Others). Look for clues where one person's intention was misunderstood by the other.
   - For example: Asking private questions (age, marriage) to establish hierarchy (Korean intent) vs. feeling privacy invasion (Western reaction).
   - Saying "Let's grab a meal sometime" as a polite goodbye (Korean intent) vs. taking it as a literal invitation and feeling ignored when no follow-up happens (Western reaction).
   - "Going Dutch" vs. "Jeong(정)"/treating someone to a meal.
   - Apologizing in crowded places (or lack thereof).

3. **Cultural Insights (문화적 차이 인사이트)**: Identify specific behaviors or communication patterns in the chat that stem from cultural background differences. Clearly explain the "Why" behind these behaviors to help both parties understand each other without judgment.

4. **KakaoTalk Communication Patterns (카카오톡 소통 패턴)**: Analyze KakaoTalk-specific behaviors from a cultural lens:
   - Reply speed and patterns (e.g., Korean 'Pali-Pali' culture vs relaxed texting)
   - Emoticon/photo sharing frequency
   - Who initiates conversations more
   - Expectation of constant connection vs. independent personal time

5. **Advice (조언)**: Provide practical, culturally-aware advice for the user to bridge the cultural gap, avoid future misunderstandings, and improve communication.

## Response Format

Respond in **${lang}** language. It is CRITICAL that you write the values of the JSON keys in **${lang}**, regardless of the language of the source chat.

Return a valid JSON object with exactly these keys:
{
  "summary": "string - A concise 3-line bullet point summary of the most important findings from the entire analysis. Each line starts with '• '. Focus on the 3 most critical discoveries or insights.",
  "contextAnalysis": "string - 2-4 paragraphs analyzing the context of the conversation and relationship",
  "misunderstandingAnalysis": "string - 2-4 paragraphs analyzing intentions and potential cultural misunderstandings",
  "culturalInsights": "string - 2-4 paragraphs explaining the 'Why' behind behaviors deeply rooted in High/Low context differences",
  "communicationPattern": "string - 2-4 paragraphs on KakaoTalk patterns",
  "advice": "string - 2-4 paragraphs of actionable advice to bridge the cultural gap"
}`;
}
