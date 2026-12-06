import type {
  CropType,
  DayForecastPoint,
  FarmProfile,
  GeminiRiskAnalysisResponse,
  InterventionOption,
  LedgerCalibration,
  LedgerEntry,
  OrchestrationResult,
  RecoveryPlan,
  RiskAssessment,
  RiskReason,
  ThreatType,
  VerificationCalculation,
} from '../types/agri';
import { getCropLogistics } from './presets';
import { formatInr, formatNumberIn } from '../utils/format';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function roundToTen(val: number): number {
  return Math.round(val / 10) * 10;
}

const CROP_HINDI_NAMES: Record<string, string> = {
  Tomato: 'टमाटर',
  Cotton: 'कपास',
  Wheat: 'गेहूं',
  Rice: 'धान / चावल',
  Onion: 'प्याज',
  Sugarcane: 'गन्ना',
  Soybean: 'सोयाबीन',
};

const THREAT_HINDI_NAMES: Record<string, string> = {
  'Pest Outbreak': 'कीट प्रकोप',
  'Weather Stress': 'मौसम तनाव / भारी वर्षा',
  'Market Drop': 'मंडी भाव गिरावट',
};

function getHindiCropName(crop: string): string {
  const key = Object.keys(CROP_HINDI_NAMES).find(
    (k) => k.toLowerCase() === crop.trim().toLowerCase()
  );
  return key ? CROP_HINDI_NAMES[key] : crop;
}

export function computeLedgerCalibration(
  crop: CropType,
  threatType: ThreatType,
  ledger: LedgerEntry[]
): LedgerCalibration {
  const cropLower = crop.trim().toLowerCase();
  const threatLower = threatType.trim().toLowerCase();

  const exactMatches = ledger.filter(
    (item) =>
      item.crop.toLowerCase() === cropLower &&
      item.threatType.toLowerCase() === threatLower
  );
  const partialMatches =
    exactMatches.length > 0
      ? exactMatches
      : ledger.filter(
          (item) =>
            item.crop.toLowerCase() === cropLower ||
            item.threatType.toLowerCase() === threatLower
        );

  if (partialMatches.length === 0) {
    return {
      matchedEntriesCount: 0,
      averageEffectivenessRatio: 1.0,
      insightEn:
        'No prior local ledger outcomes for this crop-threat pair yet. Baseline agronomic coefficients applied.',
      insightHi:
        'इस फसल और जोखिम के लिए अभी स्थानीय रिकॉर्ड उपलब्ध नहीं है। मानक कृषि गणना लागू की गई है।',
    };
  }

  const avgRatioRaw =
    partialMatches.reduce((acc, row) => acc + row.effectivenessRatio, 0) /
    partialMatches.length;
  const boundedRatio = clamp(Number(avgRatioRaw.toFixed(2)), 0.75, 1.25);
  const deltaPct = Math.round((boundedRatio - 1) * 100);
  const directionTextEn =
    deltaPct >= 0
      ? `outperformed predictions by +${deltaPct}%`
      : `tracked ${deltaPct}% vs initial projections`;

  return {
    matchedEntriesCount: partialMatches.length,
    averageEffectivenessRatio: boundedRatio,
    insightEn: `Calibrated using ${partialMatches.length} locally validated FPO outcome${
      partialMatches.length > 1 ? 's' : ''
    } (${directionTextEn}).`,
    insightHi: `स्थानीय FPO के ${partialMatches.length} सत्यापित परिणामों के आधार पर अनुमान समायोजित (${
      deltaPct >= 0 ? `+${deltaPct}% बेहतर` : `${deltaPct}% अंतर`
    })।`,
  };
}

