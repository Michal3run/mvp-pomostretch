import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getTranslations } from "@/lib/i18n";
import type { Locale } from "@/types";

interface InfoButtonProps {
  locale?: Locale;
}

export default function InfoButton({ locale = "pl" }: InfoButtonProps) {
  const t = getTranslations(locale);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t.infoModal.triggerAriaLabel}
          className="text-white/80 hover:bg-white/20 hover:text-white"
        >
          <Info className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent closeLabel={t.common.close} className="border-zinc-800 bg-zinc-950 text-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">{t.infoModal.title}</DialogTitle>
          <DialogDescription className="text-zinc-400">{t.infoModal.description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4 text-sm">
          <div className="space-y-2">
            <h4 className="font-medium text-zinc-200">{t.infoModal.workflowHeading}</h4>
            <p className="text-zinc-400">{t.infoModal.workflowBody}</p>
          </div>
          <div className="space-y-2">
            <h4 className="font-medium text-zinc-200">{t.infoModal.whyHeading}</h4>
            <ul className="list-disc space-y-1 pl-4 text-zinc-400">
              <li>
                <strong>{t.infoModal.bulletNoRepeatsTitle}</strong> {t.infoModal.bulletNoRepeatsBody}
              </li>
              <li>
                <strong>{t.infoModal.bulletPersonalizationTitle}</strong> {t.infoModal.bulletPersonalizationBody}
              </li>
              <li>
                <strong>{t.infoModal.bulletHistoryTitle}</strong> {t.infoModal.bulletHistoryBody}
              </li>
            </ul>
          </div>
          <div className="space-y-2">
            <h4 className="font-medium text-zinc-200">{t.infoModal.tipHeading}</h4>
            <p className="text-zinc-400">{t.infoModal.tipBody}</p>
          </div>

          <div className="mt-6 border-t border-zinc-800 pt-4">
            <h4 className="text-xs font-medium tracking-wider text-blue-400 uppercase">{t.infoModal.mvpHeading}</h4>
            <p className="mt-1 text-xs text-zinc-500">
              {t.infoModal.mvpBodyPrefix} <strong>{t.infoModal.mvpBodyHighlight}</strong>
              {t.infoModal.mvpBodySuffix}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
