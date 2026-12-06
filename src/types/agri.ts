export const STANDARD_CROPS = [
  'Tomato',
  'Cotton',
  'Wheat',
  'Rice',
  'Onion',
  'Sugarcane',
  'Soybean',
] as const;

export type CropType = string;

export type ThreatType = string;

export type PlanStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED_DISPATCHED'
  | 'DECLINED'
  | 'VERIFIED';

export type SummaryLanguage = 'en' | 'hi';

export type AppPageId =
  | 'overview'
  | 'risk'
  | 'decision'
  | 'recovery'
  | 'verification'
  | 'profile';

export interface FarmerAccount {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  villageDistrict: string;
  primaryCrop: string;
  secondaryCrop: string;
  acres: number;
  yieldPerAcreKg: number;
  baselinePricePerKg: number;
  passwordHash: string;
  createdAt: string;
}

export interface DayForecastPoint {
  day: string;
  priceInr: number;
  rainfallMm: number;
  humidityPct: number;
}

export interface FarmProfile {
  farmerName: string;
  fpoRegion: string;
  phone?: string;
  crop: CropType;
  secondaryCrop?: string;
  acres: number;
  yieldPerAcreKg?: number;
  expectedYieldKg: number;
  currentMandiPrice: number;
  forecast7DayPrice: number;
  rainfall48hMm: number;
  maxTempC: number;
  humidityPct: number;
  pestTrapCount: number;
  customRiskQuery?: string;
}

export interface PresetScenario {
  id: string;
  label: string;
  shortTag: string;
  profile: FarmProfile;
}

export interface SignalBreakdown {
  weatherSeverity: number; // 0-100
  pestSeverity: number; // 0-100
  marketSeverity: number; // 0-100
}

export interface RiskReason {
  title: string;
  detail: string;
}

export interface RiskAssessment {
  primaryThreat: ThreatType;
  threatCategory?: 'Pest & Disease' | 'Weather & Water' | 'Market & Supply';
  riskScore: number; // 0-100
  projectedLossPct: number; // 0-100
  grossCropValueInr: number;
  estimatedLossInr: number;
  verdictHeadlineEn?: string;
  threeReasons?: RiskReason[];
  forecast7DayPrices?: number[];
  reasoningEn: string;
  reasoningHi: string;
  signals: SignalBreakdown;
  source?: 'deterministic' | 'gemini';
}

export interface LedgerCalibration {
  matchedEntriesCount: number;
  averageEffectivenessRatio: number;
  insightEn: string;
  insightHi: string;
}

export interface InterventionOption {
  id: string;
  name: string;
  category: string;
  description: string;
  costInr: number;
  expectedSavedValueInr: number;
  netEconomicBenefitInr: number;
  roiMultiplier: number;
  recommended: boolean;
  ledgerAdjusted: boolean;
}

export interface BuyerMatch {
  name: string;
  type: string;
  offeredPricePerKg: number;
  capacityKg: number;
  distanceKm: number;
  pickupWindow: string;
}

export interface ColdStorageMatch {
  facilityName: string;
  location: string;
  availableTons: number;
  dailyRatePerQuintalInr: number;
  storageDays: number;
  distanceKm: number;
}

export interface TransportFleetMatch {
  fleetName: string;
  vehicleType: string;
  capacityKg: number;
  freightCostInr: number;
  etaHours: number;
}

export interface RecoveryPlan {
  status: PlanStatus;
  selectedOptionId: string;
  selectedOptionName: string;
  partnerStepLabel?: string;
  partnerName?: string;
  partnerDetail?: string;
  buyerStepLabel?: string;
  buyer: BuyerMatch;
  coldStorage: ColdStorageMatch | null;
  transport: TransportFleetMatch;
  summaryEn: string;
  summaryHi: string;
  expectedSavingsInr: number;
  totalInterventionCostInr: number;
  dispatchedAt: string | null;
  source?: 'deterministic' | 'gemini';
}

export interface LedgerEntry {
  id: string;
  recordedAt: string;
  farmerId?: string;
  farmerName: string;
  fpoRegion: string;
  crop: CropType;
  acres: number;
  threatType: ThreatType;
  riskScore: number;
  interventionName: string;
  predictedCostInr: number;
  predictedSavedInr: number;
  predictedNetBenefitInr: number;
  actualCostInr: number;
  actualSavedInr: number;
  actualNetBenefitInr: number;
  effectivenessRatio: number;
  notes: string;
}

export interface VerificationCalculation {
  predictedNetBenefitInr: number;
  actualNetBenefitInr: number;
  varianceInr: number;
  variancePct: number;
  effectivenessRatio: number;
}

export interface OrchestrationResult {
  runId: string;
  executedAt: string;
  profile: FarmProfile;
  risk: RiskAssessment;
  calibration: LedgerCalibration;
  interventions: InterventionOption[];
  recoveryPlan: RecoveryPlan;
}

export interface FarmerSavedState {
  activePresetId: string | null;
  customRiskInput: string;
  orchestration: OrchestrationResult;
}

export interface GeminiRiskAnalysisResponse {
  primaryThreat: string;
  threatCategory: 'Pest & Disease' | 'Weather & Water' | 'Market & Supply';
  riskScore: number;
  projectedLossPct: number;
  verdictHeadlineEn: string;
  weatherSeverity: number;
  pestSeverity: number;
  marketSeverity: number;
  threeReasons: RiskReason[];
  reasoningEn: string;
  reasoningHi: string;
  forecast7DayPrices: number[];
  interventions: Array<{
    id: string;
    name: string;
    category: string;
    description: string;
    costInr: number;
    expectedSavedValueInr: number;
    recommended: boolean;
  }>;
  recovery: {
    partnerStepLabel: string;
    partnerName: string;
    partnerDetail: string;
    buyerName: string;
    buyerType: string;
    offeredPricePerKg: number;
    pickupWindow: string;
    transportFleetName: string;
    transportVehicleType: string;
    transportEtaHours: number;
    coldStorageName: string;
    summaryEn: string;
    summaryHi: string;
  };
}