export function runRiskAgent(profile: FarmProfile): RiskAssessment {
  const acres = Math.max(0.25, profile.acres);
  const yieldKg = Math.max(100, profile.expectedYieldKg);
  const mandiPrice = Math.max(1, profile.currentMandiPrice);
  const forecastPrice = Math.max(0.5, profile.forecast7DayPrice);

  const grossCropValueInr = Math.round(yieldKg * mandiPrice);

  // 1. Market Drop Signal (0-100)
  const priceDropPct =
    mandiPrice > forecastPrice
      ? ((mandiPrice - forecastPrice) / mandiPrice) * 100
      : 0;
  const marketSeverity = clamp(Math.round(priceDropPct * 1.65), 0, 100);

  // 2. Pest Outbreak Signal (0-100)
  const cropLower = profile.crop.toLowerCase();
  const pestMultiplier =
    cropLower === 'cotton' ? 2.6 : cropLower === 'tomato' ? 2.2 : 1.9;
  const humidityPestBoost = profile.humidityPct >= 80 ? 12 : 0;
  const pestSeverity = clamp(
    Math.round(profile.pestTrapCount * pestMultiplier + humidityPestBoost),
    0,
    100
  );

  // 3. Weather Stress Signal (0-100)
  const rainScore =
    profile.rainfall48hMm >= 70
      ? 68 + (profile.rainfall48hMm - 70) * 0.6
      : profile.rainfall48hMm * 0.75;
  const heatScore =
    profile.maxTempC >= 38
      ? (profile.maxTempC - 35) * 8
      : profile.maxTempC <= 10
      ? (12 - profile.maxTempC) * 6
      : 0;
  const humidityStress =
    profile.humidityPct >= 82 ? (profile.humidityPct - 75) * 1.5 : 0;
  const weatherSeverity = clamp(
    Math.round(rainScore + heatScore + humidityStress),
    0,
    100
  );

  // Determine Primary Threat Type
  let primaryThreat: ThreatType = 'Market Drop';
  const maxSeverity = Math.max(marketSeverity, pestSeverity, weatherSeverity);

  if (maxSeverity === pestSeverity && pestSeverity >= 45) {
    primaryThreat = 'Pest Outbreak';
  } else if (
    maxSeverity === weatherSeverity &&
    weatherSeverity >= marketSeverity
  ) {
    primaryThreat = 'Weather Stress';
  } else if (
    marketSeverity >= weatherSeverity &&
    marketSeverity >= pestSeverity
  ) {
    primaryThreat = 'Market Drop';
  } else if (weatherSeverity >= pestSeverity) {
    primaryThreat = 'Weather Stress';
  } else {
    primaryThreat = 'Pest Outbreak';
  }

  const sortedSignals = [marketSeverity, pestSeverity, weatherSeverity].sort(
    (a, b) => b - a
  );
  const riskScore = clamp(
    Math.round(
      sortedSignals[0] * 0.68 +
        sortedSignals[1] * 0.24 +
        sortedSignals[2] * 0.08
    ),
    8,
    98
  );

  const projectedLossPct = clamp(
    Math.round(
      primaryThreat === 'Market Drop'
        ? Math.max(priceDropPct * 0.92, riskScore * 0.54)
        : riskScore * 0.56
    ),
    5,
    72
  );

  const estimatedLossInr = roundToTen(
    (grossCropValueInr * projectedLossPct) / 100
  );

  const priceDelta = mandiPrice - forecastPrice;
  const reasoningPartsEn: string[] = [];
  if (priceDropPct >= 15) {
    reasoningPartsEn.push(
      `7-day mandi forecast projects a ${Math.round(
        priceDropPct
      )}% price slide (from ${formatInr(mandiPrice)}/kg to ${formatInr(
        forecastPrice
      )}/kg, -${formatInr(priceDelta)}/kg)`
    );
  }
  if (profile.pestTrapCount >= 18) {
    reasoningPartsEn.push(
      `pheromone trap count hit ${profile.pestTrapCount}/trap (above the economic threshold for ${profile.crop} across ${acres} acres)`
    );
  }
  if (profile.rainfall48hMm >= 50) {
    reasoningPartsEn.push(
      `48-hour rainfall of ${profile.rainfall48hMm} mm creates severe waterlogging and lodging exposure`
    );
  } else if (profile.humidityPct >= 82) {
    reasoningPartsEn.push(
      `high relative humidity (${profile.humidityPct}%) combined with ${profile.rainfall48hMm} mm rain accelerates fungal blight and post-harvest spoilage`
    );
  }
  if (profile.maxTempC >= 38) {
    reasoningPartsEn.push(
      `peak temperature of ${profile.maxTempC}°C induces heat stress and flower drop`
    );
  }

  if (reasoningPartsEn.length === 0) {
    reasoningPartsEn.push(
      `moderate combined pressure across weather (${profile.rainfall48hMm} mm rain, ${profile.humidityPct}% RH), trap count (${profile.pestTrapCount}), and market price drift`
    );
  }

  const reasoningEn = `${primaryThreat} identified as the lead risk (${riskScore}/100): ${reasoningPartsEn.join(
    '; '
  )}. Without action, an estimated ${projectedLossPct}% of gross value (${formatInr(
    estimatedLossInr
  )}) is exposed.`;

  const cropHi = getHindiCropName(profile.crop);
  const threatHi = THREAT_HINDI_NAMES[primaryThreat] || primaryThreat;
  const reasoningHi = `${cropHi} की ${acres} एकड़ फसल में मुख्य जोखिम "${threatHi}" (${riskScore}/100) पाया गया है। अगले 7 दिनों में अनुमानित भाव ${formatInr(
    forecastPrice
  )}/किग्रा, 48 घंटे की वर्षा ${profile.rainfall48hMm} मिमी, नमी ${
    profile.humidityPct
  }% और कीट ट्रैप गिनती ${
    profile.pestTrapCount
  } के कारण लगभग ${projectedLossPct}% (${formatInr(
    estimatedLossInr
  )}) नुकसान का खतरा है।`;

  return {
    primaryThreat,
    threatCategory:
      primaryThreat === 'Pest Outbreak'
        ? 'Pest & Disease'
        : primaryThreat === 'Weather Stress'
        ? 'Weather & Water'
        : 'Market & Supply',
    riskScore,
    projectedLossPct,
    grossCropValueInr,
    estimatedLossInr,
    reasoningEn,
    reasoningHi,
    signals: {
      weatherSeverity,
      pestSeverity,
      marketSeverity,
    },
    source: 'deterministic',
  };
}

