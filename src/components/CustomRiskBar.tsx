import { useState, type FormEvent } from 'react';
import { Loader2, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { FarmProfile } from '../types/agri';
import { CUSTOM_RISK_SUGGESTIONS } from '../engine/presets';

interface CustomRiskBarProps {
  profile: FarmProfile;
  riskQuery: string;
  isAnalyzing: boolean;
  analyzeError: string | null;
  onChangeRiskQuery: (value: string) => void;
  onAnalyzeCustomRisk: (query: string) => Promise<void>;
  onUpdateFieldConditions: (patch: Partial<FarmProfile>) => void;
}

export function CustomRiskBar({
  profile,
  riskQuery,
  isAnalyzing,
  analyzeError,
  onChangeRiskQuery,
  onAnalyzeCustomRisk,
  onUpdateFieldConditions,
}: CustomRiskBarProps) {
  const [showSliders, setShowSliders] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!riskQuery.trim() || isAnalyzing) return;
    await onAnalyzeCustomRisk(riskQuery.trim());
  };

  const handleSuggestionClick = async (suggestion: string) => {
    onChangeRiskQuery(suggestion);
    if (!isAnalyzing) {
      await onAnalyzeCustomRisk(suggestion);
    }
  };

  return (
    <section
      aria-label="Report or analyze any farm risk"
      className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#1F2937]">
            Report / Analyze Any Farm Risk
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tailored for {profile.crop} ({profile.acres} acres) ·{' '}
            {profile.fpoRegion}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowSliders((prev) => !prev)}
          aria-expanded={showSliders}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-[#F8F9F7] hover:bg-slate-200/70 border border-[#E5E7EB] rounded-lg transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {showSliders ? 'Hide Weather & Price Sliders' : 'Field & Price Sliders'}
          </span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <label htmlFor="custom-risk-input" className="sr-only">
            Describe any farm or market risk
          </label>
          <input
            id="custom-risk-input"
            type="text"
            value={riskQuery}
            onChange={(e) => onChangeRiskQuery(e.target.value)}
            placeholder={`Describe any issue on your ${profile.crop.toLowerCase()} field (e.g. "Yellow leaf curl virus spreading on 1 acre")`}
            className="w-full px-4 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] bg-white"
          />
        </div>
        <button
          type="submit"
          disabled={isAnalyzing || !riskQuery.trim()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#14281D] hover:bg-[#2D6A4F] disabled:opacity-55 rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Analyze Risk</span>
            </>
          )}
        </button>
      </form>

      {/* Quick-Select Example Risks */}
      <div className="flex flex-wrap gap-2">
        {CUSTOM_RISK_SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={isAnalyzing}
            onClick={() => handleSuggestionClick(suggestion)}
            className={`px-3 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer disabled:opacity-55 ${
              riskQuery === suggestion
                ? 'bg-[#2D6A4F]/10 border-[#2D6A4F]/40 text-[#14281D] font-medium'
                : 'bg-[#F8F9F7] border-[#E5E7EB] text-slate-600 hover:text-[#1F2937] hover:bg-slate-200/60'
            }`}
          >
            {suggestion}
          </button>
        ))}
      </div>

      {/* Optional Weather & Market Sliders */}
      {showSliders && (
        <div className="pt-4 border-t border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-fade-up">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="slider-rainfall" className="text-slate-600">
                48h Rainfall
              </label>
              <span className="font-mono tabular-nums font-medium text-[#1F2937]">
                {profile.rainfall48hMm} mm
              </span>
            </div>
            <input
              id="slider-rainfall"
              type="range"
              min="0"
              max="160"
              value={profile.rainfall48hMm}
              onChange={(e) =>
                onUpdateFieldConditions({
                  rainfall48hMm: Number(e.target.value),
                })
              }
              className="w-full accent-[#2D6A4F]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="slider-temp" className="text-slate-600">
                Max Temperature
              </label>
              <span className="font-mono tabular-nums font-medium text-[#1F2937]">
                {profile.maxTempC}°C
              </span>
            </div>
            <input
              id="slider-temp"
              type="range"
              min="10"
              max="48"
              value={profile.maxTempC}
              onChange={(e) =>
                onUpdateFieldConditions({ maxTempC: Number(e.target.value) })
              }
              className="w-full accent-[#2D6A4F]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="slider-humidity" className="text-slate-600">
                Humidity
              </label>
              <span className="font-mono tabular-nums font-medium text-[#1F2937]">
                {profile.humidityPct}%
              </span>
            </div>
            <input
              id="slider-humidity"
              type="range"
              min="20"
              max="100"
              value={profile.humidityPct}
              onChange={(e) =>
                onUpdateFieldConditions({ humidityPct: Number(e.target.value) })
              }
              className="w-full accent-[#2D6A4F]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="slider-pest" className="text-slate-600">
                Pest Trap Count
              </label>
              <span className="font-mono tabular-nums font-medium text-[#1F2937]">
                {profile.pestTrapCount}/trap
              </span>
            </div>
            <input
              id="slider-pest"
              type="range"
              min="0"
              max="60"
              value={profile.pestTrapCount}
              onChange={(e) =>
                onUpdateFieldConditions({
                  pestTrapCount: Number(e.target.value),
                })
              }
              className="w-full accent-[#2D6A4F]"
            />
          </div>

          <div>
            <label
              htmlFor="slider-mandi-price"
              className="block text-xs text-slate-600 mb-1"
            >
              Current Price (₹/kg)
            </label>
            <input
              id="slider-mandi-price"
              type="number"
              min="1"
              step="0.5"
              value={profile.currentMandiPrice}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (Number.isFinite(val) && val > 0) {
                  onUpdateFieldConditions({ currentMandiPrice: val });
                }
              }}
              className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-lg"
            />
          </div>

          <div>
            <label
              htmlFor="slider-forecast-price"
              className="block text-xs text-slate-600 mb-1"
            >
              Expected 7-Day Price (₹/kg)
            </label>
            <input
              id="slider-forecast-price"
              type="number"
              min="0.5"
              step="0.5"
              value={profile.forecast7DayPrice}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (Number.isFinite(val) && val > 0) {
                  onUpdateFieldConditions({ forecast7DayPrice: val });
                }
              }}
              className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-lg"
            />
          </div>
        </div>
      )}

      {analyzeError && (
        <p
          role="alert"
          className="text-xs font-medium text-[#C85A32] bg-[#C85A32]/8 border border-[#C85A32]/25 rounded-lg px-3 py-2"
        >
          {analyzeError}
        </p>
      )}
    </section>
  );
}
