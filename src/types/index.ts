export type Role = "korean" | "foreigner";

export interface UserProfile {
  role: Role;
  country?: string; // required if role is "foreigner"
}

export interface AnalysisRequest {
  chatLog: string;
  userProfile: UserProfile;
  partnerProfile: UserProfile;
  locale: string;
}

export interface AnalysisResult {
  summary: string;
  contextAnalysis: string;
  misunderstandingAnalysis: string;
  culturalInsights: string;
  communicationPattern: string;
  advice: string;
  warning?: string;
}

// KakaoTalk Parser Types

export type MessageType = "text" | "photo" | "video" | "emoticon" | "file" | "voice" | "system";

export interface ParsedMessage {
  date: Date;
  speaker: string;
  content: string;
  type: MessageType;
}

export interface ChatStatistics {
  totalMessages: number;
  speakers: SpeakerStats[];
  conversationDays: number;
  firstMessageDate: Date | null;
  lastMessageDate: Date | null;
  averageMessagesPerDay: number;
  timeDistribution: Record<string, number>; // hour bucket -> count
}

export interface SpeakerStats {
  name: string;
  messageCount: number;
  averageMessageLength: number;
  emoticonCount: number;
  photoCount: number;
  conversationInitiations: number;
  averageReplyTimeMinutes: number | null;
  messagesByHour: Record<string, number>;
}
