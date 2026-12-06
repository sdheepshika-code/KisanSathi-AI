import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import type { FarmProfile, OrchestrationResult } from '../../types/agri';
import {
  buildThreeRiskReasons,
  generate7DayForecastSeries,
} from '../../engine/agents';
import { formatInr } from '../../utils/format';
import { MinimalPriceLineChart } from '../charts/MinimalPriceLineChart';
import { CustomRiskBar } from '../CustomRiskBar';

interface RiskRadarPageProps {
  orchestration: OrchestrationResult;
  riskQuery: string;
  isAnalyzingRisk: boolean;
  analyzeError: string | null;
  onChangeRiskQuery: (value: string) => void;
  onAnalyzeCustomRisk: (query: string) => Promise<void>;
  onUpdateFieldConditions: (patch: Partial<FarmProfile>) => void;
  onForwardToDecision: () => void;
}

export function RiskRadarPage({
  orchestration,
  riskQuery,
  isAnalyzingRisk,
  analyzeError,
  onChangeRiskQuery,
  onAnalyzeCustomRisk,
  onUpdateFieldConditions,
  onForwardToDecision,
}: RiskRadarPageProps) {
  const [showTelemetry, setShowTelemetry] = useState(false);
  const { profile, risk } = orchestration;

  const reasons = buildThreeRiskReasons(profile, risk);
  const series = generate7DayForecastSeries(profile, risk.forecast7DayPrices);

  const riskLevelLabel =
    risk.riskScore >= 65
      ? 'High'
      : risk.riskScore >= 38
      ? 'Moderate'
      : 'Low';

  const headlineSentence =
    risk.verdictHeadlineEn && risk.source === 'gemini'
      ? risk.verdictHeadlineEn
      : `Primary risk is ${risk.primaryThreat} (${riskLevelLabel} level), putting ${formatInr(
          risk.estimatedLossInr
        )} of your ${profile.crop.toLowerCase()} income at risk.`;

  const firstPrice = series[0]?.priceInr ?? profile.currentMandiPrice;
  const lastPrice = series[series.length - 1]?.priceInr ?? profile.forecast7DayPrice;

  return (
    <div className="space-y-7 animate-fade-up">
      {/* Custom Risk Input Bar */}
      <CustomRiskBar
        profile={profile}
        riskQuery={riskQuery}
        isAnalyzing={isAnalyzingRisk}
        analyzeError={analyzeError}
        onChangeRiskQuery={onChangeRiskQuery}
        onAnalyzeCustomRisk={onAnalyzeCustomRisk}
        onUpdateFieldConditions={onUpdateFieldConditions}
      />

      {/* 1-Sentence Headline Summary */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <p className="text-xs font-medium text-[#C85A32]">
            1. Risk Agent · {profile.crop} ({profile.acres} acres)
            {profile.customRiskQuery
              ? ` · "${profile.customRiskQuery}"`
              : ''}
          </p>
          <h1 className="mt-2 text-2xl sm:text-[28px] font-semibold leading-snug text-[#1F2937] max-w-2xl text-balance">
            {headlineSentence}
          </h1>
        </div>

        <button
          type="button"
          onClick={onForwardToDecision}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2D6A4F] hover:bg-[#14281D] rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <span>Compare Solutions</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>

      {/* One-Glance Risk Meter */}
      <section
        aria-label="One-glance risk meter"
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-7"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <p className="text-sm font-medium text-slate-600">
              Primary Threat:{' '}
              <strong className="text-[#1F2937]">{risk.primaryThreat}</strong>
            </p>
          </div>
          <p className="text-2xl font-semibold font-mono tabular-nums text-[#C85A32]">
            {riskLevelLabel} ({risk.riskScore}%)
          </p>
        </div>

        <div
          className="w-full h-3 bg-[#F8F9F7] border border-[#E5E7EB] rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={risk.riskScore}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Risk severity meter"
        >
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${risk.riskScore}%`,
              backgroundColor:
                risk.riskScore >= 65
                  ? '#C85A32'
                  : risk.riskScore >= 38
                  ? '#D97706'
                  : '#2D6A4F',
            }}
          />
        </div>

        <div className="mt-2 flex justify-between text-xs text-slate-500">
          <span>Low</span>
          <span>Moderate</span>
          <span>High</span>
        </div>
      </section>

      {/* 3 Simple Reason Cards + One Clean Minimal Line Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-3">
          {reasons.map((reason, idx) => (
            <div
              key={`${reason.title}-${idx}`}
              className="bg-white border border-[#E5E7EB] rounded-2xl p-5 transition-all duration-200 hover:shadow-sm"
            >
              <p className="text-xs font-mono text-slate-400">0{idx + 1}</p>
              <h2 className="mt-1 text-base font-semibold text-[#1F2937]">
                {reason.title}
              </h2>
              <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                {reason.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-2xl p-6 flex flex-col justify-between">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#1F2937]">
              7-Day {profile.crop} Price Trend (₹/kg)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Projected daily price movement from today to Day 7
            </p>
          </div>
          <MinimalPriceLineChart
            data={series}
            strokeColor={firstPrice > lastPrice ? '#C85A32' : '#2D6A4F'}
          />
        </div>
      </div>

      {/* Collapsible Technical Weather & Field Telemetry Drawer */}
      <div className="border-t border-[#E5E7EB] pt-4">
        <button
          type="button"
          onClick={() => setShowTelemetry((prev) => !prev)}
          aria-expanded={showTelemetry}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-[#1F2937] cursor-pointer py-1"
        >
          <span>Technical Weather &amp; Field Telemetry</span>
          {showTelemetry ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        {showTelemetry && (
          <div className="mt-4 bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4 animate-fade-up">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <p className="text-slate-500">48h Rainfall</p>
                <p className="mt-1 font-mono tabular-nums font-semibold text-[#1F2937]">
                  {profile.rainfall48hMm} mm
                </p>
              </div>
              <div>
                <p className="text-slate-500">Max Temperature</p>
                <p className="mt-1 font-mono tabular-nums font-semibold text-[#1F2937]">
                  {profile.maxTempC}°C
                </p>
              </div>
              <div>
                <p className="text-slate-500">Relative Humidity</p>
                <p className="mt-1 font-mono tabular-nums font-semibold text-[#1F2937]">
                  {profile.humidityPct}%
                </p>
              </div>
              <div>
                <p className="text-slate-500">Pest Trap Count</p>
                <p className="mt-1 font-mono tabular-nums font-semibold text-[#1F2937]">
                  {profile.pestTrapCount} / trap
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-600 pt-3 border-t border-[#E5E7EB] leading-relaxed">
              {risk.reasoningEn}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
