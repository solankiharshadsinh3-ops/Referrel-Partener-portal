import React, { useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';

interface CongratulationsModalProps {
  open: boolean;
  onClose: () => void;
}

export const CongratulationsModal: React.FC<CongratulationsModalProps> = ({ open, onClose }) => {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B16]/75 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="congrats-heading"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[#C9A24A]/35 bg-white shadow-2xl">
        <div className="bg-[#0B1426] px-6 py-6 text-white sm:px-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation dialog"
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24A]"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#C9A24A]/40 bg-[#C9A24A]/15 text-[#DFC073]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-medium tracking-wider text-[#DFC073]">
                DigWeb Expert Partner Network
              </p>
              <h3 id="congrats-heading" className="font-display text-2xl font-bold tracking-tight text-white">
                Congratulations!
              </h3>
            </div>
          </div>
        </div>

        <div className="space-y-4 px-6 py-7 text-[15px] leading-relaxed text-slate-700 sm:px-8">
          <p className="font-medium text-slate-900">
            Thank you for becoming a Referral Partner of DigWeb Expert.
          </p>
          <p>
            We truly appreciate your support and look forward to building a successful partnership
            together.
          </p>
          <p className="font-medium text-[#0B1426]">
            Welcome to the DigWeb Expert Partner Community!
          </p>

          <div className="pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#0B1426] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#13203B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1426]"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
