import { useTranslations } from "next-intl";
import { LiveDecoder } from "@/components/live-decoder";

export default function LivePage() {
    const t = useTranslations("live");

    return (
        <div className="flex flex-col items-center max-w-2xl mx-auto py-8 px-4 w-full">
            <div className="mb-8 text-center">
                <h1 className="text-3xl font-extrabold tracking-tight mb-2 text-primary">{t("title")}</h1>
                <p className="text-lg text-muted-foreground">{t("description")}</p>
            </div>

            <LiveDecoder />
        </div>
    );
}
