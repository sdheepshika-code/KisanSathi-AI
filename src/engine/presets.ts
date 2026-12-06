import type {
  BuyerMatch,
  ColdStorageMatch,
  CropType,
  LedgerEntry,
  PresetScenario,
  TransportFleetMatch,
} from '../types/agri';

export const CROP_LIST: CropType[] = [
  'Tomato',
  'Cotton',
  'Wheat',
  'Rice',
  'Onion',
  'Sugarcane',
  'Soybean',
];

export const CROP_DEFAULTS: Record<
  string,
  { yieldPerAcreKg: number; baselinePricePerKg: number }
> = {
  Tomato: { yieldPerAcreKg: 8000, baselinePricePerKg: 14 },
  Cotton: { yieldPerAcreKg: 840, baselinePricePerKg: 72 },
  Wheat: { yieldPerAcreKg: 1920, baselinePricePerKg: 24 },
  Rice: { yieldPerAcreKg: 2400, baselinePricePerKg: 28 },
  Onion: { yieldPerAcreKg: 7500, baselinePricePerKg: 22 },
  Sugarcane: { yieldPerAcreKg: 35000, baselinePricePerKg: 3.4 },
  Soybean: { yieldPerAcreKg: 1100, baselinePricePerKg: 46 },
};

export function getCropBaselineDefaults(crop: string): {
  yieldPerAcreKg: number;
  baselinePricePerKg: number;
} {
  const matchedKey = Object.keys(CROP_DEFAULTS).find(
    (k) => k.toLowerCase() === crop.trim().toLowerCase()
  );
  if (matchedKey) {
    return CROP_DEFAULTS[matchedKey];
  }
  return { yieldPerAcreKg: 2200, baselinePricePerKg: 35 };
}

export const CUSTOM_RISK_SUGGESTIONS: string[] = [
  'Yellow leaf curl virus spreading on 1 acre',
  'Canal irrigation delayed during flowering',
  'Sudden hailstorm warning',
  'Local mandi closed due to strike',
  'Soil salinity after flood',
];

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'tomato-market-crash',
    label: 'Tomato — Price Drop',
    shortTag: 'Nashik FPO · Market + Humidity',
    profile: {
      farmerName: 'Ramesh Patil',
      fpoRegion: 'Nashik, Maharashtra',
      phone: '9822001122',
      crop: 'Tomato',
      secondaryCrop: 'Onion',
      acres: 3.5,
      yieldPerAcreKg: 8000,
      expectedYieldKg: 28000,
      currentMandiPrice: 14,
      forecast7DayPrice: 7,
      rainfall48hMm: 22,
      maxTempC: 31,
      humidityPct: 88,
      pestTrapCount: 9,
      customRiskQuery: '',
    },
  },
  {
    id: 'cotton-bollworm',
    label: 'Cotton — Pest Outbreak',
    shortTag: 'Akola FPO · Pink Bollworm',
    profile: {
      farmerName: 'Sunita Deshmukh',
      fpoRegion: 'Akola, Maharashtra',
      crop: 'Cotton',
      secondaryCrop: 'Soybean',
      acres: 5.0,
      yieldPerAcreKg: 840,
      expectedYieldKg: 4200,
      currentMandiPrice: 72,
      forecast7DayPrice: 71,
      rainfall48hMm: 8,
      maxTempC: 36,
      humidityPct: 74,
      pestTrapCount: 34,
      customRiskQuery: '',
    },
  },
  {
    id: 'wheat-rain-alert',
    label: 'Wheat — Heavy Rain',
    shortTag: 'Sehore FPO · Rain & Lodging',
    profile: {
      farmerName: 'Harpreet Singh',
      fpoRegion: 'Sehore, Madhya Pradesh',
      crop: 'Wheat',
      secondaryCrop: 'Soybean',
      acres: 6.0,
      yieldPerAcreKg: 1917,
      expectedYieldKg: 11500,
      currentMandiPrice: 24,
      forecast7DayPrice: 23,
      rainfall48hMm: 92,
      maxTempC: 27,
      humidityPct: 85,
      pestTrapCount: 4,
      customRiskQuery: '',
    },
  },
];

