import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Languages,
  Sprout,
  Truck,
} from 'lucide-react';
import type { OrchestrationResult, SummaryLanguage } from '../../types/agri';
import { formatInr } from '../../utils/format';

interface RecoveryHubPageProps {
  orchestration: OrchestrationResult;
  language: SummaryLanguage;
  onChangeLanguage: (lang: SummaryLanguage) => void;
  onApprovePlan: () => void;
  onDeclinePlan: () => void;
  onReopenPlan: () => void;
  onProceedToVerification: () => void;
}

export function RecoveryHubPage({
  orchestration,
  language,
  onChangeLanguage,
  onApprovePlan,
  onDeclinePlan,
  onReopenPlan,
  onProceedToVerification,
}: RecoveryHubPageProps) {
  const [justApproved, setJustApproved] = useState(false);
  const { profile, recoveryPlan } = orchestration;

  const isPending = recoveryPlan.status === 'PENDING_APPROVAL';
  const isApproved =
    recoveryPlan.status === 'APPROVED_DISPATCHED' ||
    recoveryPlan.status === 'VERIFIED';
  const isDeclined = recoveryPlan.status === 'DECLINED';

  const handleApproveClick = () => {
    setJustApproved(true);
    onApprovePlan();
  };

  const headlineSentence = isApproved
    ? `Recovery Dispatched: ${recoveryPlan.transport.fleetName} and ${recoveryPlan.buyer.name} are confirmed for your ${profile.crop.toLowerCase()} harvest.`
    : isDeclined
    ? `Recovery plan declined. No pickup or buyer commitment has been dispatched.`
    : `Your logistics partner, storage, and buyer are ready—review and approve to protect ${formatInr(
        recoveryPlan.expectedSavingsInr
      )}.`;

  const routeSteps = [
    {
      label: 'Your Farm',
      partner: profile.farmerName,
      detail: `${profile.crop} · ${profile.acres} acres`,
      icon: Sprout,
    },
    {
      label:
        recoveryPlan.partnerStepLabel || 'Logistics / Treatment Partner',
      partner:
        recoveryPlan.partnerName ||
        (recoveryPlan.coldStorage
          ? recoveryPlan.coldStorage.facilityName
          : recoveryPlan.transport.fleetName),
      detail:
        recoveryPlan.partnerDetail ||
        `Dispatch in ${recoveryPlan.transport.etaHours} hours via ${recoveryPlan.transport.fleetName}`,
      icon: Truck,
    },
    {
      label: recoveryPlan.buyerStepLabel || 'Confirmed Buyer / Storage',
      partner: recoveryPlan.buyer.name,
      detail: `${formatInr(recoveryPlan.buyer.offeredPricePerKg)}/kg · ${
        recoveryPlan.buyer.pickupWindow
      }`,
      icon: Building2,
    },
  ];

  return (
    <div className="space-y-8 animate-fade-up">
      {/* 1-Sentence Headline Summary */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-7">
        <p className="text-xs font-medium text-[#2D6A4F]">
          3. Recovery Agent · Farmer Approval Hub
        </p>
        <h1 className="mt-2 text-2xl sm:text-[28px] font-semibold leading-snug text-[#1F2937] max-w-3xl text-balance">
          {headlineSentence}
        </h1>
      </section>

      {/* Simple 3-Step Visual Route */}
      <section
        aria-label="3-step recovery route"
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-7"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {routeSteps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.label}
                className="relative flex items-start gap-3.5"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                    isApproved
                      ? 'bg-[#2D6A4F] text-white border-[#2D6A4F]'
                      : 'bg-[#F8F9F7] text-[#1F2937] border-[#E5E7EB]'
                  } transition-colors duration-300`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-500">
                    {idx + 1}. {step.label}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#1F2937]">
                    {step.partner}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">{step.detail}</p>
                </div>
                {idx < routeSteps.length - 1 && (
                  <ArrowRight
                    className="hidden md:block w-4 h-4 text-slate-300 shrink-0 mt-3"
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Clean Farmer Consent Card */}
      <section
        aria-labelledby="farmer-consent-heading"
        data-testid="farmer-consent-card"
        className={`bg-white rounded-2xl p-6 sm:p-8 border transition-all duration-300 ${
          isApproved
            ? `border-[#2D6A4F] ${justApproved ? 'animate-emerald-pulse' : ''}`
            : isDeclined
            ? 'border-[#C85A32]/60'
            : 'border-[#E5E7EB]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-3">
            {isApproved && (
              <svg
                viewBox="0 0 28 28"
                className="w-7 h-7 shrink-0"
                aria-hidden="true"
              >
                <circle cx="14" cy="14" r="13" fill="#2D6A4F" />
                <path
                  d="M8.5 14.5L12.2 18.2L19.5 10.5"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-checkmark-draw"
                />
              </svg>
            )}
            <div>
              <h2
                id="farmer-consent-heading"
                className="text-lg font-semibold text-[#1F2937]"
              >
                {isPending && 'Awaiting Your Approval'}
                {isApproved && 'Recovery Dispatched'}
                {isDeclined && 'Plan Declined'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {recoveryPlan.selectedOptionName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isApproved && (
              <span className="savings-shimmer px-3 py-1 text-xs font-semibold text-[#78350F] border border-amber-300/70 rounded-lg">
                Savings Locked · {formatInr(recoveryPlan.expectedSavingsInr)}
              </span>
            )}

            {/* English | हिन्दी Toggle */}
            <div
              role="group"
              aria-label="Farmer consent summary language"
              className="inline-flex items-center gap-1 p-1 bg-[#F8F9F7] border border-[#E5E7EB] rounded-lg"
            >
              <Languages
                className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-1"
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => onChangeLanguage('en')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  language === 'en'
                    ? 'bg-white text-[#1F2937] shadow-xs'
                    : 'text-slate-600 hover:text-[#1F2937]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onChangeLanguage('hi')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  language === 'hi'
                    ? 'bg-white text-[#1F2937] shadow-xs'
                    : 'text-slate-600 hover:text-[#1F2937]'
                }`}
              >
                हिन्दी
              </button>
            </div>
          </div>
        </div>

        {/* Concise Summary Copy */}
        <div className="py-5">
          <p className="text-xs font-medium text-slate-500 mb-2">
            {language === 'hi'
              ? 'किसान सारांश (सरल हिन्दी)'
              : 'Plain-Language Farmer Summary'}
          </p>
          <p className="text-base text-[#1F2937] leading-relaxed max-w-3xl">
            {language === 'hi' ? recoveryPlan.summaryHi : recoveryPlan.summaryEn}
          </p>
        </div>

        {/* Consent Action Buttons */}
        <div className="pt-5 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm text-slate-600">
            Action Cost{' '}
            <strong className="font-mono tabular-nums text-[#1F2937]">
              {formatInr(recoveryPlan.totalInterventionCostInr)}
            </strong>{' '}
            · Net Protected{' '}
            <strong className="font-mono tabular-nums text-[#2D6A4F]">
              {formatInr(recoveryPlan.expectedSavingsInr)}
            </strong>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isPending && (
              <>
                <button
                  type="button"
                  onClick={onDeclinePlan}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-[#E5E7EB] hover:bg-[#F8F9F7] rounded-xl transition-colors cursor-pointer"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={handleApproveClick}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-[#14281D] hover:bg-[#2D6A4F] rounded-xl transition-colors cursor-pointer"
                >
                  Approve Recovery Plan
                </button>
              </>
            )}

            {isDeclined && (
              <button
                type="button"
                onClick={onReopenPlan}
                className="px-5 py-2.5 text-sm font-medium text-[#1F2937] bg-[#F8F9F7] border border-[#E5E7EB] hover:bg-slate-200/70 rounded-xl transition-colors cursor-pointer"
              >
                Review Plan Again
              </button>
            )}

            {isApproved && (
              <button
                type="button"
                onClick={onProceedToVerification}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2D6A4F] hover:bg-[#14281D] rounded-xl transition-colors cursor-pointer"
              >
                <span>Open Verification Agent</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
