import { useEffect, useState } from 'react';
import { PlayCircle, X } from 'lucide-react';
import {
  isAndroidWebView,
  requestAndroidRewardedAd,
  type RewardUnlockType,
} from '../utils/androidBridge';

interface RewardedAdModalProps {
  request: {
    type: RewardUnlockType;
    onRewarded: () => void;
  } | null;
  onClose: () => void;
}

const REWARD_TITLES: Record<RewardUnlockType, string> = {
  extra_doc: 'Desbloqueando +1 documento extra',
  remove_watermark: 'Quitando pie de marca en este PDF',
  unlock_csv: 'Desbloqueando exportación CSV / Excel (24h)',
  ad_free_24h: 'Activando modo sin banner durante 24 horas',
};

export function RewardedAdModal({ request, onClose }: RewardedAdModalProps) {
  const [countdown, setCountdown] = useState(3);
  const [statusText, setStatusText] = useState('Cargando anuncio bonificado…');

  useEffect(() => {
    if (!request) return;

    let cancelled = false;

    if (isAndroidWebView()) {
      setStatusText('Abriendo anuncio de AdMob…');
      void requestAndroidRewardedAd(request.type).then((res) => {
        if (cancelled) return;
        if (res.rewarded) {
          request.onRewarded();
          onClose();
        } else {
          setStatusText(res.message || 'No se completó el anuncio. Inténtalo en unos segundos.');
        }
      });
      return () => {
        cancelled = true;
      };
    }

    // Browser simulation for web testing when AndroidAds bridge is absent
    setCountdown(3);
    setStatusText('Simulación de anuncio corto (solo en vista web)…');
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (!cancelled) {
            request.onRewarded();
            onClose();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [request, onClose]);

  if (!request) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4 shadow-xl">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancelar anuncio"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-400 flex items-center justify-center mx-auto">
          <PlayCircle className="w-8 h-8" aria-hidden="true" />
        </div>

        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
            {REWARD_TITLES[request.type]}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{statusText}</p>
        </div>

        {!isAndroidWebView() && (
          <p className="text-2xl font-bold font-mono text-emerald-800 dark:text-emerald-400 tabular-nums">
            {countdown}s
          </p>
        )}
      </div>
    </div>
  );
}
