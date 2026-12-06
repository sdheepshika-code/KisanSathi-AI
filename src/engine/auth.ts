import type {
  FarmerAccount,
  FarmerSavedState,
  FarmProfile,
} from '../types/agri';
import { getCropBaselineDefaults } from './presets';

const ACCOUNTS_KEY = 'khetrakshak_accounts_v1';
const SESSION_KEY = 'khetrakshak_session_v1';
const FARMER_STATE_PREFIX = 'khetrakshak_farmer_state_v1_';

export const DEMO_FARMER_SEED: Omit<FarmerAccount, 'passwordHash'> & {
  demoPassword: string;
} = {
  id: 'farmer-demo-ramesh',
  fullName: 'Ramesh Patil',
  phone: '9822001122',
  email: 'ramesh@kisansathi.in',
  villageDistrict: 'Nashik, Maharashtra',
  primaryCrop: 'Tomato',
  secondaryCrop: 'Onion',
  acres: 3.5,
  yieldPerAcreKg: 8000,
  baselinePricePerKg: 14,
  createdAt: '2026-11-01T08:00:00.000Z',
  demoPassword: 'demo1234',
};

export async function hashPassword(password: string): Promise<string> {
  const normalized = password.trim();
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const data = new TextEncoder().encode(`khetrakshak-salt:${normalized}`);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback for non-WebCrypto test environments
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a_${(hash >>> 0).toString(16)}`;
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export async function ensureDemoAccountSeeded(): Promise<FarmerAccount[]> {
  const storage = getStorage();
  const demoHash = await hashPassword(DEMO_FARMER_SEED.demoPassword);
  const demoAccount: FarmerAccount = {
    id: DEMO_FARMER_SEED.id,
    fullName: DEMO_FARMER_SEED.fullName,
    phone: DEMO_FARMER_SEED.phone,
    email: DEMO_FARMER_SEED.email,
    villageDistrict: DEMO_FARMER_SEED.villageDistrict,
    primaryCrop: DEMO_FARMER_SEED.primaryCrop,
    secondaryCrop: DEMO_FARMER_SEED.secondaryCrop,
    acres: DEMO_FARMER_SEED.acres,
    yieldPerAcreKg: DEMO_FARMER_SEED.yieldPerAcreKg,
    baselinePricePerKg: DEMO_FARMER_SEED.baselinePricePerKg,
    passwordHash: demoHash,
    createdAt: DEMO_FARMER_SEED.createdAt,
  };

  if (!storage) {
    return [demoAccount];
  }

  let accounts: FarmerAccount[] = [];
  try {
    const raw = storage.getItem(ACCOUNTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        accounts = parsed as FarmerAccount[];
      }
    }
  } catch {
    accounts = [];
  }

  if (!accounts.some((acc) => acc.id === demoAccount.id)) {
    accounts = [demoAccount, ...accounts];
    storage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  }
  return accounts;
}

export async function registerFarmerAccount(input: {
  fullName: string;
  phone: string;
  villageDistrict: string;
  primaryCrop: string;
  acres: number;
  password: string;
}): Promise<{ ok: true; account: FarmerAccount } | { ok: false; error: string }> {
  const fullName = input.fullName.trim();
  const phone = input.phone.trim();
  const villageDistrict = input.villageDistrict.trim();
  const primaryCrop = input.primaryCrop.trim();
  const acres = Number(input.acres);
  const password = input.password;

  if (!fullName) {
    return { ok: false, error: 'Please enter your full name.' };
  }
  if (!phone || phone.length < 6) {
    return { ok: false, error: 'Please enter a valid mobile number or email.' };
  }
  if (!villageDistrict) {
    return { ok: false, error: 'Please enter your village and district.' };
  }
  if (!primaryCrop) {
    return { ok: false, error: 'Please choose or type your primary crop.' };
  }
  if (!Number.isFinite(acres) || acres <= 0) {
    return { ok: false, error: 'Cultivated acres must be greater than 0.' };
  }
  if (!password || password.length < 4) {
    return {
      ok: false,
      error: 'Password must be at least 4 characters long.',
    };
  }

  const accounts = await ensureDemoAccountSeeded();
  const duplicate = accounts.find(
    (acc) => acc.phone.toLowerCase() === phone.toLowerCase()
  );
  if (duplicate) {
    return {
      ok: false,
      error: 'An account with this mobile number already exists. Please sign in.',
    };
  }

  const defaults = getCropBaselineDefaults(primaryCrop);
  const passwordHash = await hashPassword(password);
  const newAccount: FarmerAccount = {
    id: `farmer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fullName,
    phone,
    villageDistrict,
    primaryCrop,
    secondaryCrop: '',
    acres,
    yieldPerAcreKg: defaults.yieldPerAcreKg,
    baselinePricePerKg: defaults.baselinePricePerKg,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  const updated = [...accounts, newAccount];
  const storage = getStorage();
  if (storage) {
    storage.setItem(ACCOUNTS_KEY, JSON.stringify(updated));
  }
  saveActiveSession(newAccount.id);
  return { ok: true, account: newAccount };
}

