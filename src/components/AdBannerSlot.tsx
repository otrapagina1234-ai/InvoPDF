import { PlayCircle, Sparkles } from 'lucide-react';
import { isAndroidWebView } from '../utils/androidBridge';

interface AdBannerSlotProps {
  isPro: boolean;
  dailyAdsRemaining?: number;
  onOpenPro: () => void;
  onWatchAdFree24h?: () => void;
}

/**
 * Compact Top Anchored Adaptive Banner (web preview & desktop/mobile browser).
 * Inside native Android WebView, MainActivity.kt renders the real AdMob
 * Anchored Adaptive Banner above the WebView inside a vertical LinearLayout,
 * so this web fallback hides automatically to avoid duplicate banners.
 */
export function AdBannerSlot({
  isPro,
  dailyAdsRemaining = 0,
  onOpenPro,
  onWatchAdFree24h,
}: AdBannerSlotProps) {
  if (isPro || isAndroidWebView()) return null;

  return (
    <aside
      aria-label="Banner publicitario adaptable superior"
      className="w-full min-h-[48px] bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 py-1 flex items-center justify-center"
    >
      <div className="w-full max-w-6xl flex items-center justify-between gap-2.5">
        <div className="min-w-0 flex items-center gap-2">
          <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Ad
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate">
            Banner adaptable superior (zona segura sin toques accidentales)
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onWatchAdFree24h && dailyAdsRemaining > 0 && (
            <button
              type="button"
              onClick={onWatchAdFree24h}
              className="hidden sm:inline-flex min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors items-center gap-1 whitespace-nowrap"
            >
              <PlayCircle className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-400" aria-hidden="true" />
              <span>Sin banner 24h</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenPro}
            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-emerald-800 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-700 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            <span>Quitar</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
