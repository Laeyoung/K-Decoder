import { describe, it, expect } from "vitest";
import { parseKakaoChat, identifySpeakers } from "../kakao-parser";
import { extractStatistics } from "../chat-statistics";

const SAMPLE_CHAT = `민지 님과 카카오톡 대화
저장한 날짜 : 2024-01-20 14:30

--------------- 2024년 1월 15일 월요일 ---------------
[민지] [오후 3:21] 안녕하세요
[John] [오후 3:22] 네 안녕하세요!
[민지] [오후 3:23] 오늘 뭐 해요?
[John] [오후 3:25] 카페에서 공부 중이에요
[민지] [오후 3:25] 이모티콘
[민지] [오후 3:26] 사진
--------------- 2024년 1월 16일 화요일 ---------------
[John] [오전 9:00] 좋은 아침이에요!
[민지] [오전 9:30] 굿모닝~
[민지] [오전 9:31] 오늘 만날 수 있어요?
[John] [오전 10:05] 네! 어디서 만날까요?
`;

describe("extractStatistics", () => {
  const { messages } = parseKakaoChat(SAMPLE_CHAT);
  const speakers = identifySpeakers(messages);
  const stats = extractStatistics(messages, speakers);

  it("should count total messages", () => {
    expect(stats.totalMessages).toBe(10);
  });

  it("should count conversation days", () => {
    expect(stats.conversationDays).toBe(2);
  });

  it("should calculate average messages per day", () => {
    expect(stats.averageMessagesPerDay).toBe(5);
  });

  it("should set first and last message dates", () => {
    expect(stats.firstMessageDate?.getDate()).toBe(15);
    expect(stats.lastMessageDate?.getDate()).toBe(16);
  });

  it("should compute per-speaker message counts", () => {
    const minjiStats = stats.speakers.find((s) => s.name === "민지");
    const johnStats = stats.speakers.find((s) => s.name === "John");
    expect(minjiStats?.messageCount).toBe(6);
    expect(johnStats?.messageCount).toBe(4);
  });

  it("should count emoticons per speaker", () => {
    const minjiStats = stats.speakers.find((s) => s.name === "민지");
    expect(minjiStats?.emoticonCount).toBe(1);
  });

  it("should count photos per speaker", () => {
    const minjiStats = stats.speakers.find((s) => s.name === "민지");
    expect(minjiStats?.photoCount).toBe(1);
  });

  it("should calculate average reply time", () => {
    // John replies to 민지:
    // 3:22 reply to 3:21 = 1 min
    // 3:25 reply to 3:23 = 2 min
    // 9:00 (Jan 16) reply to 3:26 (Jan 15) = 1054 min (within 24h, counted)
    // 10:05 reply to 9:31 = 34 min
    // Average = (1 + 2 + 1054 + 34) / 4 = 272.75
    const johnStats = stats.speakers.find((s) => s.name === "John");
    expect(johnStats?.averageReplyTimeMinutes).not.toBeNull();
    expect(johnStats!.averageReplyTimeMinutes!).toBeCloseTo(272.8, 0);
  });

  it("should count conversation initiations", () => {
    // 민지 starts the chat on Jan 15 (first message overall)
    // John starts on Jan 16 morning (17+ hours gap from last msg at 3:26 PM)
    const minjiStats = stats.speakers.find((s) => s.name === "민지");
    const johnStats = stats.speakers.find((s) => s.name === "John");
    expect(minjiStats?.conversationInitiations).toBe(1);
    expect(johnStats?.conversationInitiations).toBe(1);
  });

  it("should compute time distribution", () => {
    // Hour 15 (3PM): 민지 3:21, John 3:22, 민지 3:23, John 3:25, 민지 3:25, 민지 3:26 = 6
    // Hour 9: John 9:00, 민지 9:30, 민지 9:31 = 3
    // Hour 10: John 10:05 = 1
    expect(stats.timeDistribution["15"]).toBe(6);
    expect(stats.timeDistribution["9"]).toBe(3);
    expect(stats.timeDistribution["10"]).toBe(1);
  });

  it("should handle empty messages", () => {
    const emptyStats = extractStatistics([], []);
    expect(emptyStats.totalMessages).toBe(0);
    expect(emptyStats.speakers).toHaveLength(0);
    expect(emptyStats.firstMessageDate).toBeNull();
  });
});
