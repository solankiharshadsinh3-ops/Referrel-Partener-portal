import React, { useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface CongratulationsModalProps {
  open: boolean;
  partnerName?: string;
  onClose: () => void;
}

const CONFETTI_PIECES = [
  { left: '10%', delay: '0ms', color: '#DFC073' },
  { left: '20%', delay: '90ms', color: '#FFFFFF' },
  { left: '32%', delay: '40ms', color: '#C9A24A' },
  { left: '46%', delay: '140ms', color: '#FBF6E8' },
  { left: '58%', delay: '60ms', color: '#DFC073' },
  { left: '70%', delay: '120ms', color: '#FFFFFF' },
  { left: '82%', delay: '30ms', color: '#C9A24A' },
  { left: '91%', delay: '160ms', color: '#DFC073' },
];

export const CongratulationsModal: React.FC<CongratulationsModalProps> = ({
  open,
  partnerName,
  onClose,
}) => {
  const { t } = useLanguage();
  const cleanName = partnerName?.trim();
  const personalizedHeading = cleanName
    ? `${t.congratsHeading.replace(/!$/, '')}, ${cleanName}!`
    : t.congratsHeading;

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B16]/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="congrats-heading"
    >
      <div className="animate-modal-in relative w-full max-w-lg overflow-hidden rounded-2xl border border-[#C9A24A]/35 bg-white shadow-2xl">
        <div className="relative overflow-hidden bg-[#0B1426] px-6 py-6 text-white sm:px-8">
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {CONFETTI_PIECES.map((piece, idx) => (
              <span
                key={idx}
                style={{
                  left: piece.left,
                  top: '8px',
                  backgroundColor: piece.color,
                  animationDelay: piece.delay,
                }}
                className="animate-confetti absolute h-2 w-1.5 rounded-xs opacity-0"
              />
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation dialog"
            className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24A]"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#C9A24A]/40 bg-[#C9A24A]/15 text-[#DFC073]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="min-w-0 pr-8">
              <p className="text-xs font-medium tracking-wider text-[#DFC073]">
                {t.congratsKicker}
              </p>
              <h3
                id="congrats-heading"
                className="break-words font-display text-2xl font-bold tracking-tight text-white"
              >
                {personalizedHeading}
              </h3>
            </div>
          </div>
        </div>

        <div className="space-y-4 px-6 py-7 text-[15px] leading-relaxed text-slate-700 sm:px-8">
          <p className="font-medium text-slate-900">{t.congratsLine1}</p>
          <p>{t.congratsLine2}</p>
          <p className="font-medium text-[#0B1426]">{t.congratsLine3}</p>

          <div className="pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#0B1426] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#13203B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1426]"
            >
              {t.congratsDone}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
