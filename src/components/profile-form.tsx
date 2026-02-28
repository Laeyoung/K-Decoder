"use client";

import { useTranslations, useLocale } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COUNTRIES } from "@/lib/countries";
import type { UserProfile } from "@/types";

interface ProfileFormProps {
  title: string;
  value: UserProfile;
  onChange: (value: UserProfile) => void;
}

export function ProfileForm({ title, value, onChange }: ProfileFormProps) {
  const t = useTranslations("profile");
  const locale = useLocale();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <Label>{t("country")}</Label>
          <Select
            value={value.country ?? ""}
            onValueChange={(v) => onChange({ role: "foreigner", country: v })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COUNTRIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {locale === "ko" ? c.labelKo : c.labelEn}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}
