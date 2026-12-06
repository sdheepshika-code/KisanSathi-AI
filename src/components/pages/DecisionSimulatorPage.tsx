import { useState } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronUp } from 'lucide-react';
import type { OrchestrationResult } from '../../types/agri';
import { formatInr, formatRoi } from '../../utils/format';

interface DecisionSimulatorPageProps {
  orchestration: OrchestrationResult;
  onSelectOption: (optionId: string) => void;
  onForwardToRecovery: () => void;
}

export function DecisionSimulatorPage({
  orchestration,
  onSelectOption,
  onForwardToRecovery,
}: DecisionSimulatorPageProps) {
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  const { interventions, calibration, recoveryPlan, risk } = orchestration;
  const recommendedOption =
    interventions.find((o) => o.id === recoveryPlan.selectedOptionId) ||
    interventions.find((o) => o.recommended) ||
    interventions[0];

  const headlineSentence = `Taking "${recommendedOption.name}" protects ${formatInr(
    recommendedOption.netEconomicBenefitInr
  )} net profit, compared to losing ${formatInr(
    risk.estimatedLossInr
  )} by waiting.`;

  return (
    <div className="space-y-8 animate-fade-up">
      {/* 1-Sentence Headline Summary */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-7">
        <p className="text-xs font-medium text-[#2D6A4F]">
          2. Decision Agent · {risk.primaryThreat}
        </p>
        <h1 className="mt-2 text-2xl sm:text-[28px] font-semibold leading-snug text-[#1F2937] max-w-3xl text-balance">
          {headlineSentence}
        </h1>
      </section>

      {/* Side-by-Side Comparison (2 Options Only) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card A: Recommended Action */}
        <section
          aria-label="Recommended action"
          className="bg-white border-2 border-[#2D6A4F] rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-200 hover:shadow-sm"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#2D6A4F]">
                Recommended Action
              </span>
              <span className="text-xs font-mono text-[#2D6A4F]">
                {formatRoi(recommendedOption.roiMultiplier)} return
              </span>
            </div>

            <h2 className="mt-2.5 text-xl font-semibold text-[#1F2937]">
              {recommendedOption.name}
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {recommendedOption.description}
            </p>

            <div className="mt-6 pt-5 border-t border-[#E5E7EB] grid grid-cols-3 gap-3">
              <div>
                <p className="text-xs text-slate-500">Cost</p>
                <p className="mt-1 text-lg sm:text-xl font-semibold font-mono tabular-nums text-[#1F2937] whitespace-nowrap">
                  {formatInr(recommendedOption.costInr)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Money Saved</p>
                <p className="mt-1 text-lg sm:text-xl font-semibold font-mono tabular-nums text-[#1F2937] whitespace-nowrap">
                  {formatInr(recommendedOption.expectedSavedValueInr)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#2D6A4F] font-medium">Net Profit</p>
                <p className="mt-1 text-lg sm:text-xl font-semibold font-mono tabular-nums text-[#2D6A4F] whitespace-nowrap">
                  {formatInr(recommendedOption.netEconomicBenefitInr)}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onForwardToRecovery}
            className="mt-7 w-full inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#2D6A4F] hover:bg-[#14281D] rounded-xl transition-colors cursor-pointer"
          >
            <span>Proceed with Recommended Plan</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>

        {/* Card B: Alternative / Take No Action */}
        <section
          aria-label="Alternative take no action comparison"
          className="bg-[#F8F9F7] border border-[#E5E7EB] rounded-2xl p-6 sm:p-7 flex flex-col justify-between"
        >
          <div>
            <span className="text-xs font-medium text-slate-500">
              Alternative / Take No Action
            </span>
            <h2 className="mt-2.5 text-xl font-semibold text-slate-700">
              Wait &amp; Leave Unprotected
            </h2>
            <p className="mt-2 text-sm text-slate-500 leading-relaxed">
              Waiting without intervention, storage buffering, or buyer protection
              leaves your harvest exposed to {risk.primaryThreat.toLowerCase()}.
            </p>

            <div className="mt-6 pt-5 border-t border-[#E5E7EB] grid grid-cols-3 gap-3">
              <div>
                <p className="text-xs text-slate-500">Action Cost</p>
                <p className="mt-1 text-lg sm:text-xl font-semibold font-mono tabular-nums text-slate-600 whitespace-nowrap">
                  ₹0
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Money Saved</p>
                <p className="mt-1 text-lg sm:text-xl font-semibold font-mono tabular-nums text-slate-600 whitespace-nowrap">
                  ₹0
                </p>
              </div>
              <div>
                <p className="text-xs text-[#C85A32] font-medium">
                  Projected Loss
                </p>
                <p className="mt-1 text-lg sm:text-xl font-semibold font-mono tabular-nums text-[#C85A32] whitespace-nowrap">
                  -{formatInr(risk.estimatedLossInr)}
                </p>
              </div>
            </div>
          </div>

          <p className="mt-7 text-xs text-slate-500">
            Choosing this leaves {risk.projectedLossPct}% of your crop value
            unprotected.
          </p>
        </section>
      </div>

      {/* Collapsible Technical Details Drawer */}
      <div className="border-t border-[#E5E7EB] pt-4">
        <button
          type="button"
          onClick={() => setShowTechnicalDetails((prev) => !prev)}
          aria-expanded={showTechnicalDetails}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-[#1F2937] cursor-pointer py-1"
        >
          <span>View Technical Details (All 3 Evaluated Options)</span>
          {showTechnicalDetails ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        {showTechnicalDetails && (
          <div className="mt-4 bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4 animate-fade-up">
            <p className="text-xs text-slate-600">{calibration.insightEn}</p>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E5E7EB] text-xs font-medium text-slate-500">
                    <th className="py-2 pr-4">Option</th>
                    <th className="py-2 px-3 text-right">Cost</th>
                    <th className="py-2 px-3 text-right">Saved</th>
                    <th className="py-2 px-3 text-right">Net Profit</th>
                    <th className="py-2 pl-3 text-right">Select</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {interventions.map((opt) => {
                    const isSelected = opt.id === recommendedOption.id;
                    return (
                      <tr key={opt.id}>
                        <td className="py-3 pr-4 font-medium text-[#1F2937]">
                          {opt.name}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                          {formatInr(opt.costInr)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#1F2937]">
                          {formatInr(opt.expectedSavedValueInr)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#2D6A4F]">
                          {formatInr(opt.netEconomicBenefitInr)}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => onSelectOption(opt.id)}
                            className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                              isSelected
                                ? 'bg-[#2D6A4F] text-white'
                                : 'bg-[#F8F9F7] text-[#1F2937] border border-[#E5E7EB] hover:bg-slate-200/70'
                            }`}
                          >
                            {isSelected && (
                              <Check className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>{isSelected ? 'Selected' : 'Choose'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
