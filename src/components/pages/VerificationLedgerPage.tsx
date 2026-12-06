import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import type { LedgerEntry, OrchestrationResult } from '../../types/agri';
import { calculateVerificationMetrics } from '../../engine/agents';
import { formatDateShort, formatInr } from '../../utils/format';

interface VerificationLedgerPageProps {
  orchestration: OrchestrationResult;
  ledger: LedgerEntry[];
  isLoadingLedger: boolean;
  ledgerError: string | null;
  onGoToRecovery: () => void;
  onLogVerification: (payload: {
    actualCostInr: number;
    actualSavedInr: number;
    notes: string;
  }) => Promise<void>;
}

export function VerificationLedgerPage({
  orchestration,
  ledger,
  isLoadingLedger,
  ledgerError,
  onGoToRecovery,
  onLogVerification,
}: VerificationLedgerPageProps) {
  const activeOption =
    orchestration.interventions.find(
      (opt) => opt.id === orchestration.recoveryPlan.selectedOptionId
    ) ||
    orchestration.interventions.find((opt) => opt.recommended) ||
    orchestration.interventions[0];

  const [actualCostInput, setActualCostInput] = useState<string>(() =>
    String(activeOption.costInr)
  );
  const [actualSavedInput, setActualSavedInput] = useState<string>(() =>
    String(Math.round(activeOption.expectedSavedValueInr * 1.04))
  );
  const [notes, setNotes] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [lastLoggedRunId, setLastLoggedRunId] = useState<string | null>(null);

  const [trackedKey, setTrackedKey] = useState<string>(
    `${orchestration.runId}:${activeOption.id}`
  );
  const currentKey = `${orchestration.runId}:${activeOption.id}`;
  if (trackedKey !== currentKey) {
    setTrackedKey(currentKey);
    setActualCostInput(String(activeOption.costInr));
    setActualSavedInput(
      String(Math.round(activeOption.expectedSavedValueInr * 1.04))
    );
    setNotes('');
    setFormError(null);
  }

  const isDispatched =
    orchestration.recoveryPlan.status === 'APPROVED_DISPATCHED';
  const isVerified =
    orchestration.recoveryPlan.status === 'VERIFIED' ||
    lastLoggedRunId === orchestration.runId;

  const parsedCost = Number(actualCostInput);
  const parsedSaved = Number(actualSavedInput);
  const safeCost = Number.isFinite(parsedCost) && parsedCost >= 0 ? parsedCost : 0;
  const safeSaved =
    Number.isFinite(parsedSaved) && parsedSaved >= 0 ? parsedSaved : 0;

  const metrics = calculateVerificationMetrics(
    activeOption.costInr,
    activeOption.expectedSavedValueInr,
    safeCost,
    safeSaved
  );

  const headlineSentence = isVerified
    ? `Verified: actual net savings of ${formatInr(
        metrics.actualNetBenefitInr
      )} have been saved to the local FPO ledger.`
    : isDispatched
    ? `Compare expected savings (${formatInr(
        metrics.predictedNetBenefitInr
      )}) against actual realized results below.`
    : `Approve the recovery plan first so expected savings can be verified against actual harvest results.`;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (
      !Number.isFinite(parsedCost) ||
      parsedCost < 0 ||
      actualCostInput.trim() === ''
    ) {
      setFormError('Enter a valid Actual Cost.');
      return;
    }
    if (
      !Number.isFinite(parsedSaved) ||
      parsedSaved < 0 ||
      actualSavedInput.trim() === ''
    ) {
      setFormError('Enter a valid Actual Saved Revenue.');
      return;
    }

    setFormError(null);
    setIsSubmitting(true);
    try {
      await onLogVerification({
        actualCostInr: parsedCost,
        actualSavedInr: parsedSaved,
        notes: notes.trim(),
      });
      setLastLoggedRunId(orchestration.runId);
    } catch {
      setFormError('Could not save verification record. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-up">
      {/* 1-Sentence Headline Summary */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-7">
        <p className="text-xs font-medium text-[#2D6A4F]">
          4. Verification Agent · Local Ledger
        </p>
        <h1 className="mt-2 text-2xl sm:text-[28px] font-semibold leading-snug text-[#1F2937] max-w-3xl text-balance">
          {headlineSentence}
        </h1>
      </section>

      {/* Outcome Summary Card */}
      <section
        aria-label="Outcome summary"
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-7"
      >
        {!isDispatched && !isVerified ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#1F2937]">
                Plan Approval Required First
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Once you approve the plan in Recovery Agent, you can record
                actual realized savings here.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToRecovery}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2D6A4F] hover:bg-[#14281D] rounded-xl transition-colors cursor-pointer shrink-0"
            >
              <span>Go to Recovery Agent</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Simple Expected vs Actual Comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-[#E5E7EB]">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Expected Savings
                </p>
                <p className="mt-2 text-3xl sm:text-4xl font-semibold font-mono tabular-nums text-[#1F2937]">
                  {formatInr(metrics.predictedNetBenefitInr)}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-[#2D6A4F]">
                  Actual Realized Savings
                </p>
                <p className="mt-2 text-3xl sm:text-4xl font-semibold font-mono tabular-nums text-[#2D6A4F]">
                  {formatInr(metrics.actualNetBenefitInr)}
                </p>
              </div>
            </div>

            {isVerified ? (
              <div className="flex items-center gap-2.5 text-sm font-medium text-[#2D6A4F]">
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>
                  Outcome recorded in local farm history below.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="actualCostInr"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Actual Cost (INR)
                    </label>
                    <input
                      id="actualCostInr"
                      type="number"
                      min="0"
                      step="50"
                      value={actualCostInput}
                      onChange={(e) => setActualCostInput(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="actualSavedInr"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Actual Saved Revenue (INR)
                    </label>
                    <input
                      id="actualSavedInr"
                      type="number"
                      min="0"
                      step="100"
                      value={actualSavedInput}
                      onChange={(e) => setActualSavedInput(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="verificationNotes"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Notes (Optional)
                    </label>
                    <input
                      id="verificationNotes"
                      type="text"
                      placeholder="e.g. Direct buyer settled on time"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                    />
                  </div>
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-[#C85A32]">
                    {formError}
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2.5 text-sm font-semibold text-white bg-[#2D6A4F] hover:bg-[#14281D] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                  >
                    {isSubmitting ? 'Saving...' : 'Log Verified Outcome'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </section>

      {/* Clean Minimal 4-Column History Table */}
      <section
        aria-labelledby="history-table-heading"
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-7"
      >
        <div className="pb-4 border-b border-[#E5E7EB] flex items-baseline justify-between gap-2">
          <h2
            id="history-table-heading"
            className="text-base font-semibold text-[#1F2937]"
          >
            Verified Local Farm Outcomes
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {ledger.length} records
          </span>
        </div>

        {ledgerError && (
          <p className="mt-3 text-xs text-[#C85A32]">{ledgerError}</p>
        )}

        {isLoadingLedger ? (
          <div className="py-6 space-y-2.5" aria-busy="true">
            <div className="h-8 bg-[#F8F9F7] rounded animate-pulse" />
            <div className="h-8 bg-[#F8F9F7] rounded animate-pulse" />
          </div>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-xs font-medium text-slate-500">
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 px-4">Crop &amp; Risk</th>
                  <th className="py-3 px-4">Action Taken</th>
                  <th className="py-3 pl-4 text-right">Net Saved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-sm">
                {ledger.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-[#F8F9F7]/70 transition-colors"
                  >
                    <td className="py-3.5 pr-4 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                      {formatDateShort(entry.recordedAt)}
                    </td>
                    <td className="py-3.5 px-4 text-[#1F2937] whitespace-nowrap">
                      <span className="font-medium">{entry.crop}</span>
                      <span className="text-slate-400 mx-1.5">·</span>
                      <span className="text-slate-600">{entry.threatType}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {entry.interventionName}
                    </td>
                    <td className="py-3.5 pl-4 text-right font-mono tabular-nums font-semibold text-[#2D6A4F] whitespace-nowrap">
                      {formatInr(entry.actualNetBenefitInr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
