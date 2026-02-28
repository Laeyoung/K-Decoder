"use client";

import { useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

const MAX_CHARS = 100_000;

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
}

export function ChatInput({ value, onChange }: ChatInputProps) {
  const t = useTranslations("input");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = useCallback(
    (file: File) => {
      if (!file.name.endsWith(".txt")) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        onChange(text.slice(0, MAX_CHARS));
      };
      reader.readAsText(file, "utf-8");
    },
    [onChange],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{t("chatLog")}</CardTitle>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-xs"
          onClick={async () => {
            const res = await fetch("/samples/meal-invitation.txt");
            const text = await res.text();
            onChange(text.slice(0, MAX_CHARS));
          }}
        >
          Sample
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => fileInputRef.current?.click()}
          >
            {t("uploadFile")}
          </Button>
        </div>

        <div className="relative flex items-center gap-2">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">{t("orPaste")}</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <div>
          <Label htmlFor="chat-log" className="sr-only">
            {t("chatLog")}
          </Label>
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={`rounded-md transition-colors ${
              isDragging ? "ring-2 ring-primary" : ""
            }`}
          >
            <Textarea
              id="chat-log"
              placeholder={t("chatLogPlaceholder")}
              value={value}
              onChange={(e) => onChange(e.target.value.slice(0, MAX_CHARS))}
              rows={8}
              className="min-h-[200px] resize-y font-mono text-sm"
            />
          </div>
          <p className="mt-1 text-right text-xs text-muted-foreground">
            {value.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