export function runDecisionAgent(
  profile: FarmProfile,
  risk: RiskAssessment,
  ledger: LedgerEntry[]
): { calibration: LedgerCalibration; options: InterventionOption[] } {
  const calibration = computeLedgerCalibration(
    profile.crop,
    risk.primaryThreat,
    ledger
  );
  const acres = Math.max(0.25, profile.acres);
  const loss = Math.max(5000, risk.estimatedLossInr);
  const { coldStorage, transport } = getCropLogistics(
    profile.crop,
    profile.currentMandiPrice
  );
  const calibrationFactor = calibration.averageEffectivenessRatio;

  let rawOptions: Array<{
    id: string;
    name: string;
    category: string;
    description: string;
    costInr: number;
    baseRecoveryShare: number;
    applyCalibration: boolean;
  }> = [];

  if (risk.primaryThreat === 'Market Drop') {
    const quintals = profile.expectedYieldKg / 100;
    const coldStorageCost =
      quintals * coldStorage.dailyRatePerQuintalInr * coldStorage.storageDays;
    const earlyHarvestBufferCost = roundToTen(
      coldStorageCost * 0.55 + transport.freightCostInr + acres * 2600
    );

    rawOptions = [
      {
        id: 'early-harvest-buffer-fpo',
        name: 'Early Harvest + Cold Storage Buffer & Direct FPO Buyer Lock',
        category: 'Market & Logistics Hedge',
        description:
          'Harvest mature lots within 24 hours, pre-cool 50% in FPO cold storage, and lock institutional processor price.',
        costInr: earlyHarvestBufferCost,
        baseRecoveryShare: 0.78,
        applyCalibration: true,
      },
      {
        id: 'protective-spray-stagger',
        name: 'Targeted Anti-Fungal Spot Spray + Staggered Mandi Release',
        category: 'Field Preservation',
        description:
          'Apply protective bio-fungicide to extend on-plant shelf life by 5 days and sell in staggered batches.',
        costInr: roundToTen(acres * 3800 + transport.freightCostInr * 0.5),
        baseRecoveryShare: 0.46,
        applyCalibration: false,
      },
      {
        id: 'immediate-spot-mandi',
        name: 'Unbuffered Spot Mandi Clearance Today',
        category: 'Reactive Liquidation',
        description:
          'Harvest and transport entire lot immediately to nearest open mandi without processor contract.',
        costInr: roundToTen(transport.freightCostInr * 1.45 + acres * 1600),
        baseRecoveryShare: 0.34,
        applyCalibration: false,
      },
    ];
  } else if (risk.primaryThreat === 'Pest Outbreak') {
    rawOptions = [
      {
        id: 'targeted-biopesticide-ipm',
        name: 'Targeted Bio-Pesticide Spot Spray + Pheromone Trap Grid',
        category: 'Precision IPM',
        description:
          'Deploy pheromone lure grids and drone/knapsack spot-spraying on hotspot rows within 24 hours.',
        costInr: roundToTen(acres * 2950 + 2200),
        baseRecoveryShare: 0.76,
        applyCalibration: true,
      },
      {
        id: 'blanket-chemical-spray',
        name: 'Blanket Chemical Insecticide Spray + Re-entry Guard',
        category: 'Broad-Spectrum Chemical',
        description:
          'Full-field synthetic spray across all rows; faster knock-down but higher input cost and residue penalty.',
        costInr: roundToTen(acres * 4900 + 2800),
        baseRecoveryShare: 0.65,
        applyCalibration: false,
      },
      {
        id: 'early-salvage-harvest',
        name: 'Accelerated Salvage Harvest & Direct Mill Delivery',
        category: 'Early Salvage',
        description:
          'Skip treatment and immediately pick unaffected produce for discounted processor pickup.',
        costInr: roundToTen(transport.freightCostInr + acres * 1800),
        baseRecoveryShare: 0.42,
        applyCalibration: false,
      },
    ];
  } else {
    rawOptions = [
      {
        id: 'emergency-drainage-fpo-lift',
        name: 'Emergency Field Drainage + Covered FPO Procurement Lift',
        category: 'Weather Resilience + Offtake',
        description:
          'Cut perimeter drainage channels, deploy waterproof tarpaulins, and schedule rapid covered FPO pickup.',
        costInr: roundToTen(acres * 2600 + transport.freightCostInr),
        baseRecoveryShare: 0.75,
        applyCalibration: true,
      },
      {
        id: 'mulching-foliar-recovery',
        name: 'Protective Mulching + Potassium-Silica Stress Spray',
        category: 'Agronomic Buffering',
        description:
          'Stabilize root-zone drainage and boost plant turgor with foliar stress protectants.',
        costInr: roundToTen(acres * 3500 + 1800),
        baseRecoveryShare: 0.52,
        applyCalibration: false,
      },
      {
        id: 'cold-storage-hold-only',
        name: 'Emergency Harvest + Warehouse Moisture Drying',
        category: 'Post-Harvest Buffering',
        description:
          'Harvest wet crop immediately and pay for mechanical drying & warehouse storage.',
        costInr: roundToTen(
          acres * 3900 + transport.freightCostInr * 1.2 + 4500
        ),
        baseRecoveryShare: 0.58,
        applyCalibration: false,
      },
    ];
  }

  const computed: InterventionOption[] = rawOptions.map((opt) => {
    const adjustedShare = opt.applyCalibration
      ? clamp(opt.baseRecoveryShare * calibrationFactor, 0.25, 0.92)
      : opt.baseRecoveryShare;
    const expectedSavedValueInr = roundToTen(loss * adjustedShare);
    const netEconomicBenefitInr = expectedSavedValueInr - opt.costInr;
    const roiMultiplier =
      opt.costInr > 0
        ? Number((expectedSavedValueInr / opt.costInr).toFixed(2))
        : 0;

    return {
      id: opt.id,
      name: opt.name,
      category: opt.category,
      description: opt.description,
      costInr: opt.costInr,
      expectedSavedValueInr,
      netEconomicBenefitInr,
      roiMultiplier,
      recommended: false,
      ledgerAdjusted: opt.applyCalibration && calibration.matchedEntriesCount > 0,
    };
  });

  let bestIdx = 0;
  for (let i = 1; i < computed.length; i++) {
    if (
      computed[i].netEconomicBenefitInr >
      computed[bestIdx].netEconomicBenefitInr
    ) {
      bestIdx = i;
    }
  }
  computed[bestIdx].recommended = true;

  return {
    calibration,
    options: computed,
  };
}

