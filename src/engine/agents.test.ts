import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCalmVerdictSummary,
  buildThreeRiskReasons,
  calculateVerificationMetrics,
  computeLedgerCalibration,
  generate7DayForecastSeries,
  mergeGeminiAnalysisIntoOrchestration,
  orchestratePipeline,
  runDecisionAgent,
  runRecoveryAgent,
  runRiskAgent,
} from './agents';
import {
  buildFarmProfileFromAccount,
  DEMO_FARMER_SEED,
  hashPassword,
} from './auth';
import { INITIAL_LEDGER_SEED, PRESET_SCENARIOS } from './presets';
import type { GeminiRiskAnalysisResponse, LedgerEntry } from '../types/agri';

test('Risk Agent classifies Tomato Market Crash + High Humidity accurately', () => {
  const tomatoPreset = PRESET_SCENARIOS[0].profile;
  const risk = runRiskAgent(tomatoPreset);

  assert.equal(risk.primaryThreat, 'Market Drop');
  assert.equal(risk.grossCropValueInr, 28000 * 14);
  assert.ok(risk.riskScore >= 60 && risk.riskScore <= 100);
  assert.ok(risk.estimatedLossInr > 0);
  assert.ok(risk.reasoningEn.includes('Market Drop'));
  assert.ok(risk.reasoningHi.includes('टमाटर'));
});

test('Risk Agent classifies Cotton Bollworm Outbreak as Pest Outbreak', () => {
  const cottonPreset = PRESET_SCENARIOS[1].profile;
  const risk = runRiskAgent(cottonPreset);

  assert.equal(risk.primaryThreat, 'Pest Outbreak');
  assert.ok(risk.signals.pestSeverity >= 80);
  assert.ok(risk.estimatedLossInr > 50000);
});

test('Risk Agent classifies Wheat Heavy Rain Alert as Weather Stress', () => {
  const wheatPreset = PRESET_SCENARIOS[2].profile;
  const risk = runRiskAgent(wheatPreset);

  assert.equal(risk.primaryThreat, 'Weather Stress');
  assert.ok(risk.signals.weatherSeverity >= 75);
});

test('Custom crop Turmeric orchestrates cleanly without undefined logistics', () => {
  const profile = buildFarmProfileFromAccount({
    ...DEMO_FARMER_SEED,
    id: 'custom-turmeric',
    fullName: 'Suresh Kulkarni',
    villageDistrict: 'Satara, Maharashtra',
    primaryCrop: 'Turmeric',
    acres: 4,
    yieldPerAcreKg: 2500,
    baselinePricePerKg: 95,
    passwordHash: 'hash',
  });
  const result = orchestratePipeline(profile, INITIAL_LEDGER_SEED);

  assert.equal(result.profile.expectedYieldKg, 10000);
  assert.equal(result.risk.grossCropValueInr, 950000);
  assert.ok(result.recoveryPlan.buyer.name.includes('Turmeric'));
  assert.ok(result.recoveryPlan.transport.fleetName.length > 0);
});

test('Decision Agent calculates exact Net Benefit and ROI and recommends highest Net Benefit', () => {
  const tomatoPreset = PRESET_SCENARIOS[0].profile;
  const risk = runRiskAgent(tomatoPreset);
  const { options } = runDecisionAgent(tomatoPreset, risk, INITIAL_LEDGER_SEED);

  assert.equal(options.length, 3);
  const recommended = options.filter((o) => o.recommended);
  assert.equal(recommended.length, 1);

  for (const opt of options) {
    assert.equal(
      opt.netEconomicBenefitInr,
      opt.expectedSavedValueInr - opt.costInr
    );
    assert.ok(opt.roiMultiplier > 0);
  }

  const maxNetBenefit = Math.max(...options.map((o) => o.netEconomicBenefitInr));
  assert.equal(recommended[0].netEconomicBenefitInr, maxNetBenefit);
});

test('Recovery Agent enforces PENDING_APPROVAL until farmer explicitly approves', () => {
  const result = orchestratePipeline(
    PRESET_SCENARIOS[0].profile,
    INITIAL_LEDGER_SEED
  );

  assert.equal(result.recoveryPlan.status, 'PENDING_APPROVAL');
  assert.equal(result.recoveryPlan.dispatchedAt, null);
  assert.ok(result.recoveryPlan.buyer.name.length > 0);
  assert.ok(result.recoveryPlan.transport.fleetName.length > 0);
  assert.ok(result.recoveryPlan.summaryHi.length > 10);
});

test('Recovery Agent allows switching intervention option while keeping PENDING_APPROVAL', () => {
  const profile = PRESET_SCENARIOS[1].profile;
  const risk = runRiskAgent(profile);
  const { options } = runDecisionAgent(profile, risk, INITIAL_LEDGER_SEED);
  const secondOption = options[1];

  const plan = runRecoveryAgent(profile, risk, options, secondOption.id);
  assert.equal(plan.selectedOptionId, secondOption.id);
  assert.equal(plan.status, 'PENDING_APPROVAL');
});

test('Verification Agent math and Ledger calibration update future recommendations', () => {
  const metrics = calculateVerificationMetrics(30000, 120000, 28000, 136000);
  assert.equal(metrics.predictedNetBenefitInr, 90000);
  assert.equal(metrics.actualNetBenefitInr, 108000);
  assert.equal(metrics.varianceInr, 18000);
  assert.equal(metrics.variancePct, 20);
  assert.equal(metrics.effectivenessRatio, 1.2);

  const boostedLedger: LedgerEntry[] = [
    {
      ...INITIAL_LEDGER_SEED[0],
      effectivenessRatio: 1.18,
    },
  ];
  const cal = computeLedgerCalibration('Tomato', 'Market Drop', boostedLedger);
  assert.equal(cal.matchedEntriesCount, 1);
  assert.equal(cal.averageEffectivenessRatio, 1.18);
});

