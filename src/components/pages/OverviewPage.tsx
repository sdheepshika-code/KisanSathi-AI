import { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  UserCog,
} from 'lucide-react';
import type {
  AppPageId,
  FarmProfile,
  OrchestrationResult,
} from '../../types/agri';
import { buildCalmVerdictSummary } from '../../engine/agents';
import { formatInr, formatNumberIn } from '../../utils/format';
import { CustomRiskBar } from '../CustomRiskBar';

interface OverviewPageProps {
  orchestration: OrchestrationResult;
  riskQuery: string;
  isAnalyzingRisk: boolean;
  analyzeError: string | null;
  onChangeRiskQuery: (value: string) => void;
  onAnalyzeCustomRisk: (query: string) => Promise<void>;
  onUpdateFieldConditions: (patch: Partial<FarmProfile>) => void;
  onNavigate: (page: AppPageId) => void;
  onOpenEditModal: () => void;
}

export function OverviewPage({
  orchestration,
  riskQuery,
  isAnalyzingRisk,
  analyzeError,
  onChangeRiskQuery,
  onAnalyzeCustomRisk,
  onUpdateFieldConditions,
  onNavigate,
  onOpenEditModal,
}: OverviewPageProps) {
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  const { profile, risk, interventions, recoveryPlan } = orchestration;
  const activeOption =
    interventions.find((o) => o.id === recoveryPlan.selectedOptionId) ||
    interventions.find((o) => o.recommended) ||
    interventions[0];

  const verdictSentence = buildCalmVerdictSummary(orchestration);

  const isApproved =
    recoveryPlan.status === 'APPROVED_DISPATCHED' ||
    recoveryPlan.status === 'VERIFIED';
  const isVerified = recoveryPlan.status === 'VERIFIED';

  const stepperItems: Array<{
    page: AppPageId;
    label: string;
    state: 'done' | 'current' | 'pending';
    caption: string;
  }> = [
    {
      page: 'risk',
      label: 'Risk',
      state: 'done',
      caption: risk.primaryThreat,
    },
    {
      page: 'decision',
      label: 'Decision',
      state: 'done',
      caption: 'Plan Selected',
    },
    {
      page: 'recovery',
      label: 'Recovery',
      state: isApproved ? 'done' : 'current',
      caption:
        recoveryPlan.status === 'PENDING_APPROVAL'
          ? 'Awaiting Approval'
          : recoveryPlan.status === 'DECLINED'
          ? 'Declined'
          : 'Dispatched',
    },
    {
      page: 'verification',
      label: 'Verification',
      state: isVerified ? 'done' : isApproved ? 'current' : 'pending',
      caption: isVerified
        ? 'Logged'
        : isApproved
        ? 'Ready to Log'
        : 'Pending',
    },
  ];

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

      {/* Hero Verdict Banner */}
      <section
        aria-label="Farm situation verdict"
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8"
      >
        <p className="text-xs font-medium text-[#2D6A4F]">
          {profile.farmerName} · {profile.crop} ({profile.acres} acres) ·{' '}
          {profile.fpoRegion}
          {profile.customRiskQuery ? ` · Reported: "${profile.customRiskQuery}"` : ''}
        </p>
        <h1 className="mt-2.5 text-2xl sm:text-[32px] font-semibold leading-snug tracking-tight text-[#1F2937] max-w-3xl text-balance">
          {verdictSentence}
        </h1>
      </section>

      {/* 3 Clean Metric Cards */}
      <section
        aria-label="Key farm financial summary"
        className="grid grid-cols-1 md:grid-cols-3 gap-5"
      >
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 transition-all duration-200 hover:shadow-sm">
          <p className="text-sm font-medium text-slate-600">Crop Value at Risk</p>
          <p className="mt-3 text-3xl sm:text-4xl font-semibold font-mono tabular-nums text-[#C85A32]">
            {formatInr(risk.estimatedLossInr)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Out of {formatInr(risk.grossCropValueInr)} total harvest value
          </p>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 transition-all duration-200 hover:shadow-sm">
          <p className="text-sm font-medium text-slate-600">
            Recommended Action Cost
          </p>
          <p className="mt-3 text-3xl sm:text-4xl font-semibold font-mono tabular-nums text-[#1F2937]">
            {formatInr(activeOption.costInr)}
          </p>
          <p className="mt-2 text-xs text-slate-500">{activeOption.category}</p>
        </div>

        <div className="bg-white border border-[#2D6A4F]/40 rounded-2xl p-6 transition-all duration-200 hover:shadow-sm">
          <p className="text-sm font-medium text-[#2D6A4F]">
            Net Money Protected
          </p>
          <p className="mt-3 text-3xl sm:text-4xl font-semibold font-mono tabular-nums text-[#2D6A4F]">
            {formatInr(activeOption.netEconomicBenefitInr)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            After subtracting intervention cost
          </p>
        </div>
      </section>

      {/* Simple 4-Step Progress Stepper + Primary CTA */}
      <section
        aria-label="Recovery workflow progress"
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-7"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <ol className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-4">
            {stepperItems.map((step, index) => (
              <li key={step.page} className="min-w-0">
                <button
                  type="button"
                  onClick={() => onNavigate(step.page)}
                  className="w-full text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A4F] rounded-lg p-1 -m-1"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono shrink-0 ${
                        step.state === 'done'
                          ? 'bg-[#2D6A4F] text-white'
                          : step.state === 'current'
                          ? 'border-2 border-[#2D6A4F] text-[#2D6A4F] font-semibold'
                          : 'border border-slate-300 text-slate-400'
                      }`}
                    >
                      {step.state === 'done' ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <span className="text-sm font-semibold text-[#1F2937] group-hover:text-[#2D6A4F] transition-colors">
                      {step.label}
                    </span>
                  </div>
                  <p className="mt-1 pl-8 text-xs text-slate-500 truncate">
                    {step.caption}
                  </p>
                </button>
              </li>
            ))}
          </ol>

          <button
            type="button"
            onClick={() =>
              onNavigate(isApproved ? 'verification' : 'recovery')
            }
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#2D6A4F] hover:bg-[#14281D] rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>
              {isVerified
                ? 'View Verified Outcome'
                : isApproved
                ? 'Log Harvest Outcome'
                : 'Review & Approve Plan'}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Collapsible Technical Details Drawer */}
      <div className="border-t border-[#E5E7EB] pt-4">
        <button
          type="button"
          onClick={() => setShowTechnicalDetails((prev) => !prev)}
          aria-expanded={showTechnicalDetails}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-[#1F2937] cursor-pointer py-1"
        >
          <span>View Technical Details</span>
          {showTechnicalDetails ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        {showTechnicalDetails && (
          <div className="mt-4 bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4 animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5E7EB]">
              <p className="text-sm font-semibold text-[#1F2937]">
                Underlying Farm &amp; Field Parameters
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#2D6A4F] bg-[#F8F9F7] hover:bg-slate-200/70 border border-[#E5E7EB] rounded-lg cursor-pointer"
                >
                  <UserCog className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit Farmer Profile</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenEditModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1F2937] bg-[#F8F9F7] hover:bg-slate-200/70 border border-[#E5E7EB] rounded-lg cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Adjust Simulation Inputs</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <p className="text-slate-500">Expected Yield</p>
                <p className="mt-1 font-mono tabular-nums font-semibold text-[#1F2937]">
                  {formatNumberIn(profile.expectedYieldKg)} kg
                </p>
              </div>
              <div>
                <p className="text-slate-500">Mandi → 7-Day Price</p>
                <p className="mt-1 font-mono tabular-nums font-semibold text-[#1F2937]">
                  ₹{profile.currentMandiPrice}/kg → ₹{profile.forecast7DayPrice}
                  /kg
                </p>
              </div>
              <div>
                <p className="text-slate-500">48h Rain &amp; Humidity</p>
                <p className="mt-1 font-mono tabular-nums font-semibold text-[#1F2937]">
                  {profile.rainfall48hMm} mm · {profile.humidityPct}% RH
                </p>
              </div>
              <div>
                <p className="text-slate-500">Pest Trap Count</p>
                <p className="mt-1 font-mono tabular-nums font-semibold text-[#1F2937]">
                  {profile.pestTrapCount} / trap
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
