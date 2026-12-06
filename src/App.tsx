import { useEffect, useState } from 'react';
import type {
  AppPageId,
  FarmerAccount,
  FarmProfile,
  GeminiRiskAnalysisResponse,
  LedgerEntry,
  OrchestrationResult,
  PresetScenario,
  SummaryLanguage,
} from './types/agri';
import { INITIAL_LEDGER_SEED } from './engine/presets';
import {
  mergeGeminiAnalysisIntoOrchestration,
  orchestratePipeline,
  runRecoveryAgent,
} from './engine/agents';
import {
  authenticateFarmerAccount,
  buildFarmProfileFromAccount,
  clearActiveSession,
  DEMO_FARMER_SEED,
  loadFarmerSavedState,
  restoreLoggedInFarmer,
  saveFarmerSavedState,
  updateSavedFarmerAccount,
} from './engine/auth';
import { AuthPage } from './components/AuthPage';
import { SidebarNav } from './components/SidebarNav';
import { EditFarmModal } from './components/EditFarmModal';
import { OverviewPage } from './components/pages/OverviewPage';
import { RiskRadarPage } from './components/pages/RiskRadarPage';
import { DecisionSimulatorPage } from './components/pages/DecisionSimulatorPage';
import { RecoveryHubPage } from './components/pages/RecoveryHubPage';
import { VerificationLedgerPage } from './components/pages/VerificationLedgerPage';
import { FarmerProfilePage } from './components/pages/FarmerProfilePage';

