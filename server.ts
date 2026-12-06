import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const geminiApiKey = process.env.GEMINI_API_KEY;
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const PORT = 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const LEDGER_FILE = path.join(DATA_DIR, 'ledger.json');

interface StoredLedgerEntry {
  id: string;
  recordedAt: string;
  farmerId?: string;
  farmerName: string;
  fpoRegion: string;
  crop: string;
  acres: number;
  threatType: string;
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

const DEFAULT_SEED_ENTRIES: StoredLedgerEntry[] = [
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

function ensureLedgerStore(): StoredLedgerEntry[] {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(LEDGER_FILE)) {
    fs.writeFileSync(
      LEDGER_FILE,
      JSON.stringify(DEFAULT_SEED_ENTRIES, null, 2),
      'utf-8'
    );
    return [...DEFAULT_SEED_ENTRIES];
  }
  try {
    const raw = fs.readFileSync(LEDGER_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as StoredLedgerEntry[];
    }
  } catch {
    // Fallback to seed if corrupted
  }
  fs.writeFileSync(
    LEDGER_FILE,
    JSON.stringify(DEFAULT_SEED_ENTRIES, null, 2),
    'utf-8'
  );
  return [...DEFAULT_SEED_ENTRIES];
}

function writeLedgerStore(entries: StoredLedgerEntry[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(LEDGER_FILE, JSON.stringify(entries, null, 2), 'utf-8');
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/ledger', (_req: Request, res: Response) => {
    const entries = ensureLedgerStore().sort((a, b) =>
      b.recordedAt.localeCompare(a.recordedAt)
    );
    res.json({ entries });
  });

