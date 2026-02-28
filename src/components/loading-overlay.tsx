"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";

const TIP_KEYS = ["tip1", "tip2", "tip3", "tip4", "tip5"] as const;

export function LoadingOverlay() {
  const t = useTranslations();
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % TIP_KEYS.length);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-6 py-16">
        <div className="relative h-12 w-12">
          <div className="absolute inset-0 animate-spin rounded-full border-4 border-muted border-t-primary" />
        </div>

        <div className="space-y-2 text-center">
          <p className="text-lg font-medium">{t("common.loading")}</p>
          <p className="text-sm text-muted-foreground transition-opacity duration-300">
            {t(`loading.${TIP_KEYS[tipIndex]}`)}
          </p>
        </div>

        <div className="h-1.5 w-48 overflow-hidden rounded-full bg-muted">
          <div className="h-full animate-pulse rounded-full bg-primary/60" style={{ width: "60%" }} />
        </div>
      </CardContent>
    </Card>
  );
}