export const INITIAL_LEDGER_SEED: LedgerEntry[] = [
  {
    id: 'seed-001',
    recordedAt: '2026-11-18T10:15:00.000Z',
    farmerName: 'Mahesh Kadam',
    fpoRegion: 'Nashik Sahyadri FPO, Maharashtra',
    crop: 'Tomato',
    acres: 3.0,
    threatType: 'Market Drop',
    riskScore: 81,
    interventionName: 'Early Harvest + Cold Storage Buffer & FPO Pulp Lock',
    predictedCostInr: 36500,
    predictedSavedInr: 124000,
    predictedNetBenefitInr: 87500,
    actualCostInr: 35200,
    actualSavedInr: 129500,
    actualNetBenefitInr: 94300,
    effectivenessRatio: 1.08,
    notes: 'Direct processor contract avoided 48% mandi glut drop; cold room held crates 6 days.',
  },
  {
    id: 'seed-002',
    recordedAt: '2026-11-24T14:40:00.000Z',
    farmerName: 'Kavita Jadhav',
    fpoRegion: 'Akola Vidarbha Krishi Sangh, Maharashtra',
    crop: 'Cotton',
    acres: 4.5,
    threatType: 'Pest Outbreak',
    riskScore: 84,
    interventionName: 'Targeted Bio-Pesticide Spot Spray + Pheromone Traps',
    predictedCostInr: 14200,
    predictedSavedInr: 79000,
    predictedNetBenefitInr: 64800,
    actualCostInr: 14900,
    actualSavedInr: 76500,
    actualNetBenefitInr: 61600,
    effectivenessRatio: 0.95,
    notes: 'Spot treatment controlled pink bollworm within 72 hours across 4.5 acres.',
  },
  {
    id: 'seed-003',
    recordedAt: '2026-12-01T09:20:00.000Z',
    farmerName: 'Rajendra Verma',
    fpoRegion: 'Sehore Malwa Sahakari FPO, MP',
    crop: 'Wheat',
    acres: 5.5,
    threatType: 'Weather Stress',
    riskScore: 76,
    interventionName: 'Emergency Field Drainage + Covered FPO Procurement Lift',
    predictedCostInr: 18500,
    predictedSavedInr: 74000,
    predictedNetBenefitInr: 55500,
    actualCostInr: 17800,
    actualSavedInr: 78200,
    actualNetBenefitInr: 60400,
    effectivenessRatio: 1.09,
    notes: 'Pre-rain trenching and tarpaulin collection preserved Grade-A grain moisture.',
  },
  {
    id: 'seed-004',
    recordedAt: '2026-12-03T16:05:00.000Z',
    farmerName: 'Prakash Pawar',
    fpoRegion: 'Lasalgaon Onion Cooperative, Maharashtra',
    crop: 'Onion',
    acres: 4.0,
    threatType: 'Weather Stress',
    riskScore: 72,
    interventionName: 'Ventilated Chawl Buffering + Direct Cooperative Sale',
    predictedCostInr: 21000,
    predictedSavedInr: 82000,
    predictedNetBenefitInr: 61000,
    actualCostInr: 21500,
    actualSavedInr: 80500,
    actualNetBenefitInr: 59000,
    effectivenessRatio: 0.97,
    notes: 'Prevented black-mold bulb rot during high-humidity spell.',
  },
];

export const REGIONAL_BUYERS: Record<string, BuyerMatch[]> = {
  Tomato: [
    {
      name: 'Sahyadri Agro Food Processing Plant',
      type: 'Institutional Pulp & Puree Buyer',
      offeredPricePerKg: 12.5,
      capacityKg: 35000,
      distanceKm: 18,
      pickupWindow: 'Within 18 hours',
    },
    {
      name: 'Deccan Fresh Retail FPO Hub',
      type: 'Direct Grade-A Crate Buyer',
      offeredPricePerKg: 13.0,
      capacityKg: 20000,
      distanceKm: 24,
      pickupWindow: 'Next morning 06:00',
    },
  ],
  Cotton: [
    {
      name: 'Vidarbha Ginning & Spinning Co-op',
      type: 'Direct FPO Ginning Mill',
      offeredPricePerKg: 71.0,
      capacityKg: 12000,
      distanceKm: 14,
      pickupWindow: 'Within 24 hours',
    },
  ],
  Wheat: [
    {
      name: 'Malwa Grain Silos & Millers Guild',
      type: 'Dry-Grain Institutional Processor',
      offeredPricePerKg: 23.5,
      capacityKg: 25000,
      distanceKm: 12,
      pickupWindow: 'Within 12 hours',
    },
  ],
  Rice: [
    {
      name: 'Kaveri Cooperative Rice Millers',
      type: 'Paddy Procurement & Hulling Mill',
      offeredPricePerKg: 27.2,
      capacityKg: 30000,
      distanceKm: 15,
      pickupWindow: 'Within 18 hours',
    },
  ],
  Onion: [
    {
      name: 'Lasalgaon Dehydration & Export Unit',
      type: 'Processing & Export Consolidator',
      offeredPricePerKg: 20.5,
      capacityKg: 30000,
      distanceKm: 11,
      pickupWindow: 'Within 16 hours',
    },
  ],
  Sugarcane: [
    {
      name: 'Narmada Cooperative Sugar Mill',
      type: 'Direct Cane Crushing & Ethanol Unit',
      offeredPricePerKg: 3.3,
      capacityKg: 120000,
      distanceKm: 19,
      pickupWindow: 'Within 24 hours',
    },
  ],
  Soybean: [
    {
      name: 'Indore Soya Crush & Oil Mill',
      type: 'Oilseed Extraction Processor',
      offeredPricePerKg: 45.5,
      capacityKg: 25000,
      distanceKm: 16,
      pickupWindow: 'Within 20 hours',
    },
  ],
};

