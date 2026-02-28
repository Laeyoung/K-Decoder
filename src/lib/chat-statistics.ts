import { ParsedMessage, ChatStatistics, SpeakerStats } from "@/types";

/**
 * Calculate the time difference in minutes between two dates.
 */
function diffMinutes(a: Date, b: Date): number {
  return Math.abs(b.getTime() - a.getTime()) / 60_000;
}

/**
 * Compute per-speaker statistics.
 */
function computeSpeakerStats(
  speakerName: string,
  messages: ParsedMessage[],
  allMessages: ParsedMessage[],
): SpeakerStats {
  const speakerMessages = messages.filter((m) => m.speaker === speakerName);

  // Message count
  const messageCount = speakerMessages.length;

  // Average message length (text only)
  const textMessages = speakerMessages.filter((m) => m.type === "text");
  const averageMessageLength =
    textMessages.length > 0
      ? textMessages.reduce((sum, m) => sum + m.content.length, 0) /
        textMessages.length
      : 0;

  // Emoticon & photo counts
  const emoticonCount = speakerMessages.filter(
    (m) => m.type === "emoticon",
  ).length;
  const photoCount = speakerMessages.filter((m) => m.type === "photo").length;

  // Conversation initiations:
  // A speaker "initiates" when they send a message after 3+ hours of silence
  // or the first message of a day.
  const INITIATION_GAP_MINUTES = 180;
  let conversationInitiations = 0;
  for (let i = 0; i < allMessages.length; i++) {
    const msg = allMessages[i];
    if (msg.speaker !== speakerName) continue;

    if (i === 0) {
      conversationInitiations++;
      continue;
    }

    const prevMsg = allMessages[i - 1];
    if (diffMinutes(prevMsg.date, msg.date) >= INITIATION_GAP_MINUTES) {
      conversationInitiations++;
    }
  }

  // Average reply time:
  // Time between the other speaker's message and this speaker's next message
  const replyTimes: number[] = [];
  for (let i = 1; i < allMessages.length; i++) {
    const current = allMessages[i];
    const prev = allMessages[i - 1];

    if (current.speaker === speakerName && prev.speaker !== speakerName) {
      const gap = diffMinutes(prev.date, current.date);
      // Only consider replies within 24 hours
      if (gap <= 1440) {
        replyTimes.push(gap);
      }
    }
  }
  const averageReplyTimeMinutes =
    replyTimes.length > 0
      ? replyTimes.reduce((a, b) => a + b, 0) / replyTimes.length
      : null;

  // Messages by hour
  const messagesByHour: Record<string, number> = {};
  for (let h = 0; h < 24; h++) {
    messagesByHour[String(h)] = 0;
  }
  for (const msg of speakerMessages) {
    const hour = String(msg.date.getHours());
    messagesByHour[hour]++;
  }

  return {
    name: speakerName,
    messageCount,
    averageMessageLength: Math.round(averageMessageLength),
    emoticonCount,
    photoCount,
    conversationInitiations,
    averageReplyTimeMinutes:
      averageReplyTimeMinutes !== null
        ? Math.round(averageReplyTimeMinutes * 10) / 10
        : null,
    messagesByHour,
  };
}

/**
 * Extract comprehensive chat statistics from parsed messages.
 */
export function extractStatistics(
  messages: ParsedMessage[],
  speakers: string[],
): ChatStatistics {
  if (messages.length === 0) {
    return {
      totalMessages: 0,
      speakers: [],
      conversationDays: 0,
      firstMessageDate: null,
      lastMessageDate: null,
      averageMessagesPerDay: 0,
      timeDistribution: {},
    };
  }

  const firstMessageDate = messages[0].date;
  const lastMessageDate = messages[messages.length - 1].date;

  // Unique days
  const uniqueDays = new Set(
    messages.map(
      (m) =>
        `${m.date.getFullYear()}-${m.date.getMonth()}-${m.date.getDate()}`,
    ),
  );
  const conversationDays = uniqueDays.size;

  // Time distribution (all speakers)
  const timeDistribution: Record<string, number> = {};
  for (let h = 0; h < 24; h++) {
    timeDistribution[String(h)] = 0;
  }
  for (const msg of messages) {
    const hour = String(msg.date.getHours());
    timeDistribution[hour]++;
  }

  // Per-speaker stats
  const speakerStats = speakers.map((name) =>
    computeSpeakerStats(name, messages, messages),
  );

  return {
    totalMessages: messages.length,
    speakers: speakerStats,
    conversationDays,
    firstMessageDate,
    lastMessageDate,
    averageMessagesPerDay:
      conversationDays > 0
        ? Math.round((messages.length / conversationDays) * 10) / 10
        : 0,
    timeDistribution,
  };
}
