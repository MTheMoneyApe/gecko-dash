import React from 'react';
import type { TranslationDict } from '../i18n/translations';
import {
  HelpCircle,
  X,
  Wallet,
  Gamepad2,
  Fuel,
  Bug,
  Swords,
  Play,
} from 'lucide-react';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
  t: TranslationDict;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({
  isOpen,
  onClose,
  t,
}) => {
  if (!isOpen) return null;

  const blocks = [
    {
      icon: <Wallet className="h-5 w-5 text-[#22c55e] shrink-0" />,
      borderClass: 'border-[#22c55e]/60',
      title: t.howToPlay.b1Title,
      desc: t.howToPlay.b1Desc,
      badge: 'F2P / WALLET',
    },
    {
      icon: <Gamepad2 className="h-5 w-5 text-cyan-300 shrink-0" />,
      borderClass: 'border-cyan-400/60',
      title: t.howToPlay.b2Title,
      desc: t.howToPlay.b2Desc,
      badge: '5 LANES',
    },
    {
      icon: <Fuel className="h-5 w-5 text-amber-300 shrink-0" />,
      borderClass: 'border-amber-400/60',
      title: t.howToPlay.b3Title,
      desc: t.howToPlay.b3Desc,
      badge: '+24H / -24H',
    },
    {
      icon: <Bug className="h-5 w-5 text-emerald-300 shrink-0" />,
      borderClass: 'border-emerald-400/60',
      title: t.howToPlay.b4Title,
      desc: t.howToPlay.b4Desc,
      badge: 'ALPHA PODS',
    },
    {
      icon: <Swords className="h-5 w-5 text-purple-300 shrink-0" />,
      borderClass: 'border-purple-400/60',
      title: t.howToPlay.b5Title,
      desc: t.howToPlay.b5Desc,
      badge: '2–5P PVP',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="pixel-box-green bg-[#0f172a] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-[#22c55e] shrink-0" />
              <h2 className="font-pixel text-xs sm:text-sm text-[#22c55e]">
                {t.howToPlay.title}
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">{t.howToPlay.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-slate-900 border border-slate-700 text-slate-300 hover:text-white px-2.5 py-1.5 text-xs flex items-center gap-1 cursor-pointer"
            aria-label={t.howToPlay.close}
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.howToPlay.close}</span>
          </button>
        </div>

        <div className="space-y-3">
          {blocks.map((b) => (
            <div
              key={b.title}
              className={`bg-[#090d16] border-2 ${b.borderClass} p-3.5 flex items-start gap-3`}
            >
              <div className="p-2 bg-slate-900 border border-slate-800 shrink-0">
                {b.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-pixel text-[10px] sm:text-[11px] text-white">
                    {b.title}
                  </h3>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 bg-slate-900 border border-slate-700 text-slate-300">
                    {b.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  {b.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#22c55e] border-2 border-emerald-300 text-[#090d16] px-5 py-2.5 font-pixel text-[11px] flex items-center gap-2 hover:bg-emerald-400 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{t.howToPlay.readyBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