test('7-day forecast series interpolates mandi price or uses Gemini daily prices', () => {
  const tomatoPreset = PRESET_SCENARIOS[0].profile;
  const series = generate7DayForecastSeries(tomatoPreset);

  assert.equal(series.length, 7);
  assert.equal(series[0].day, 'Today');
  assert.equal(series[0].priceInr, tomatoPreset.currentMandiPrice);
  assert.equal(series[6].day, 'Day 7');
  assert.equal(series[6].priceInr, tomatoPreset.forecast7DayPrice);

  const aiSeries = generate7DayForecastSeries(tomatoPreset, [
    14, 13, 12, 11, 10, 9.5, 9,
  ]);
  assert.equal(aiSeries[3].priceInr, 11);
  assert.equal(aiSeries[6].priceInr, 9);
});

test('Calm verdict and 3 risk reasons return plain-language farmer guidance', () => {
  const result = orchestratePipeline(
    PRESET_SCENARIOS[0].profile,
    INITIAL_LEDGER_SEED
  );
  const verdict = buildCalmVerdictSummary(result);
  const reasons = buildThreeRiskReasons(result.profile, result.risk);

  assert.ok(verdict.includes('Tomato prices are expected to drop'));
  assert.ok(verdict.includes('₹'));
  assert.equal(reasons.length, 3);
  assert.ok(reasons[0].detail.includes('₹14/kg'));
});

test('mergeGeminiAnalysisIntoOrchestration enforces consistent INR math and PENDING_APPROVAL', async () => {
  const profile = PRESET_SCENARIOS[0].profile;
  const geminiSample: GeminiRiskAnalysisResponse = {
    primaryThreat: 'Yellow Leaf Curl Virus',
    threatCategory: 'Pest & Disease',
    riskScore: 79,
    projectedLossPct: 42,
    verdictHeadlineEn:
      'Yellow leaf curl virus on 1 acre threatens ₹1,64,640 of your tomato harvest; early vector control protects ₹1,15,000.',
    weatherSeverity: 48,
    pestSeverity: 86,
    marketSeverity: 35,
    threeReasons: [
      {
        title: 'Whitefly Vector Spread',
        detail: 'High humidity is accelerating whitefly transmission across tomato rows.',
      },
      {
        title: 'Fruit Set Vulnerability',
        detail: 'Infected plants lose flowering vigor and drop marketable yield.',
      },
      {
        title: 'Adjacent Plot Risk',
        detail: 'Without perimeter isolation, infection can spread beyond the first acre.',
      },
    ],
    reasoningEn: 'Whitefly-borne leaf curl detected early on 1 acre.',
    reasoningHi: '1 एकड़ टमाटर में सफेद मक्खी से लीफ कर्ल वायरस का खतरा है।',
    forecast7DayPrices: [14, 13.5, 13, 12.5, 12, 11.5, 11],
    interventions: [
      {
        id: 'vector-isolation',
        name: 'Yellow Sticky Traps + Neem-Imidacloprid Border Spray',
        category: 'Vector Containment',
        description: 'Rogue severely curled plants and spray border rows.',
        costInr: 12000,
        expectedSavedValueInr: 127000,
        recommended: true,
      },
      {
        id: 'full-spray',
        name: 'Full-Field Chemical Spray',
        category: 'Broad Spray',
        description: 'Spray entire 3.5 acres.',
        costInr: 22000,
        expectedSavedValueInr: 105000,
        recommended: false,
      },
      {
        id: 'salvage-harvest',
        name: 'Early Ripening Harvest',
        category: 'Salvage',
        description: 'Harvest unaffected clusters early.',
        costInr: 14000,
        expectedSavedValueInr: 72000,
        recommended: false,
      },
    ],
    recovery: {
      partnerStepLabel: 'Agronomy & Treatment Partner',
      partnerName: 'Nashik FPO Bio-Control Squad',
      partnerDetail: 'Trap & border spray kit dispatched within 6 hours',
      buyerName: 'Sahyadri Agro Food Processing Plant',
      buyerType: 'Grade-A & Pulp Processor',
      offeredPricePerKg: 12.5,
      pickupWindow: 'Within 24 hours',
      transportFleetName: 'Sahyadri Reefer Logistics',
      transportVehicleType: '10-Ton Crate Truck',
      transportEtaHours: 4,
      coldStorageName: 'Pimpalgaon Pre-Cooler',
      summaryEn:
        'Containment spray and sticky traps isolate leaf curl on 1 acre. Total cost ₹12,000 protects ₹1,15,000 net.',
      summaryHi:
        '1 एकड़ में लीफ कर्ल रोकने के लिए चिपचिपे ट्रैप और छिड़काव की लागत ₹12,000 होगी और ₹1,15,000 की फसल बचेगी।',
    },
  };

  const merged = mergeGeminiAnalysisIntoOrchestration(
    profile,
    geminiSample,
    INITIAL_LEDGER_SEED
  );

  assert.equal(merged.risk.source, 'gemini');
  assert.equal(merged.risk.primaryThreat, 'Yellow Leaf Curl Virus');
  assert.equal(merged.recoveryPlan.status, 'PENDING_APPROVAL');
  assert.equal(merged.interventions[0].netEconomicBenefitInr, 115000);
  assert.equal(merged.recoveryPlan.expectedSavingsInr, 115000);

  const h1 = await hashPassword('secret123');
  const h2 = await hashPassword('secret123');
  assert.equal(h1, h2);
  assert.ok(h1.length > 10);
});
