"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Header } from "@/components/header";
import { AnalysisForm, clearFormStorage } from "@/components/analysis-form";
import { AnalysisResultView } from "@/components/analysis-result";
import type { AnalysisResult } from "@/types";

const RESULT_STORAGE_KEY = "k-decoder-result";

function loadResult(): AnalysisResult | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(RESULT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function Home() {
  console.log("Rendering Home");
  const t = useTranslations("common");
  const [result, setResult] = useState<AnalysisResult | null>(
    () => loadResult(),
  );

  const handleResult = (data: AnalysisResult) => {
    try {
      sessionStorage.setItem(RESULT_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
    setResult(data);
  };

  const handleBack = () => {
    sessionStorage.removeItem(RESULT_STORAGE_KEY);
    clearFormStorage();
    setResult(null);
  };

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-background">
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        {!result && (
          <div className="mb-10 text-center space-y-3">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-primary">
              {t("appName")}
            </h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              {t("subtitle")}
            </p>
          </div>
        )}

        {result ? (
          <AnalysisResultView
            result={result}
            onBack={handleBack}
          />
        ) : (
          <AnalysisForm onResult={handleResult} />
        )}
      </main>
    </div>
  );
}
