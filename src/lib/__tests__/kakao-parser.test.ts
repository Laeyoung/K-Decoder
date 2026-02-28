import { describe, it, expect } from "vitest";
import {
  parseKakaoChat,
  identifySpeakers,
  countUniqueSpeakers,
} from "../kakao-parser";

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

describe("parseKakaoChat", () => {
  it("should parse basic messages correctly", () => {
    const { messages, errors } = parseKakaoChat(SAMPLE_CHAT);
    expect(errors).toHaveLength(0);
    expect(messages.length).toBe(10);
  });

  it("should parse speakers correctly", () => {
    const { messages } = parseKakaoChat(SAMPLE_CHAT);
    const speakers = new Set(messages.map((m) => m.speaker));
    expect(speakers).toEqual(new Set(["민지", "John"]));
  });

  it("should parse dates correctly", () => {
    const { messages } = parseKakaoChat(SAMPLE_CHAT);
    // First message: 2024-01-15 15:21
    expect(messages[0].date.getFullYear()).toBe(2024);
    expect(messages[0].date.getMonth()).toBe(0); // January = 0
    expect(messages[0].date.getDate()).toBe(15);
    expect(messages[0].date.getHours()).toBe(15);
    expect(messages[0].date.getMinutes()).toBe(21);
  });

  it("should handle 오전/오후 time correctly", () => {
    const { messages } = parseKakaoChat(SAMPLE_CHAT);
    // [John] [오전 9:00] - should be 9:00
    const morningMsg = messages.find(
      (m) => m.speaker === "John" && m.content === "좋은 아침이에요!",
    );
    expect(morningMsg?.date.getHours()).toBe(9);

    // [민지] [오후 3:21] - should be 15:21
    expect(messages[0].date.getHours()).toBe(15);
  });

  it("should handle 오전 12시 and 오후 12시 correctly", () => {
    const chat = `
--------------- 2024년 3월 1일 금요일 ---------------
[A] [오전 12:05] 자정이에요
[B] [오후 12:30] 정오예요
`;
    const { messages } = parseKakaoChat(chat);
    expect(messages[0].date.getHours()).toBe(0); // 오전 12시 = 0시
    expect(messages[1].date.getHours()).toBe(12); // 오후 12시 = 12시
  });

  it("should detect emoticon messages", () => {
    const { messages } = parseKakaoChat(SAMPLE_CHAT);
    const emoticons = messages.filter((m) => m.type === "emoticon");
    expect(emoticons).toHaveLength(1);
    expect(emoticons[0].speaker).toBe("민지");
  });

  it("should detect photo messages", () => {
    const { messages } = parseKakaoChat(SAMPLE_CHAT);
    const photos = messages.filter((m) => m.type === "photo");
    expect(photos).toHaveLength(1);
  });

  it("should handle multi-line messages", () => {
    const chat = `
--------------- 2024년 2월 1일 목요일 ---------------
[A] [오후 1:00] 첫 번째 줄
두 번째 줄
세 번째 줄
[B] [오후 1:01] 답장
`;
    const { messages } = parseKakaoChat(chat);
    expect(messages).toHaveLength(2);
    expect(messages[0].content).toBe("첫 번째 줄\n두 번째 줄\n세 번째 줄");
  });

  it("should skip system messages", () => {
    const chat = `
--------------- 2024년 2월 1일 목요일 ---------------
[A] [오후 1:00] 안녕
[System] [오후 1:01] B님이 들어왔습니다
[B] [오후 1:02] 하이
`;
    const { messages } = parseKakaoChat(chat);
    expect(messages).toHaveLength(2);
    expect(messages[0].content).toBe("안녕");
    expect(messages[1].content).toBe("하이");
  });

  it("should skip header lines", () => {
    const chat = `민지 님과 카카오톡 대화
저장한 날짜 : 2024-01-20 14:30

--------------- 2024년 1월 15일 월요일 ---------------
[민지] [오후 3:21] 안녕
`;
    const { messages, errors } = parseKakaoChat(chat);
    expect(errors).toHaveLength(0);
    expect(messages).toHaveLength(1);
  });

  it("should handle empty input", () => {
    const { messages, errors } = parseKakaoChat("");
    expect(messages).toHaveLength(0);
    expect(errors).toHaveLength(0);
  });

  it("should handle multiple photos", () => {
    const chat = `
--------------- 2024년 2월 1일 목요일 ---------------
[A] [오후 1:00] 사진 3장
`;
    const { messages } = parseKakaoChat(chat);
    expect(messages[0].type).toBe("photo");
  });

  it("should parse nicknames containing brackets", () => {
    const chat = `
--------------- 2024년 2월 1일 목요일 ---------------
[닉[네임]] [오후 3:21] 안녕하세요
[John] [오후 3:22] 네 안녕!
`;
    const { messages } = parseKakaoChat(chat);
    expect(messages).toHaveLength(2);
    expect(messages[0].speaker).toBe("닉[네임]");
    expect(messages[0].content).toBe("안녕하세요");
    expect(messages[1].speaker).toBe("John");
  });

  it("should parse nicknames with numbers and special characters", () => {
    const chat = `
--------------- 2024년 2월 1일 목요일 ---------------
[user123] [오전 10:00] 테스트
[김철수[회사]] [오전 10:01] 응답
`;
    const { messages } = parseKakaoChat(chat);
    expect(messages).toHaveLength(2);
    expect(messages[0].speaker).toBe("user123");
    expect(messages[1].speaker).toBe("김철수[회사]");
  });
});

describe("identifySpeakers", () => {
  it("should return speakers sorted by message count", () => {
    const { messages } = parseKakaoChat(SAMPLE_CHAT);
    const speakers = identifySpeakers(messages);
    expect(speakers[0]).toBe("민지"); // 6 messages
    expect(speakers[1]).toBe("John"); // 4 messages
  });

  it("should return at most 2 speakers", () => {
    const chat = `
--------------- 2024년 2월 1일 목요일 ---------------
[A] [오후 1:00] 안녕
[B] [오후 1:01] 하이
[C] [오후 1:02] 반가워
[A] [오후 1:03] 뭐해?
[B] [오후 1:04] 놀아
[D] [오후 1:05] 나도
`;
    const { messages } = parseKakaoChat(chat);
    const speakers = identifySpeakers(messages);
    expect(speakers).toHaveLength(2);
    expect(speakers[0]).toBe("A"); // 2 messages
    expect(speakers[1]).toBe("B"); // 2 messages
  });

  it("should return empty for no messages", () => {
    expect(identifySpeakers([])).toEqual([]);
  });
});

describe("countUniqueSpeakers", () => {
  it("should count all unique speakers", () => {
    const chat = `
--------------- 2024년 2월 1일 목요일 ---------------
[A] [오후 1:00] 안녕
[B] [오후 1:01] 하이
[C] [오후 1:02] 반가워
[A] [오후 1:03] 뭐해?
`;
    const { messages } = parseKakaoChat(chat);
    expect(countUniqueSpeakers(messages)).toBe(3);
  });

  it("should return 0 for no messages", () => {
    expect(countUniqueSpeakers([])).toBe(0);
  });
});
