import React from 'react';
import type { TokenFuel } from '../types/game';
import { Fuel, TrendingUp, TrendingDown, Sliders } from 'lucide-react';

interface TokenFuelPanelProps {
  tokens: TokenFuel[];
  selectedSymbol: string;
  onSelectToken: (symbol: string) => void;
  simulatedChangePct: number;
  onChangeSimulatedPct: (val: number) => void;
}

export const TokenFuelPanel: React.FC<TokenFuelPanelProps> = ({
  tokens,
  selectedSymbol,
  onSelectToken,
  simulatedChangePct,
  onChangeSimulatedPct,
}) => {
  const isPositive = simulatedChangePct >= 0;

  return (
    <section className="pixel-box-purple bg-[#0f172a] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Fuel className="h-4 w-4 text-[#9333ea]" />
          <h2 className="font-pixel text-xs sm:text-sm text-white">
            TOKEN FUEL (MOTOR LONG TAIL COINGECKO)
          </h2>
        </div>
        <span
          className={`text-xs font-bold px-2 py-0.5 border ${
            isPositive
              ? 'border-[#22c55e] bg-[#22c55e]/15 text-[#22c55e]'
              : 'border-rose-500 bg-rose-500/15 text-rose-400'
          }`}
        >
          1h Velocity: {isPositive ? '+' : ''}
          {simulatedChangePct.toFixed(1)}%
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {tokens.map((token) => {
          const selected = token.symbol === selectedSymbol;
          const pos = token.change1hPct >= 0;
          return (
            <button
              key={token.symbol}
              type="button"
              onClick={() => {
                onSelectToken(token.symbol);
                onChangeSimulatedPct(token.change1hPct);
              }}
              className={`p-2.5 border-2 text-left transition cursor-pointer ${
                selected
                  ? 'border-[#9333ea] bg-[#090d16] shadow-[3px_3px_0px_#3b0764]'
                  : 'border-slate-700 bg-[#090d16]/70 hover:border-slate-500'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-white">{token.symbol}</span>
                <span
                  className={`text-[11px] font-bold flex items-center gap-0.5 ${
                    pos ? 'text-[#22c55e]' : 'text-rose-400'
                  }`}
                >
                  {pos ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {pos ? '+' : ''}
                  {token.change1hPct}%
                </span>
              </div>
              <div className="text-[10px] text-slate-400 truncate mt-0.5">{token.name}</div>
              <div className="text-[9px] text-slate-500 mt-1">
                MCap: {token.marketCap}
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Demo Pump/Dump Simulator Slider */}
      <div className="mt-3 pt-3 border-t border-slate-800">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="flex items-center gap-1.5 text-slate-300 font-semibold">
            <Sliders className="h-3.5 w-3.5 text-[#22c55e]" />
            Simulador Demo Pump / Dump (1h %)
          </span>
          <span className="text-[11px] text-slate-400">
            Rango: -35% (Dump) a +50% (Long Tail Pump)
          </span>
        </div>
        <input
          type="range"
          min={-35}
          max={50}
          step={0.5}
          value={simulatedChangePct}
          onChange={(e) => onChangeSimulatedPct( parseFloat(e.target.value) )}
          className="w-full accent-[#9333ea] cursor-pointer"
        />
      </div>
    </section>
  );
};
