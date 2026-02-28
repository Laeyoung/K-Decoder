"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import {
  Compass,
  AlertCircle,
  Globe,
  MessageCircle,
  Lightbulb,
  ArrowLeft,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AnalysisResult } from "@/types";

interface AnalysisResultViewProps {
  result: AnalysisResult;
  onBack: () => void;
}

const SECTIONS = [
  { key: "contextAnalysis", icon: Compass, color: "text-rose-500" },
  { key: "misunderstandingAnalysis", icon: AlertCircle, color: "text-amber-500" },
  { key: "culturalInsights", icon: Globe, color: "text-blue-500" },
  { key: "communicationPattern", icon: MessageCircle, color: "text-green-500" },
  { key: "advice", icon: Lightbulb, color: "text-purple-500" },
] as const;

export function AnalysisResultView({
  result,
  onBack,
}: AnalysisResultViewProps) {
  const t = useTranslations("result");
  const topRef = useRef<HTMLDivElement>(null);

  // Parse group chat warning (format: "group_chat_warning:{count}")
  const groupChatWarning = result.warning?.startsWith("group_chat_warning:")
    ? t("groupChatWarning", {
      count: result.warning.split(":")[1],
    })
    : null;

  useEffect(() => {
    topRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  return (
    <div ref={topRef} className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-2xl font-bold">{t("title")}</h2>
      </div>

      {groupChatWarning && (
        <div className="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <p className="text-sm text-amber-800 dark:text-amber-200">
            {groupChatWarning}
          </p>
        </div>
      )}

      {result.summary && (
        <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 dark:border-blue-900 dark:from-blue-950 dark:to-indigo-950">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-blue-500" />
              {t("summary")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {result.summary}
            </div>
          </CardContent>
        </Card>
      )}

      {SECTIONS.map(({ key, icon: Icon, color }) => (
        <Card key={key}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon className={`h-5 w-5 ${color}`} />
              {t(key)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {result[key]}
            </div>
          </CardContent>
        </Card>
      ))}

      <Button variant="outline" className="w-full" onClick={onBack}>
        {t("backToForm")}
      </Button>
    </div>
  );
}