export default function App() {
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [currentAccount, setCurrentAccount] = useState<FarmerAccount | null>(
    null
  );

  const [activePage, setActivePage] = useState<AppPageId>('overview');
  const [ledger, setLedger] = useState<LedgerEntry[]>(INITIAL_LEDGER_SEED);
  const [isLoadingLedger, setIsLoadingLedger] = useState<boolean>(true);
  const [ledgerError, setLedgerError] = useState<string | null>(null);

  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [riskQuery, setRiskQuery] = useState<string>('');
  const [isAnalyzingRisk, setIsAnalyzingRisk] = useState<boolean>(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [orchestration, setOrchestration] =
    useState<OrchestrationResult | null>(null);
  const [language, setLanguage] = useState<SummaryLanguage>('en');
  const [editModalOpen, setEditModalOpen] = useState<boolean>(false);

  // Restore session (or ?autostart=1 demo session) on mount
  useEffect(() => {
    let cancelled = false;
    async function initSession() {
      let account = await restoreLoggedInFarmer();
      if (!account && typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('autostart') === '1') {
          const demoRes = await authenticateFarmerAccount(
            DEMO_FARMER_SEED.phone,
            DEMO_FARMER_SEED.demoPassword
          );
          if (demoRes.ok) {
            account = demoRes.account;
          }
        }
      }
      if (!cancelled) {
        if (account) {
          const saved = loadFarmerSavedState(account.id);
          setCurrentAccount(account);
          if (saved) {
            setActivePresetId(saved.activePresetId);
            setRiskQuery(saved.customRiskInput || '');
            setOrchestration(saved.orchestration);
          } else {
            const initialProfile = buildFarmProfileFromAccount(account);
            setActivePresetId(null);
            setRiskQuery('');
            setOrchestration(
              orchestratePipeline(initialProfile, INITIAL_LEDGER_SEED)
            );
          }
        }
        setIsAuthReady(true);
      }
    }
    initSession();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load persisted regional & farmer ledger
  useEffect(() => {
    let cancelled = false;
    async function loadLedger() {
      try {
        const res = await fetch('/api/ledger');
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as { entries?: LedgerEntry[] };
        if (!cancelled && Array.isArray(data.entries)) {
          setLedger(data.entries);
          setLedgerError(null);
        }
      } catch {
        if (!cancelled) {
          setLedgerError(
            'Could not reach server ledger; showing locally cached records.'
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingLedger(false);
        }
      }
    }
    loadLedger();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist current farmer workspace state whenever orchestration changes
  useEffect(() => {
    if (currentAccount && orchestration) {
      saveFarmerSavedState(currentAccount.id, {
        activePresetId,
        customRiskInput: riskQuery,
        orchestration,
      });
    }
  }, [currentAccount, orchestration, activePresetId, riskQuery]);

  const handleAuthenticated = (account: FarmerAccount) => {
    const saved = loadFarmerSavedState(account.id);
    setCurrentAccount(account);
    setActivePage('overview');
    setAnalyzeError(null);

    if (saved) {
      setActivePresetId(saved.activePresetId);
      setRiskQuery(saved.customRiskInput || '');
      setOrchestration(saved.orchestration);
    } else {
      const initialProfile = buildFarmProfileFromAccount(account);
      setActivePresetId(null);
      setRiskQuery('');
      setOrchestration(orchestratePipeline(initialProfile, ledger));
    }
  };

  const handleLogout = () => {
    clearActiveSession();
    setCurrentAccount(null);
    setOrchestration(null);
    setActivePresetId(null);
    setRiskQuery('');
    setAnalyzeError(null);
    setActivePage('overview');
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-[#F8F9F7] flex items-center justify-center p-6">
        <p className="text-sm text-slate-600">Loading KisanSathi AI...</p>
      </div>
    );
  }

  if (!currentAccount || !orchestration) {
    return <AuthPage onAuthenticated={handleAuthenticated} />;
  }

  const handleSelectMyFarm = () => {
    setActivePresetId(null);
    setAnalyzeError(null);
    setRiskQuery('');
    const profile = buildFarmProfileFromAccount(currentAccount);
    setOrchestration(orchestratePipeline(profile, ledger));
  };

  const handleSelectPreset = (preset: PresetScenario) => {
    setActivePresetId(preset.id);
    setAnalyzeError(null);
    setRiskQuery('');
    setOrchestration(orchestratePipeline(preset.profile, ledger));
  };

  const handleApplyCustomProfile = (nextProfile: FarmProfile) => {
    setActivePresetId(null);
    setAnalyzeError(null);
    setOrchestration(orchestratePipeline(nextProfile, ledger));
  };

  const handleSaveFarmerProfile = (updatedAccount: FarmerAccount) => {
    updateSavedFarmerAccount(updatedAccount);
    setCurrentAccount(updatedAccount);
    setActivePresetId(null);
    setAnalyzeError(null);
    const updatedFarmProfile = buildFarmProfileFromAccount(updatedAccount, {
      rainfall48hMm: orchestration.profile.rainfall48hMm,
      maxTempC: orchestration.profile.maxTempC,
      humidityPct: orchestration.profile.humidityPct,
      pestTrapCount: orchestration.profile.pestTrapCount,
      customRiskQuery: '',
    });
    setRiskQuery('');
    setOrchestration(orchestratePipeline(updatedFarmProfile, ledger));
  };

  const handleUpdateFieldConditions = (patch: Partial<FarmProfile>) => {
    setActivePresetId(null);
    setAnalyzeError(null);
    const nextProfile: FarmProfile = {
      ...orchestration.profile,
      ...patch,
      customRiskQuery: undefined,
    };
    setOrchestration(orchestratePipeline(nextProfile, ledger));
  };

  const handleAnalyzeCustomRisk = async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setAnalyzeError(null);
    setIsAnalyzingRisk(true);
    try {
      const p = orchestration.profile;
      const res = await fetch('/api/analyze-risk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customRiskDescription: trimmed,
          crop: p.crop,
          secondaryCrop: p.secondaryCrop || '',
          acres: p.acres,
          expectedYieldKg: p.expectedYieldKg,
          currentMandiPrice: p.currentMandiPrice,
          forecast7DayPrice: p.forecast7DayPrice,
          rainfall48hMm: p.rainfall48hMm,
          maxTempC: p.maxTempC,
          humidityPct: p.humidityPct,
          pestTrapCount: p.pestTrapCount,
          villageDistrict: p.fpoRegion,
          farmerName: p.farmerName,
        }),
      });

      const data = (await res.json()) as {
        analysis?: GeminiRiskAnalysisResponse;
        error?: string;
      };
      if (!res.ok || !data.analysis) {
        throw new Error(
          data.error || 'Could not analyze custom risk right now.'
        );
      }

      const nextProfile: FarmProfile = {
        ...p,
        customRiskQuery: trimmed,
      };
      setActivePresetId(null);
      setOrchestration(
        mergeGeminiAnalysisIntoOrchestration(nextProfile, data.analysis, ledger)
      );
    } catch (err) {
      setAnalyzeError(
        err instanceof Error
          ? err.message
          : 'Unable to analyze custom risk right now. Please try again.'
      );
    } finally {
      setIsAnalyzingRisk(false);
    }
  };

  const handleSelectInterventionOption = (optionId: string) => {
    setOrchestration((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        recoveryPlan: runRecoveryAgent(
          prev.profile,
          prev.risk,
          prev.interventions,
          optionId
        ),
      };
    });
  };

  const handleApprovePlan = () => {
    setOrchestration((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        recoveryPlan: {
          ...prev.recoveryPlan,
          status: 'APPROVED_DISPATCHED',
          dispatchedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleDeclinePlan = () => {
    setOrchestration((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        recoveryPlan: {
          ...prev.recoveryPlan,
          status: 'DECLINED',
          dispatchedAt: null,
        },
      };
    });
  };

  const handleReopenPlan = () => {
    setOrchestration((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        recoveryPlan: {
          ...prev.recoveryPlan,
          status: 'PENDING_APPROVAL',
          dispatchedAt: null,
        },
      };
    });
  };

  const handleLogVerification = async (payload: {
    actualCostInr: number;
    actualSavedInr: number;
    notes: string;
  }) => {
    const activeOption =
      orchestration.interventions.find(
        (o) => o.id === orchestration.recoveryPlan.selectedOptionId
      ) || orchestration.interventions[0];

    const res = await fetch('/api/ledger', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmerId: currentAccount.id,
        farmerName: orchestration.profile.farmerName,
        fpoRegion: orchestration.profile.fpoRegion,
        crop: orchestration.profile.crop,
        acres: orchestration.profile.acres,
        threatType: orchestration.risk.primaryThreat,
        riskScore: orchestration.risk.riskScore,
        interventionName: activeOption.name,
        predictedCostInr: activeOption.costInr,
        predictedSavedInr: activeOption.expectedSavedValueInr,
        actualCostInr: payload.actualCostInr,
        actualSavedInr: payload.actualSavedInr,
        notes: payload.notes,
      }),
    });

    if (!res.ok) {
      throw new Error('Failed to persist verification');
    }

    const data = (await res.json()) as { entry: LedgerEntry };
    const updatedLedger = [data.entry, ...ledger];
    setLedger(updatedLedger);

    setOrchestration((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        recoveryPlan: {
          ...prev.recoveryPlan,
          status: 'VERIFIED',
        },
      };
    });
  };

  return (
    <div className="min-h-screen bg-[#F8F9F7] text-[#1F2937] flex flex-col lg:flex-row">
      <SidebarNav
        account={currentAccount}
        activePage={activePage}
        activePresetId={activePresetId}
        orchestration={orchestration}
        onSelectPage={setActivePage}
        onSelectPreset={handleSelectPreset}
        onSelectMyFarm={handleSelectMyFarm}
        onLogout={handleLogout}
      />

      <main className="flex-1 min-w-0 px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-10 max-w-[1120px] mx-auto w-full">
        <div key={activePage}>
          {activePage === 'overview' && (
            <OverviewPage
              orchestration={orchestration}
              riskQuery={riskQuery}
              isAnalyzingRisk={isAnalyzingRisk}
              analyzeError={analyzeError}
              onChangeRiskQuery={setRiskQuery}
              onAnalyzeCustomRisk={handleAnalyzeCustomRisk}
              onUpdateFieldConditions={handleUpdateFieldConditions}
              onNavigate={setActivePage}
              onOpenEditModal={() => setEditModalOpen(true)}
            />
          )}

          {activePage === 'risk' && (
            <RiskRadarPage
              orchestration={orchestration}
              riskQuery={riskQuery}
              isAnalyzingRisk={isAnalyzingRisk}
              analyzeError={analyzeError}
              onChangeRiskQuery={setRiskQuery}
              onAnalyzeCustomRisk={handleAnalyzeCustomRisk}
              onUpdateFieldConditions={handleUpdateFieldConditions}
              onForwardToDecision={() => setActivePage('decision')}
            />
          )}

          {activePage === 'decision' && (
            <DecisionSimulatorPage
              orchestration={orchestration}
              onSelectOption={handleSelectInterventionOption}
              onForwardToRecovery={() => setActivePage('recovery')}
            />
          )}

          {activePage === 'recovery' && (
            <RecoveryHubPage
              orchestration={orchestration}
              language={language}
              onChangeLanguage={setLanguage}
              onApprovePlan={handleApprovePlan}
              onDeclinePlan={handleDeclinePlan}
              onReopenPlan={handleReopenPlan}
              onProceedToVerification={() => setActivePage('verification')}
            />
          )}

          {activePage === 'verification' && (
            <VerificationLedgerPage
              orchestration={orchestration}
              ledger={ledger}
              isLoadingLedger={isLoadingLedger}
              ledgerError={ledgerError}
              onGoToRecovery={() => setActivePage('recovery')}
              onLogVerification={handleLogVerification}
            />
          )}

          {activePage === 'profile' && (
            <FarmerProfilePage
              account={currentAccount}
              onSaveProfile={handleSaveFarmerProfile}
            />
          )}
        </div>
      </main>

      <EditFarmModal
        isOpen={editModalOpen}
        profile={orchestration.profile}
        onClose={() => setEditModalOpen(false)}
        onApply={handleApplyCustomProfile}
      />
    </div>
  );
}