  app.post('/api/ledger', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;

    const farmerName =
      typeof body.farmerName === 'string' ? body.farmerName.trim() : '';
    const fpoRegion =
      typeof body.fpoRegion === 'string' ? body.fpoRegion.trim() : '';
    const crop = typeof body.crop === 'string' ? body.crop.trim() : '';
    const threatType =
      typeof body.threatType === 'string' ? body.threatType.trim() : '';
    const interventionName =
      typeof body.interventionName === 'string'
        ? body.interventionName.trim()
        : '';

    const acres = Number(body.acres);
    const riskScore = Number(body.riskScore);
    const predictedCostInr = Number(body.predictedCostInr);
    const predictedSavedInr = Number(body.predictedSavedInr);
    const actualCostInr = Number(body.actualCostInr);
    const actualSavedInr = Number(body.actualSavedInr);
    const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

    if (
      !farmerName ||
      !crop ||
      !threatType ||
      !interventionName ||
      !Number.isFinite(actualCostInr) ||
      actualCostInr < 0 ||
      !Number.isFinite(actualSavedInr) ||
      actualSavedInr < 0
    ) {
      res.status(400).json({
        error:
          'Invalid verification payload. Provide valid farmer, crop, threat, intervention, and non-negative INR amounts.',
      });
      return;
    }

    const predictedNetBenefitInr = Math.round(
      predictedSavedInr - predictedCostInr
    );
    const actualNetBenefitInr = Math.round(actualSavedInr - actualCostInr);
    const effectivenessRatio =
      predictedNetBenefitInr > 0
        ? Number(
            Math.max(
              0,
              Math.min(2.5, actualNetBenefitInr / predictedNetBenefitInr)
            ).toFixed(2)
          )
        : actualNetBenefitInr > 0
        ? 1.0
        : 0;

    const farmerId =
      typeof body.farmerId === 'string' ? body.farmerId.trim() : undefined;

    const newEntry: StoredLedgerEntry = {
      id: `ver-${Date.now()}`,
      recordedAt: new Date().toISOString(),
      ...(farmerId ? { farmerId } : {}),
      farmerName,
      fpoRegion: fpoRegion || 'Regional FPO Cluster',
      crop,
      acres: Number.isFinite(acres) && acres > 0 ? acres : 1,
      threatType,
      riskScore: Number.isFinite(riskScore) ? riskScore : 50,
      interventionName,
      predictedCostInr: Math.round(predictedCostInr),
      predictedSavedInr: Math.round(predictedSavedInr),
      predictedNetBenefitInr,
      actualCostInr: Math.round(actualCostInr),
      actualSavedInr: Math.round(actualSavedInr),
      actualNetBenefitInr,
      effectivenessRatio,
      notes:
        notes ||
        'Verified post-intervention field outcome logged by FPO coordinator.',
    };

    const existing = ensureLedgerStore();
    const updated = [newEntry, ...existing];
    writeLedgerStore(updated);

    res.status(201).json({ entry: newEntry });
  });

  app.post('/api/analyze-risk', async (req: Request, res: Response) => {
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini AI service is not configured. Please verify GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const customRiskDescription =
      typeof body.customRiskDescription === 'string'
        ? body.customRiskDescription.trim().slice(0, 600)
        : '';
    const crop =
      typeof body.crop === 'string' && body.crop.trim()
        ? body.crop.trim().slice(0, 60)
        : '';
    const secondaryCrop =
      typeof body.secondaryCrop === 'string'
        ? body.secondaryCrop.trim().slice(0, 60)
        : '';
    const farmerName =
      typeof body.farmerName === 'string' && body.farmerName.trim()
        ? body.farmerName.trim().slice(0, 80)
        : 'Farmer';
    const villageDistrict =
      typeof body.villageDistrict === 'string' && body.villageDistrict.trim()
        ? body.villageDistrict.trim().slice(0, 100)
        : 'Regional FPO Cluster';

    const acres = Number(body.acres);
    const expectedYieldKg = Number(body.expectedYieldKg);
    const currentMandiPrice = Number(body.currentMandiPrice);
    const forecast7DayPrice = Number(body.forecast7DayPrice);
    const rainfall48hMm = Number(body.rainfall48hMm ?? 0);
    const maxTempC = Number(body.maxTempC ?? 32);
    const humidityPct = Number(body.humidityPct ?? 75);
    const pestTrapCount = Number(body.pestTrapCount ?? 8);

    if (
      !customRiskDescription ||
      !crop ||
      !Number.isFinite(acres) ||
      acres <= 0 ||
      !Number.isFinite(expectedYieldKg) ||
      expectedYieldKg <= 0 ||
      !Number.isFinite(currentMandiPrice) ||
      currentMandiPrice <= 0
    ) {
      res.status(400).json({
        error:
          'Please describe the farm risk and ensure crop, acres, expected yield, and baseline price are valid.',
      });
      return;
    }

    const grossValueInr = Math.round(expectedYieldKg * currentMandiPrice);
    const safeForecastPrice =
      Number.isFinite(forecast7DayPrice) && forecast7DayPrice > 0
        ? forecast7DayPrice
        : currentMandiPrice;

    const prompt = `Analyze this Indian smallholder farmer's reported field/market risk and produce a realistic multi-agent agronomic & economic recovery plan in INR.

Farmer Context:
- Farmer: ${farmerName}
- Village/District: ${villageDistrict}
- Primary Crop: ${crop}${secondaryCrop ? ` (Secondary: ${secondaryCrop})` : ''}
- Cultivated Area: ${acres} acres
- Expected Total Harvest: ${expectedYieldKg} kg
- Current Selling Price: ₹${currentMandiPrice}/kg (Total Gross Harvest Value: ₹${grossValueInr})
- 7-Day Forecast Price Baseline: ₹${safeForecastPrice}/kg
- Field Conditions: 48h Rainfall ${rainfall48hMm} mm, Max Temp ${maxTempC}°C, Relative Humidity ${humidityPct}%, Pest Trap Count ${pestTrapCount}/trap

Farmer's Reported Risk / Situation:
"${customRiskDescription}"

Instructions:
1. Classify the threat specifically (2-4 words, e.g. "Viral Leaf Curl", "Irrigation Deficit", "Hailstorm Warning", "Mandi Closure Disruption", "Soil Salinity Stress") and assign threatCategory ("Pest & Disease", "Weather & Water", or "Market & Supply").
2. Compute realistic riskScore (15-96) and projectedLossPct (8-75) grounded in the reported issue, crop biology, and ₹${grossValueInr} gross crop value.
3. Write verdictHeadlineEn: ONE crisp plain-language sentence telling the farmer what is happening on their ${acres} acres of ${crop} and how much money (in ₹ formatted with Indian commas) the recommended action protects.
4. Provide exactly 3 short jargon-free reasons (title + 1-sentence detail mentioning INR or physical impact) and a realistic 7-number daily price array forecast7DayPrices (Today to Day 7 in ₹/kg).
5. Provide 3 practical agricultural/logistics interventions scaled realistically to ${acres} acres and ₹${grossValueInr} harvest value. Ensure the top recommended option has the highest net benefit (expectedSavedValueInr - costInr) and realistic Indian farm input/logistics costs in INR.
6. Provide Recovery Agent logistics matching the crop and threat: partnerStepLabel, partnerName (local FPO agronomy team, bio-input dealer, irrigation crew, or cold hub), partnerDetail, buyerName, buyerType, offeredPricePerKg, pickupWindow, transportFleetName, transportVehicleType, transportEtaHours, coldStorageName (empty string if not needed), a concise 3-line summaryEn, and a simple everyday Hindi summaryHi (Devanagari script) a smallholder farmer can immediately understand.`;

    const attempts: Array<{ model: string; useThinkingLow: boolean; timeoutMs: number }> = [
      { model: 'gemini-4-hydrogen', useThinkingLow: true, timeoutMs: 12000 },
      { model: 'gemini-3.1-flash-lite', useThinkingLow: false, timeoutMs: 15000 },
    ];
    let lastError: unknown = null;

    for (let i = 0; i < attempts.length; i++) {
      const { model, useThinkingLow, timeoutMs } = attempts[i];
      try {
        const generatePromise = ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction:
              'You are KisanSathi AI, a calm, practical agricultural risk and recovery economist serving Indian smallholder farmers and FPOs. Keep every explanation concise, grounded in Indian agronomy and INR economics, and free of technical jargon.',
            ...(useThinkingLow
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                primaryThreat: { type: Type.STRING },
                threatCategory: {
                  type: Type.STRING,
                  enum: ['Pest & Disease', 'Weather & Water', 'Market & Supply'],
                },
                riskScore: { type: Type.NUMBER },
                projectedLossPct: { type: Type.NUMBER },
                verdictHeadlineEn: { type: Type.STRING },
                weatherSeverity: { type: Type.NUMBER },
                pestSeverity: { type: Type.NUMBER },
                marketSeverity: { type: Type.NUMBER },
                threeReasons: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      detail: { type: Type.STRING },
                    },
                    required: ['title', 'detail'],
                  },
                },
                reasoningEn: { type: Type.STRING },
                reasoningHi: { type: Type.STRING },
                forecast7DayPrices: {
                  type: Type.ARRAY,
                  items: { type: Type.NUMBER },
                },
                interventions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      name: { type: Type.STRING },
                      category: { type: Type.STRING },
                      description: { type: Type.STRING },
                      costInr: { type: Type.NUMBER },
                      expectedSavedValueInr: { type: Type.NUMBER },
                      recommended: { type: Type.BOOLEAN },
                    },
                    required: [
                      'id',
                      'name',
                      'category',
                      'description',
                      'costInr',
                      'expectedSavedValueInr',
                      'recommended',
                    ],
                  },
                },
                recovery: {
                  type: Type.OBJECT,
                  properties: {
                    partnerStepLabel: { type: Type.STRING },
                    partnerName: { type: Type.STRING },
                    partnerDetail: { type: Type.STRING },
                    buyerName: { type: Type.STRING },
                    buyerType: { type: Type.STRING },
                    offeredPricePerKg: { type: Type.NUMBER },
                    pickupWindow: { type: Type.STRING },
                    transportFleetName: { type: Type.STRING },
                    transportVehicleType: { type: Type.STRING },
                    transportEtaHours: { type: Type.NUMBER },
                    coldStorageName: { type: Type.STRING },
                    summaryEn: { type: Type.STRING },
                    summaryHi: { type: Type.STRING },
                  },
                  required: [
                    'partnerStepLabel',
                    'partnerName',
                    'partnerDetail',
                    'buyerName',
                    'buyerType',
                    'offeredPricePerKg',
                    'pickupWindow',
                    'transportFleetName',
                    'transportVehicleType',
                    'transportEtaHours',
                    'coldStorageName',
                    'summaryEn',
                    'summaryHi',
                  ],
                },
              },
              required: [
                'primaryThreat',
                'threatCategory',
                'riskScore',
                'projectedLossPct',
                'verdictHeadlineEn',
                'weatherSeverity',
                'pestSeverity',
                'marketSeverity',
                'threeReasons',
                'reasoningEn',
                'reasoningHi',
                'forecast7DayPrices',
                'interventions',
                'recovery',
              ],
            },
          },
        });

        const response = await Promise.race([
          generatePromise,
          new Promise<never>((_, reject) =>
            setTimeout(
              () => reject(new Error('503 UNAVAILABLE: Upstream timeout')),
              timeoutMs
            )
          ),
        ]);

        const rawText = (response.text ?? '').trim();
        if (!rawText) {
          throw new Error('Gemini AI returned an empty response.');
        }

        const parsed = JSON.parse(rawText);
        res.json({ analysis: parsed });
        return;
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        const isTransient =
          msg.includes('503') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED');
        if (isTransient && i < attempts.length - 1) {
          continue;
        }
        break;
      }
    }

    const rawMessage =
      lastError instanceof Error
        ? lastError.message
        : 'Upstream Gemini request failed.';
    let cleanMessage = rawMessage;
    try {
      const parsedErr = JSON.parse(rawMessage) as {
        error?: { message?: string };
      };
      if (parsedErr?.error?.message) {
        cleanMessage = parsedErr.error.message;
      }
    } catch {
      // keep rawMessage
    }
    res.status(502).json({
      error: `Unable to analyze custom risk right now: ${cleanMessage}`,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KisanSathi AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
