"use client";

import { useState, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Sparkles } from "lucide-react";
import { ChatInput } from "./chat-input";
import { ProfileForm } from "./profile-form";
import { LoadingOverlay } from "./loading-overlay";
import { Button } from "@/components/ui/button";
import type {
  UserProfile,
  AnalysisRequest,
  AnalysisResult,
} from "@/types";

const KOREAN_PROFILE: UserProfile = { role: "korean" };

function isProfileValid(profile: UserProfile): boolean {
  if (!profile.role) return false;
  if (profile.role === "foreigner" && !profile.country) return false;
  return true;
}

const FORM_STORAGE_KEY = "k-decoder-form";

function loadFormState() {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(FORM_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearFormStorage() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(FORM_STORAGE_KEY);
}

interface AnalysisFormProps {
  onResult: (result: AnalysisResult) => void;
}

export function AnalysisForm({ onResult }: AnalysisFormProps) {
  const t = useTranslations();
  const locale = useLocale();

  const [chatLog, setChatLog] = useState(() => loadFormState()?.chatLog ?? "");
  const [userProfile, setUserProfile] = useState<UserProfile>(
    () => loadFormState()?.userProfile ?? { role: "foreigner" },
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Persist form state to sessionStorage on change
  useEffect(() => {
    try {
      sessionStorage.setItem(
        FORM_STORAGE_KEY,
        JSON.stringify({ chatLog, userProfile }),
      );
    } catch {
      // Ignore quota errors
    }
  }, [chatLog, userProfile]);

  const isValid = chatLog.trim().length > 0 && isProfileValid(userProfile);

  const handleSubmit = async () => {
    if (!isValid || isLoading) return;

    setIsLoading(true);
    setError(null);

    const request: AnalysisRequest = {
      chatLog,
      userProfile,
      partnerProfile: KOREAN_PROFILE,
      locale,
    };

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });

      const data = await res.json();

      if (!res.ok) {
        const errorCode = data.errorCode;
        const message = errorCode
          ? t(`errors.${errorCode}`)
          : t("common.error");
        throw new Error(message);
      }

      clearFormStorage();
      onResult(data as AnalysisResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingOverlay />;
  }

  return (
    <div className="space-y-6">
      <ChatInput value={chatLog} onChange={setChatLog} />

      <ProfileForm
        title={t("profile.userProfile")}
        value={userProfile}
        onChange={setUserProfile}
      />

      {error && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <Button
        className="w-full h-14 text-lg font-semibold shadow-md transition-transform hover:scale-[1.02]"
        size="lg"
        disabled={!isValid || isLoading}
        onClick={handleSubmit}
      >
        <Sparkles className="mr-2 h-5 w-5" />
        {t("common.analyze")}
      </Button>
    </div>
  );
}
