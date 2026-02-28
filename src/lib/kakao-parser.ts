import { ParsedMessage, MessageType } from "@/types";

// KakaoTalk export date separator
// e.g. "--------------- 2024년 1월 15일 월요일 ---------------"
const DATE_SEPARATOR_REGEX =
  /^-+ (\d{4})년 (\d{1,2})월 (\d{1,2})일 \S+요일 -+$/;

// KakaoTalk message line
// e.g. "[홍길동] [오후 3:21] 안녕하세요"
// Uses greedy (.+) for speaker to handle nicknames containing brackets
// e.g. "[닉[네임]] [오후 3:21] 메시지" → speaker = "닉[네임]"
const MESSAGE_REGEX =
  /^\[(.+)\] \[(오전|오후) (\d{1,2}):(\d{2})\] (.+)$/;

// Media/system message patterns
const MEDIA_PATTERNS: { pattern: RegExp; type: MessageType }[] = [
  { pattern: /^사진$|^사진 \d+장$|^Photo$/, type: "photo" },
  { pattern: /^동영상$|^Video$/, type: "video" },
  { pattern: /^이모티콘$|^Emoticon$/, type: "emoticon" },
  { pattern: /^파일:.*|^File:.*/, type: "file" },
  { pattern: /^음성메시지$|^Voice message$/, type: "voice" },
];

// System messages to skip
const SYSTEM_PATTERNS = [
  /님이 들어왔습니다/,
  /님이 나갔습니다/,
  /님을 초대했습니다/,
  /채팅방 관리자가/,
  /님이 메시지를 가렸습니다/,
  /^저장한 날짜/,
  /has entered/i,
  /has left/i,
];

// Chat export header (first few lines)
const HEADER_PATTERNS = [
  /^.+ 님과 카카오톡 대화$/,
  /^저장한 날짜 :/,
  /^Chat with /,
  /^Save Date :/,
];

function isHeader(line: string): boolean {
  return HEADER_PATTERNS.some((p) => p.test(line));
}

function isSystemMessage(content: string): boolean {
  return SYSTEM_PATTERNS.some((p) => p.test(content));
}

function detectMessageType(content: string): MessageType {
  for (const { pattern, type } of MEDIA_PATTERNS) {
    if (pattern.test(content)) {
      return type;
    }
  }
  return "text";
}

function parseAmPmHour(period: string, hour: number): number {
  // 오전 12:xx = 0:xx, 오후 12:xx = 12:xx
  if (period === "오전" || period === "AM") {
    return hour === 12 ? 0 : hour;
  }
  // 오후
  return hour === 12 ? 12 : hour + 12;
}

export interface ParseResult {
  messages: ParsedMessage[];
  errors: string[];
}

export function parseKakaoChat(rawText: string): ParseResult {
  const lines = rawText.split(/\r?\n/);
  const messages: ParsedMessage[] = [];
  const errors: string[] = [];

  let currentYear = 0;
  let currentMonth = 0;
  let currentDay = 0;
  let currentMessage: ParsedMessage | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Skip empty lines and headers
    if (!trimmed || isHeader(trimmed)) {
      continue;
    }

    // Check for date separator
    const dateMatch = trimmed.match(DATE_SEPARATOR_REGEX);
    if (dateMatch) {
      // Flush current message before changing date
      if (currentMessage) {
        messages.push(currentMessage);
        currentMessage = null;
      }
      currentYear = parseInt(dateMatch[1], 10);
      currentMonth = parseInt(dateMatch[2], 10);
      currentDay = parseInt(dateMatch[3], 10);
      continue;
    }

    // Check for message line
    const msgMatch = trimmed.match(MESSAGE_REGEX);
    if (msgMatch) {
      // Flush previous message
      if (currentMessage) {
        messages.push(currentMessage);
      }

      const speaker = msgMatch[1];
      const period = msgMatch[2];
      const hour = parseInt(msgMatch[3], 10);
      const minute = parseInt(msgMatch[4], 10);
      const content = msgMatch[5];

      // Skip system messages
      if (isSystemMessage(content)) {
        currentMessage = null;
        continue;
      }

      if (currentYear === 0) {
        errors.push(`Line ${i + 1}: Message found before any date separator`);
        currentMessage = null;
        continue;
      }

      const date = new Date(
        currentYear,
        currentMonth - 1,
        currentDay,
        parseAmPmHour(period, hour),
        minute,
      );

      currentMessage = {
        date,
        speaker,
        content,
        type: detectMessageType(content),
      };
      continue;
    }

    // Multi-line message: append to current message
    if (currentMessage && trimmed) {
      currentMessage.content += "\n" + trimmed;
      // Re-check type after appending (unlikely to change, but safe)
    }
  }

  // Flush last message
  if (currentMessage) {
    messages.push(currentMessage);
  }

  return { messages, errors };
}

/**
 * Count unique speakers in the chat.
 */
export function countUniqueSpeakers(messages: ParsedMessage[]): number {
  const speakers = new Set(messages.map((m) => m.speaker));
  return speakers.size;
}

/**
 * Identify the two main speakers in the chat.
 * Returns top 2 speakers sorted by message count (descending).
 */
export function identifySpeakers(messages: ParsedMessage[]): string[] {
  const counts = new Map<string, number>();
  for (const msg of messages) {
    counts.set(msg.speaker, (counts.get(msg.speaker) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name)
    .slice(0, 2);
}
