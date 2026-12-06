import { useState, type FormEvent } from 'react';
import { ArrowRight, ShieldCheck, Sprout, UserCheck } from 'lucide-react';
import type { FarmerAccount } from '../types/agri';
import { CROP_LIST } from '../engine/presets';
import {
  authenticateFarmerAccount,
  DEMO_FARMER_SEED,
  registerFarmerAccount,
} from '../engine/auth';

interface AuthPageProps {
  onAuthenticated: (account: FarmerAccount) => void;
}

export function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<'signin' | 'register'>('signin');

  // Sign In state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Registration state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [villageDistrict, setVillageDistrict] = useState('');
  const [selectedCrop, setSelectedCrop] = useState<string>('Tomato');
  const [customCrop, setCustomCrop] = useState('');
  const [acres, setAcres] = useState('3.5');
  const [regPassword, setRegPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const result = await authenticateFarmerAccount(identifier, loginPassword);
      if (result.ok) {
        onAuthenticated(result.account);
      } else {
        setError(result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const result = await authenticateFarmerAccount(
        DEMO_FARMER_SEED.phone,
        DEMO_FARMER_SEED.demoPassword
      );
      if (result.ok) {
        onAuthenticated(result.account);
      } else {
        setError(result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const resolvedCrop =
      selectedCrop === 'Custom Crop' ? customCrop.trim() : selectedCrop;
    setIsSubmitting(true);
    try {
      const result = await registerFarmerAccount({
        fullName,
        phone,
        villageDistrict,
        primaryCrop: resolvedCrop,
        acres: Number(acres),
        password: regPassword,
      });
      if (result.ok) {
        onAuthenticated(result.account);
      } else {
        setError(result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9F7] text-[#1F2937] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Brand & Calm Agronomy Panel */}
      <aside className="lg:col-span-5 bg-[#14281D] text-white px-8 py-10 sm:px-12 sm:py-14 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <Sprout className="w-6 h-6 text-[#A7D7B8]" aria-hidden="true" />
            <span className="text-xl font-semibold tracking-tight">
              KisanSathi AI
            </span>
          </div>

          <h1 className="mt-10 text-3xl sm:text-4xl font-semibold leading-tight tracking-tight text-white max-w-md text-balance">
            Calm, clear risk &amp; recovery orchestration for your harvest.
          </h1>
          <p className="mt-4 text-sm text-white/75 leading-relaxed max-w-md">
            Built for smallholder farmers and Farmer Producer Organisations to
            spot crop or price threats early, compare savings in rupees, and
            dispatch trusted buyers only with your consent.
          </p>

          {/* Minimal Geometric Line-Art Illustration */}
          <div className="mt-10 p-6 rounded-2xl bg-white/5 border border-white/10 max-w-md">
            <svg
              viewBox="0 0 320 96"
              className="w-full h-auto"
              aria-hidden="true"
            >
              <line
                x1="16"
                y1="78"
                x2="304"
                y2="78"
                stroke="#2D6A4F"
                strokeWidth="1.5"
              />
              <path
                d="M42 78 C42 52, 58 38, 76 36 C74 56, 62 72, 42 78 Z"
                fill="none"
                stroke="#A7D7B8"
                strokeWidth="1.6"
              />
              <path
                d="M42 78 C42 56, 28 44, 18 42 C20 58, 30 70, 42 78 Z"
                fill="none"
                stroke="#A7D7B8"
                strokeWidth="1.6"
              />
              <path
                d="M120 56 L154 56"
                stroke="#A7D7B8"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <rect
                x="168"
                y="34"
                width="44"
                height="44"
                rx="10"
                fill="none"
                stroke="#A7D7B8"
                strokeWidth="1.6"
              />
              <path
                d="M182 56 L188 62 L200 48"
                fill="none"
                stroke="#E9C46A"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M226 56 L260 56"
                stroke="#A7D7B8"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <circle
                cx="284"
                cy="56"
                r="16"
                fill="none"
                stroke="#E9C46A"
                strokeWidth="1.6"
              />
              <text
                x="284"
                y="61"
                textAnchor="middle"
                fontSize="14"
                fill="#E9C46A"
                fontFamily="IBM Plex Mono, monospace"
              >
                ₹
              </text>
            </svg>
            <div className="mt-4 grid grid-cols-3 gap-3 text-xs text-white/80">
              <div>
                <p className="font-semibold text-white">1. Analyze</p>
                <p className="text-white/65 mt-0.5">Any field or price risk</p>
              </div>
              <div>
                <p className="font-semibold text-white">2. Compare</p>
                <p className="text-white/65 mt-0.5">Clear INR savings</p>
              </div>
              <div>
                <p className="font-semibold text-white">3. Approve</p>
                <p className="text-white/65 mt-0.5">Dispatch on consent</p>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-10 text-xs text-white/60 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#A7D7B8] shrink-0" aria-hidden="true" />
          <span>Your farm profile and verified harvest ledger remain private to your account.</span>
        </p>
      </aside>

      {/* Right Sign In / Registration Workspace */}
      <main className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 shadow-xs animate-fade-up">
          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Account access mode"
            className="grid grid-cols-2 p-1 bg-[#F8F9F7] border border-[#E5E7EB] rounded-xl mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                mode === 'signin'
                  ? 'bg-white text-[#1F2937] shadow-xs'
                  : 'text-slate-600 hover:text-[#1F2937]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#1F2937] shadow-xs'
                  : 'text-slate-600 hover:text-[#1F2937]'
              }`}
            >
              Register New Farmer
            </button>
          </div>

          {mode === 'signin' ? (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold text-[#1F2937]">
                  Farmer Sign In
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Access your saved crop setup, risk alerts, and recovery ledger.
                </p>
              </div>

              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Mobile Number or Email
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="e.g. 9822001122"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-medium text-[#C85A32] bg-[#C85A32]/8 border border-[#C85A32]/25 rounded-lg px-3 py-2"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#14281D] hover:bg-[#2D6A4F] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
              >
                <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="pt-4 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={handleDemoLogin}
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#2D6A4F] bg-[#F8F9F7] hover:bg-slate-200/70 border border-[#2D6A4F]/30 rounded-xl transition-colors cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Demo Farmer Login (Ramesh Patil)</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <h2 className="text-xl font-semibold text-[#1F2937]">
                  Register New Farmer
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Set up your farm once to tailor every risk score and recovery plan.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="reg-fullName"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="reg-fullName"
                    type="text"
                    placeholder="e.g. Suresh Kulkarni"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-phone"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Mobile Number
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    placeholder="e.g. 9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-village"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Village / District
                </label>
                <input
                  id="reg-village"
                  type="text"
                  placeholder="e.g. Satara, Maharashtra"
                  value={villageDistrict}
                  onChange={(e) => setVillageDistrict(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="reg-crop"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Primary Crop
                  </label>
                  <select
                    id="reg-crop"
                    value={selectedCrop}
                    onChange={(e) => setSelectedCrop(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                  >
                    {CROP_LIST.map((crop) => (
                      <option key={crop} value={crop}>
                        {crop}
                      </option>
                    ))}
                    <option value="Custom Crop">Custom Crop...</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="reg-acres"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Cultivated Acres
                  </label>
                  <input
                    id="reg-acres"
                    type="number"
                    step="0.25"
                    min="0.25"
                    value={acres}
                    onChange={(e) => setAcres(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                  />
                </div>
              </div>

              {selectedCrop === 'Custom Crop' && (
                <div>
                  <label
                    htmlFor="reg-custom-crop"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Enter Custom Crop Name
                  </label>
                  <input
                    id="reg-custom-crop"
                    type="text"
                    placeholder="e.g. Turmeric, Chilli, Banana"
                    value={customCrop}
                    onChange={(e) => setCustomCrop(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Password
                </label>
                <input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Minimum 4 characters"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-medium text-[#C85A32] bg-[#C85A32]/8 border border-[#C85A32]/25 rounded-lg px-3 py-2"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2D6A4F] hover:bg-[#14281D] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
              >
                <span>
                  {isSubmitting
                    ? 'Creating Account...'
                    : 'Create Farmer Account'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