export async function authenticateFarmerAccount(
  identifier: string,
  password: string
): Promise<{ ok: true; account: FarmerAccount } | { ok: false; error: string }> {
  const cleanId = identifier.trim().toLowerCase();
  if (!cleanId || !password) {
    return {
      ok: false,
      error: 'Enter your mobile number / email and password.',
    };
  }

  const accounts = await ensureDemoAccountSeeded();
  const match = accounts.find(
    (acc) =>
      acc.phone.toLowerCase() === cleanId ||
      (acc.email && acc.email.toLowerCase() === cleanId)
  );
  if (!match) {
    return {
      ok: false,
      error: 'No farmer account found with that mobile number or email.',
    };
  }

  const passwordHash = await hashPassword(password);
  if (passwordHash !== match.passwordHash) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }

  saveActiveSession(match.id);
  return { ok: true, account: match };
}

export function updateSavedFarmerAccount(updated: FarmerAccount): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    const raw = storage.getItem(ACCOUNTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as FarmerAccount[]) : [];
    const next = Array.isArray(parsed)
      ? parsed.map((acc) => (acc.id === updated.id ? updated : acc))
      : [updated];
    if (!next.some((acc) => acc.id === updated.id)) {
      next.push(updated);
    }
    storage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    storage.setItem(ACCOUNTS_KEY, JSON.stringify([updated]));
  }
}

export function saveActiveSession(farmerId: string): void {
  const storage = getStorage();
  if (storage) {
    storage.setItem(SESSION_KEY, farmerId);
  }
}

export function clearActiveSession(): void {
  const storage = getStorage();
  if (storage) {
    storage.removeItem(SESSION_KEY);
  }
}

export async function restoreLoggedInFarmer(): Promise<FarmerAccount | null> {
  const storage = getStorage();
  if (!storage) return null;
  const activeId = storage.getItem(SESSION_KEY);
  if (!activeId) return null;

  const accounts = await ensureDemoAccountSeeded();
  return accounts.find((acc) => acc.id === activeId) ?? null;
}

export function loadFarmerSavedState(farmerId: string): FarmerSavedState | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(`${FARMER_STATE_PREFIX}${farmerId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FarmerSavedState;
    if (parsed && parsed.orchestration && parsed.orchestration.profile) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

export function saveFarmerSavedState(
  farmerId: string,
  state: FarmerSavedState
): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(
      `${FARMER_STATE_PREFIX}${farmerId}`,
      JSON.stringify(state)
    );
  } catch {
    // Ignore quota failures
  }
}

export function buildFarmProfileFromAccount(
  account: FarmerAccount,
  overrides?: Partial<FarmProfile>
): FarmProfile {
  const acres = Math.max(0.25, account.acres || 1);
  const defaults = getCropBaselineDefaults(account.primaryCrop);
  const yieldPerAcreKg = account.yieldPerAcreKg || defaults.yieldPerAcreKg;
  const baselinePrice =
    account.baselinePricePerKg || defaults.baselinePricePerKg;

  // If this is the demo tomato farmer on default profile, give realistic Tomato scenario defaults
  const isTomatoDemo =
    account.id === DEMO_FARMER_SEED.id &&
    account.primaryCrop === 'Tomato' &&
    !overrides;

  return {
    farmerName: account.fullName,
    fpoRegion: account.villageDistrict,
    phone: account.phone,
    crop: account.primaryCrop,
    secondaryCrop: account.secondaryCrop,
    acres,
    yieldPerAcreKg,
    expectedYieldKg: Math.round(acres * yieldPerAcreKg),
    currentMandiPrice: baselinePrice,
    forecast7DayPrice: isTomatoDemo
      ? Number((baselinePrice * 0.5).toFixed(1))
      : Number((baselinePrice * 0.84).toFixed(1)),
    rainfall48hMm: isTomatoDemo ? 22 : 18,
    maxTempC: 32,
    humidityPct: isTomatoDemo ? 88 : 76,
    pestTrapCount: 10,
    customRiskQuery: '',
    ...overrides,
  };
}