export function runRecoveryAgent(
  profile: FarmProfile,
  risk: RiskAssessment,
  options: InterventionOption[],
  selectedOptionId?: string
): RecoveryPlan {
  const chosenOption =
    options.find((opt) => opt.id === selectedOptionId) ||
    options.find((opt) => opt.recommended) ||
    options[0];

  const { buyer, coldStorage: baseColdStorage, transport } = getCropLogistics(
    profile.crop,
    profile.currentMandiPrice
  );

  const cropLower = profile.crop.toLowerCase();
  const needsColdStorage =
    risk.primaryThreat === 'Market Drop' ||
    cropLower === 'tomato' ||
    cropLower === 'onion' ||
    chosenOption.id.includes('buffer') ||
    chosenOption.id.includes('storage');

  const coldStorage = needsColdStorage ? baseColdStorage : null;

  const cropHi = getHindiCropName(profile.crop);
  const threatHi = THREAT_HINDI_NAMES[risk.primaryThreat] || risk.primaryThreat;

  const summaryEn = `Farmer ${profile.farmerName} (${profile.crop}, ${
    profile.acres
  } acres): "${chosenOption.name}" protects an estimated ${formatInr(
    chosenOption.expectedSavedValueInr
  )} against ${risk.primaryThreat.toLowerCase()}. Intervention cost is ${formatInr(
    chosenOption.costInr
  )}, delivering ${formatInr(
    chosenOption.netEconomicBenefitInr
  )} net savings (${chosenOption.roiMultiplier.toFixed(
    1
  )}x ROI). Pickup arranged via ${transport.fleetName} to ${buyer.name} at ${formatInr(
    buyer.offeredPricePerKg
  )}/kg.`;

  const summaryHi = `किसान ${profile.farmerName} (${cropHi}, ${
    profile.acres
  } एकड़) की रिकवरी योजना: "${threatHi}" से बचाव हेतु "${
    chosenOption.name
  }" की सिफारिश की गई है। कुल खर्च ${formatInr(
    chosenOption.costInr
  )} होगा, जिससे लगभग ${formatInr(
    chosenOption.expectedSavedValueInr
  )} की फसल बचेगी और ${formatInr(
    chosenOption.netEconomicBenefitInr
  )} का शुद्ध लाभ (${chosenOption.roiMultiplier.toFixed(
    1
  )}x रिटर्न) मिलेगा। ${formatNumberIn(
    profile.expectedYieldKg
  )} किग्रा उपज के लिए ${buyer.name} (${formatInr(
    buyer.offeredPricePerKg
  )}/किग्रा) और ${transport.fleetName} आवंटित हैं।`;

  const partnerName = coldStorage
    ? coldStorage.facilityName
    : transport.fleetName;
  const partnerDetail = `Pickup in ${transport.etaHours} hours via ${transport.fleetName}`;

  return {
    status: 'PENDING_APPROVAL',
    selectedOptionId: chosenOption.id,
    selectedOptionName: chosenOption.name,
    partnerStepLabel: 'Logistics / Treatment Partner',
    partnerName,
    partnerDetail,
    buyerStepLabel: 'Confirmed Buyer / Storage',
    buyer,
    coldStorage,
    transport,
    summaryEn,
    summaryHi,
    expectedSavingsInr: chosenOption.netEconomicBenefitInr,
    totalInterventionCostInr: chosenOption.costInr,
    dispatchedAt: null,
    source: 'deterministic',
  };
}