export const COLD_STORAGES: Record<string, ColdStorageMatch> = {
  Tomato: {
    facilityName: 'Pimpalgaon Packhouse & Pre-Cooler Unit 2',
    location: 'Pimpalgaon Baswant (11 km)',
    availableTons: 42,
    dailyRatePerQuintalInr: 45,
    storageDays: 5,
    distanceKm: 11,
  },
  Cotton: {
    facilityName: 'Akola Moisture-Controlled Bale Godown',
    location: 'MIDC Akola (9 km)',
    availableTons: 65,
    dailyRatePerQuintalInr: 20,
    storageDays: 7,
    distanceKm: 9,
  },
  Wheat: {
    facilityName: 'Sehore Tarpaulin-Sealed Grain Warehouse',
    location: 'Sehore Mandi Road (8 km)',
    availableTons: 90,
    dailyRatePerQuintalInr: 18,
    storageDays: 7,
    distanceKm: 8,
  },
  Rice: {
    facilityName: 'Regional FPO Paddy Drying & Silo Hub',
    location: 'District Agro Park (10 km)',
    availableTons: 80,
    dailyRatePerQuintalInr: 20,
    storageDays: 6,
    distanceKm: 10,
  },
  Onion: {
    facilityName: 'Niphad Ventilated Cold & Chawl Chamber',
    location: 'Niphad Cluster (10 km)',
    availableTons: 55,
    dailyRatePerQuintalInr: 32,
    storageDays: 6,
    distanceKm: 10,
  },
  Sugarcane: {
    facilityName: 'Mill Yard Shaded Cane Staging Bay',
    location: 'Mill Gate Corridor (12 km)',
    availableTons: 120,
    dailyRatePerQuintalInr: 12,
    storageDays: 3,
    distanceKm: 12,
  },
  Soybean: {
    facilityName: 'Dewas Dry-Silo Cooperative Buffer',
    location: 'Dewas Link Corridor (13 km)',
    availableTons: 70,
    dailyRatePerQuintalInr: 22,
    storageDays: 6,
    distanceKm: 13,
  },
};

export const TRANSPORT_FLEETS: Record<string, TransportFleetMatch> = {
  Tomato: {
    fleetName: 'Sahyadri Reefer & Crate Logistics',
    vehicleType: '10-Ton Ventilated Crate Truck',
    capacityKg: 10000,
    freightCostInr: 6800,
    etaHours: 3,
  },
  Cotton: {
    fleetName: 'Vidarbha Rural Bale Carriers',
    vehicleType: 'Tarpaulin-Covered 6-Ton Pickup',
    capacityKg: 6000,
    freightCostInr: 4200,
    etaHours: 4,
  },
  Wheat: {
    fleetName: 'Malwa FPO Grain Shuttle',
    vehicleType: '12-Ton Waterproof Tipper',
    capacityKg: 12000,
    freightCostInr: 5400,
    etaHours: 2.5,
  },
  Rice: {
    fleetName: 'Kaveri Agro Grain Fleet',
    vehicleType: '10-Ton Tarpaulin Grain Carrier',
    capacityKg: 10000,
    freightCostInr: 5200,
    etaHours: 3,
  },
  Onion: {
    fleetName: 'Nashik Mesh-Vent Fleet',
    vehicleType: '10-Ton Breathable Agro Truck',
    capacityKg: 10000,
    freightCostInr: 5900,
    etaHours: 3.5,
  },
  Sugarcane: {
    fleetName: 'Co-op Cane Haulage Tractors',
    vehicleType: '16-Ton Hydraulic Cane Trailer',
    capacityKg: 16000,
    freightCostInr: 6200,
    etaHours: 4,
  },
  Soybean: {
    fleetName: 'Narmada Krishi Transport Pool',
    vehicleType: '9-Ton Covered Bulk Carrier',
    capacityKg: 9000,
    freightCostInr: 4900,
    etaHours: 3,
  },
};

export function getCropLogistics(
  crop: string,
  baselinePrice = 30
): {
  buyer: BuyerMatch;
  coldStorage: ColdStorageMatch;
  transport: TransportFleetMatch;
} {
  const key = Object.keys(REGIONAL_BUYERS).find(
    (k) => k.toLowerCase() === crop.trim().toLowerCase()
  );
  if (key) {
    return {
      buyer: REGIONAL_BUYERS[key][0],
      coldStorage: COLD_STORAGES[key],
      transport: TRANSPORT_FLEETS[key],
    };
  }

  const cleanCrop = crop.trim() || 'Produce';
  return {
    buyer: {
      name: `District FPO ${cleanCrop} Procurement Guild`,
      type: `Direct Institutional ${cleanCrop} Buyer`,
      offeredPricePerKg: Number(Math.max(2, baselinePrice * 0.95).toFixed(1)),
      capacityKg: 25000,
      distanceKm: 15,
      pickupWindow: 'Within 24 hours',
    },
    coldStorage: {
      facilityName: `Regional FPO Multi-Commodity Cold & Dry Store`,
      location: 'District Agro Hub (11 km)',
      availableTons: 50,
      dailyRatePerQuintalInr: 28,
      storageDays: 5,
      distanceKm: 11,
    },
    transport: {
      fleetName: 'FPO Shared Agro Transport Pool',
      vehicleType: '8-Ton Covered Produce Carrier',
      capacityKg: 8000,
      freightCostInr: 5000,
      etaHours: 3.5,
    },
  };
}