export function calculateVerificationMetrics(
  predictedCostInr: number,
  predictedSavedInr: number,
  actualCostInr: number,
  actualSavedInr: number
): VerificationCalculation {
  const predictedNetBenefitInr = Math.round(
    predictedSavedInr - predictedCostInr
  );
  const actualNetBenefitInr = Math.round(actualSavedInr - actualCostInr);
  const varianceInr = actualNetBenefitInr - predictedNetBenefitInr;

  const variancePct =
    predictedNetBenefitInr !== 0
      ? Number(
          ((varianceInr / Math.abs(predictedNetBenefitInr)) * 100).toFixed(1)
        )
      : 0;

  const effectivenessRatio =
    predictedNetBenefitInr > 0
      ? Number(
          clamp(actualNetBenefitInr / predictedNetBenefitInr, 0, 2.5).toFixed(2)
        )
      : actualNetBenefitInr > 0
      ? 1.0
      : 0;

  return {
    predictedNetBenefitInr,
    actualNetBenefitInr,
    varianceInr,
    variancePct,
    effectivenessRatio,
  };
}

export function generate7DayForecastSeries(
  profile: FarmProfile,
  customPrices?: number[]
): DayForecastPoint[] {
  const days = ['Today', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'];
  const startPrice = Math.max(1, profile.currentMandiPrice);
  const endPrice = Math.max(0.5, profile.forecast7DayPrice);
  const rainPeak = Math.max(0, profile.rainfall48hMm);
  const baseHumidity = clamp(profile.humidityPct, 20, 99);

  const rainWeights = [0.42, 0.58, 0.28, 0.16, 0.1, 0.08, 0.05];
  const priceCurve = [0, 0.12, 0.28, 0.48, 0.68, 0.86, 1.0];

  return days.map((day, idx) => {
    const t = priceCurve[idx];
    const customPrice =
      Array.isArray(customPrices) &&
      typeof customPrices[idx] === 'number' &&
      Number.isFinite(customPrices[idx]) &&
      customPrices[idx] > 0
        ? Number(customPrices[idx].toFixed(1))
        : null;
    const priceInr =
      customPrice ??
      Number((startPrice + (endPrice - startPrice) * t).toFixed(1));
    const rainfallMm = Math.round(rainPeak * rainWeights[idx]);
    const humidityPct = clamp(
      Math.round(baseHumidity - idx * 1.2 + (rainWeights[idx] > 0.3 ? 3 : 0)),
      20,
      99
    );
    return {
      day,
      priceInr,
      rainfallMm,
      humidityPct,
    };
  });
}

export function buildCalmVerdictSummary(result: OrchestrationResult): string {
  const { profile, risk, interventions, recoveryPlan } = result;
  if (risk.verdictHeadlineEn && risk.verdictHeadlineEn.trim().length > 10) {
    return risk.verdictHeadlineEn;
  }

  const activeOption =
    interventions.find((o) => o.id === recoveryPlan.selectedOptionId) ||
    interventions.find((o) => o.recommended) ||
    interventions[0];

  const savedAmount = formatInr(activeOption.netEconomicBenefitInr);

  if (risk.primaryThreat === 'Market Drop') {
    const dropPct =
      profile.currentMandiPrice > profile.forecast7DayPrice
        ? Math.round(
            ((profile.currentMandiPrice - profile.forecast7DayPrice) /
              profile.currentMandiPrice) *
              100
          )
        : 0;
    return `${profile.crop} prices are expected to drop ${dropPct}% this week. Locking a direct buyer and buffer now protects ${savedAmount}.`;
  }

  if (risk.primaryThreat === 'Pest Outbreak') {
    return `Pest trap counts on your ${profile.crop.toLowerCase()} crop have crossed the safe limit (${profile.pestTrapCount}/trap). Early targeted treatment protects ${savedAmount}.`;
  }

  return `Heavy rain (${profile.rainfall48hMm} mm) and high humidity (${profile.humidityPct}%) put your ${profile.crop.toLowerCase()} harvest at risk. Quick drainage and covered pickup protect ${savedAmount}.`;
}

export function buildThreeRiskReasons(
  profile: FarmProfile,
  risk: RiskAssessment
): RiskReason[] {
  if (Array.isArray(risk.threeReasons) && risk.threeReasons.length >= 3) {
    return risk.threeReasons.slice(0, 3);
  }

  const priceDropReason: RiskReason =
    profile.currentMandiPrice > profile.forecast7DayPrice
      ? {
          title: 'Mandi Price Falling',
          detail: `Mandi price dropping from ₹${profile.currentMandiPrice}/kg to ₹${profile.forecast7DayPrice}/kg in 7 days.`,
        }
      : {
          title: 'Stable Market Price',
          detail: `Mandi price steady around ₹${profile.currentMandiPrice}/kg to ₹${profile.forecast7DayPrice}/kg this week.`,
        };

  const weatherReason: RiskReason =
    profile.rainfall48hMm >= 50
      ? {
          title: 'Heavy 48-Hour Rain',
          detail: `${profile.rainfall48hMm} mm rainfall forecast increases lodging and waterlogging risk.`,
        }
      : {
          title: 'High Field Humidity',
          detail: `${profile.humidityPct}% humidity at ${profile.maxTempC}°C speeds up spoilage and blight.`,
        };

  const pestReason: RiskReason =
    profile.pestTrapCount >= 15
      ? {
          title: 'Pest Trap Spike',
          detail: `${profile.pestTrapCount} pests per trap detected, above safe crop threshold.`,
        }
      : {
          title: 'Manageable Pest Activity',
          detail: `${profile.pestTrapCount} pests per trap observed; monitor alongside ${risk.primaryThreat.toLowerCase()}.`,
        };

  if (risk.primaryThreat === 'Pest Outbreak') {
    return [pestReason, weatherReason, priceDropReason];
  }
  if (risk.primaryThreat === 'Weather Stress') {
    return [weatherReason, priceDropReason, pestReason];
  }
  return [priceDropReason, weatherReason, pestReason];
}

export function orchestratePipeline(
  profile: FarmProfile,
  ledger: LedgerEntry[]
): OrchestrationResult {
  const risk = runRiskAgent(profile);
  const { calibration, options } = runDecisionAgent(profile, risk, ledger);
  const recoveryPlan = runRecoveryAgent(profile, risk, options);

  return {
    runId: `run-${Date.now()}`,
    executedAt: new Date().toISOString(),
    profile: { ...profile },
    risk,
    calibration,
    interventions: options,
    recoveryPlan,
  };
}

export function mergeGeminiAnalysisIntoOrchestration(
  profile: FarmProfile,
  analysis: GeminiRiskAnalysisResponse,
  ledger: LedgerEntry[]
): OrchestrationResult {
  const grossCropValueInr = Math.round(
    Math.max(100, profile.expectedYieldKg) *
      Math.max(1, profile.currentMandiPrice)
  );
  const riskScore = clamp(Math.round(analysis.riskScore), 10, 98);
  const projectedLossPct = clamp(Math.round(analysis.projectedLossPct), 5, 80);
  const estimatedLossInr = roundToTen(
    (grossCropValueInr * projectedLossPct) / 100
  );

  const calibration = computeLedgerCalibration(
    profile.crop,
    analysis.primaryThreat,
    ledger
  );

  const rawInterventions =
    Array.isArray(analysis.interventions) && analysis.interventions.length > 0
      ? analysis.interventions.slice(0, 3)
      : runDecisionAgent(profile, runRiskAgent(profile), ledger).options;

  const normalizedOptions: InterventionOption[] = rawInterventions.map(
    (item, idx) => {
      const costInr = roundToTen(
        clamp(Number(item.costInr) || 3500, 500, grossCropValueInr * 0.45)
      );
      const expectedSavedValueInr = roundToTen(
        clamp(
          Number(item.expectedSavedValueInr) || estimatedLossInr * 0.7,
          costInr + 500,
          grossCropValueInr
        )
      );
      const netEconomicBenefitInr = expectedSavedValueInr - costInr;
      const roiMultiplier =
        costInr > 0
          ? Number((expectedSavedValueInr / costInr).toFixed(2))
          : 0;

      return {
        id: item.id || `gemini-opt-${idx + 1}`,
        name: item.name,
        category: item.category || 'Recommended Intervention',
        description: item.description,
        costInr,
        expectedSavedValueInr,
        netEconomicBenefitInr,
        roiMultiplier,
        recommended: false,
        ledgerAdjusted: calibration.matchedEntriesCount > 0,
      };
    }
  );

  // Pick highest net benefit as recommended
  let bestIdx = 0;
  for (let i = 1; i < normalizedOptions.length; i++) {
    if (
      normalizedOptions[i].netEconomicBenefitInr >
      normalizedOptions[bestIdx].netEconomicBenefitInr
    ) {
      bestIdx = i;
    }
  }
  normalizedOptions[bestIdx].recommended = true;
  const chosen = normalizedOptions[bestIdx];

  const { buyer: defaultBuyer, coldStorage: defaultCold, transport: defaultTransport } =
    getCropLogistics(profile.crop, profile.currentMandiPrice);

  const forecastPrices =
    Array.isArray(analysis.forecast7DayPrices) &&
    analysis.forecast7DayPrices.length === 7
      ? analysis.forecast7DayPrices.map((p) =>
          Number(Math.max(0.5, Number(p) || profile.currentMandiPrice).toFixed(1))
        )
      : undefined;

  const risk: RiskAssessment = {
    primaryThreat: analysis.primaryThreat,
    threatCategory: analysis.threatCategory,
    riskScore,
    projectedLossPct,
    grossCropValueInr,
    estimatedLossInr,
    verdictHeadlineEn: analysis.verdictHeadlineEn,
    threeReasons: analysis.threeReasons.slice(0, 3),
    forecast7DayPrices: forecastPrices,
    reasoningEn: analysis.reasoningEn,
    reasoningHi: analysis.reasoningHi,
    signals: {
      weatherSeverity: clamp(Math.round(analysis.weatherSeverity), 0, 100),
      pestSeverity: clamp(Math.round(analysis.pestSeverity), 0, 100),
      marketSeverity: clamp(Math.round(analysis.marketSeverity), 0, 100),
    },
    source: 'gemini',
  };

  const recoveryPlan: RecoveryPlan = {
    status: 'PENDING_APPROVAL',
    selectedOptionId: chosen.id,
    selectedOptionName: chosen.name,
    partnerStepLabel:
      analysis.recovery.partnerStepLabel || 'Logistics / Treatment Partner',
    partnerName:
      analysis.recovery.partnerName || defaultTransport.fleetName,
    partnerDetail:
      analysis.recovery.partnerDetail ||
      `Dispatch in ${defaultTransport.etaHours} hours`,
    buyerStepLabel: 'Confirmed Buyer / Storage',
    buyer: {
      name: analysis.recovery.buyerName || defaultBuyer.name,
      type: analysis.recovery.buyerType || defaultBuyer.type,
      offeredPricePerKg:
        Number(analysis.recovery.offeredPricePerKg) > 0
          ? Number(analysis.recovery.offeredPricePerKg)
          : defaultBuyer.offeredPricePerKg,
      capacityKg: defaultBuyer.capacityKg,
      distanceKm: defaultBuyer.distanceKm,
      pickupWindow:
        analysis.recovery.pickupWindow || defaultBuyer.pickupWindow,
    },
    coldStorage: analysis.recovery.coldStorageName
      ? {
          ...defaultCold,
          facilityName: analysis.recovery.coldStorageName,
        }
      : null,
    transport: {
      fleetName:
        analysis.recovery.transportFleetName || defaultTransport.fleetName,
      vehicleType:
        analysis.recovery.transportVehicleType || defaultTransport.vehicleType,
      capacityKg: defaultTransport.capacityKg,
      freightCostInr: defaultTransport.freightCostInr,
      etaHours:
        Number(analysis.recovery.transportEtaHours) > 0
          ? Number(analysis.recovery.transportEtaHours)
          : defaultTransport.etaHours,
    },
    summaryEn: analysis.recovery.summaryEn,
    summaryHi: analysis.recovery.summaryHi,
    expectedSavingsInr: chosen.netEconomicBenefitInr,
    totalInterventionCostInr: chosen.costInr,
    dispatchedAt: null,
    source: 'gemini',
  };

  return {
    runId: `run-ai-${Date.now()}`,
    executedAt: new Date().toISOString(),
    profile: { ...profile },
    risk,
    calibration,
    interventions: normalizedOptions,
    recoveryPlan,
  };
}
