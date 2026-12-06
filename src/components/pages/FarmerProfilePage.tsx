import { useState, type FormEvent } from 'react';
import { CheckCircle2, Sprout } from 'lucide-react';
import type { FarmerAccount } from '../../types/agri';
import { CROP_LIST, getCropBaselineDefaults } from '../../engine/presets';
import { formatInr, formatNumberIn } from '../../utils/format';

interface FarmerProfilePageProps {
  account: FarmerAccount;
  onSaveProfile: (updatedAccount: FarmerAccount) => void;
}

export function FarmerProfilePage({
  account,
  onSaveProfile,
}: FarmerProfilePageProps) {
  const isStandardCrop = CROP_LIST.some(
    (c) => c.toLowerCase() === account.primaryCrop.toLowerCase()
  );

  const [fullName, setFullName] = useState(account.fullName);
  const [villageDistrict, setVillageDistrict] = useState(
    account.villageDistrict
  );
  const [phone, setPhone] = useState(account.phone);
  const [cropSelection, setCropSelection] = useState<string>(
    isStandardCrop
      ? CROP_LIST.find(
          (c) => c.toLowerCase() === account.primaryCrop.toLowerCase()
        ) || 'Tomato'
      : 'Custom Crop'
  );
  const [customCrop, setCustomCrop] = useState<string>(
    isStandardCrop ? '' : account.primaryCrop
  );
  const [secondaryCrop, setSecondaryCrop] = useState(account.secondaryCrop);
  const [acres, setAcres] = useState(String(account.acres));
  const [yieldPerAcreKg, setYieldPerAcreKg] = useState(
    String(account.yieldPerAcreKg)
  );
  const [baselinePricePerKg, setBaselinePricePerKg] = useState(
    String(account.baselinePricePerKg)
  );

  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleCropDropdownChange = (nextCrop: string) => {
    setCropSelection(nextCrop);
    setSavedNotice(null);
    if (nextCrop !== 'Custom Crop') {
      const defaults = getCropBaselineDefaults(nextCrop);
      setYieldPerAcreKg(String(defaults.yieldPerAcreKg));
      setBaselinePricePerKg(String(defaults.baselinePricePerKg));
    }
  };

  const parsedAcres = Number(acres);
  const parsedYieldPerAcre = Number(yieldPerAcreKg);
  const parsedPrice = Number(baselinePricePerKg);
  const totalExpectedKg =
    Number.isFinite(parsedAcres) &&
    Number.isFinite(parsedYieldPerAcre) &&
    parsedAcres > 0 &&
    parsedYieldPerAcre > 0
      ? Math.round(parsedAcres * parsedYieldPerAcre)
      : 0;
  const totalGrossValueInr =
    totalExpectedKg > 0 && Number.isFinite(parsedPrice) && parsedPrice > 0
      ? Math.round(totalExpectedKg * parsedPrice)
      : 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSavedNotice(null);

    const resolvedPrimaryCrop =
      cropSelection === 'Custom Crop' ? customCrop.trim() : cropSelection;

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!villageDistrict.trim()) {
      setError('Please enter your village and district.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 6) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (!resolvedPrimaryCrop) {
      setError('Please select or enter your primary crop.');
      return;
    }
    if (!Number.isFinite(parsedAcres) || parsedAcres <= 0) {
      setError('Cultivated acres must be greater than 0.');
      return;
    }
    if (!Number.isFinite(parsedYieldPerAcre) || parsedYieldPerAcre <= 0) {
      setError('Expected yield per acre (kg) must be greater than 0.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Baseline selling price (₹/kg) must be greater than 0.');
      return;
    }

    setError(null);
    const updated: FarmerAccount = {
      ...account,
      fullName: fullName.trim(),
      villageDistrict: villageDistrict.trim(),
      phone: phone.trim(),
      primaryCrop: resolvedPrimaryCrop,
      secondaryCrop: secondaryCrop.trim(),
      acres: parsedAcres,
      yieldPerAcreKg: parsedYieldPerAcre,
      baselinePricePerKg: parsedPrice,
    };

    onSaveProfile(updated);
    setSavedNotice(
      `Profile saved for ${updated.primaryCrop} (${updated.acres} acres). All agent calculations updated.`
    );
  };

  return (
    <div className="space-y-8 animate-fade-up">
      {/* 1-Sentence Headline Summary */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-7">
        <p className="text-xs font-medium text-[#2D6A4F]">
          Farmer Profile &amp; Crop Setup
        </p>
        <h1 className="mt-2 text-2xl sm:text-[28px] font-semibold leading-snug text-[#1F2937] max-w-3xl text-balance">
          Keep your crop, acreage, and baseline selling price updated so every
          risk and savings calculation matches your farm.
        </h1>
      </section>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <label
              htmlFor="profile-fullName"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Full Name
            </label>
            <input
              id="profile-fullName"
              type="text"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setSavedNotice(null);
              }}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
            />
          </div>

          <div>
            <label
              htmlFor="profile-village"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Village / District
            </label>
            <input
              id="profile-village"
              type="text"
              value={villageDistrict}
              onChange={(e) => {
                setVillageDistrict(e.target.value);
                setSavedNotice(null);
              }}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
            />
          </div>

          <div>
            <label
              htmlFor="profile-phone"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Phone Number
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setSavedNotice(null);
              }}
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-4 border-t border-[#E5E7EB]">
          <div>
            <label
              htmlFor="profile-primary-crop"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Primary Crop
            </label>
            <select
              id="profile-primary-crop"
              value={cropSelection}
              onChange={(e) => handleCropDropdownChange(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
            >
              {CROP_LIST.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="Custom Crop">Custom Crop...</option>
            </select>
          </div>

          {cropSelection === 'Custom Crop' && (
            <div>
              <label
                htmlFor="profile-custom-crop"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Custom Crop Name
              </label>
              <input
                id="profile-custom-crop"
                type="text"
                placeholder="e.g. Turmeric, Chilli, Banana"
                value={customCrop}
                onChange={(e) => {
                  setCustomCrop(e.target.value);
                  setSavedNotice(null);
                }}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="profile-secondary-crop"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Secondary Crop (Optional)
            </label>
            <input
              id="profile-secondary-crop"
              type="text"
              placeholder="e.g. Onion, Moong"
              value={secondaryCrop}
              onChange={(e) => {
                setSecondaryCrop(e.target.value);
                setSavedNotice(null);
              }}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
            />
          </div>

          <div>
            <label
              htmlFor="profile-acres"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Cultivated Acres
            </label>
            <input
              id="profile-acres"
              type="number"
              step="0.25"
              min="0.25"
              value={acres}
              onChange={(e) => {
                setAcres(e.target.value);
                setSavedNotice(null);
              }}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
            />
          </div>

          <div>
            <label
              htmlFor="profile-yield-per-acre"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Expected Yield per Acre (kg)
            </label>
            <input
              id="profile-yield-per-acre"
              type="number"
              step="50"
              min="50"
              value={yieldPerAcreKg}
              onChange={(e) => {
                setYieldPerAcreKg(e.target.value);
                setSavedNotice(null);
              }}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
            />
          </div>

          <div>
            <label
              htmlFor="profile-baseline-price"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Baseline Selling Price (₹/kg)
            </label>
            <input
              id="profile-baseline-price"
              type="number"
              step="0.5"
              min="0.5"
              value={baselinePricePerKg}
              onChange={(e) => {
                setBaselinePricePerKg(e.target.value);
                setSavedNotice(null);
              }}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
            />
          </div>
        </div>

        {/* Live Farm Total Strip */}
        <div className="bg-[#F8F9F7] border border-[#E5E7EB] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm text-slate-700">
            <Sprout className="w-4 h-4 text-[#2D6A4F]" aria-hidden="true" />
            <span>
              Total Expected Harvest:{' '}
              <strong className="font-mono tabular-nums text-[#1F2937]">
                {formatNumberIn(totalExpectedKg)} kg
              </strong>
            </span>
          </div>
          <div className="text-sm text-slate-700">
            Estimated Gross Crop Value:{' '}
            <strong className="font-mono tabular-nums text-[#2D6A4F]">
              {formatInr(totalGrossValueInr)}
            </strong>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="text-xs font-medium text-[#C85A32] bg-[#C85A32]/8 border border-[#C85A32]/25 rounded-lg px-3 py-2"
          >
            {error}
          </p>
        )}

        {savedNotice && (
          <p
            role="status"
            className="flex items-center gap-2 text-xs font-medium text-[#2D6A4F] bg-[#2D6A4F]/8 border border-[#2D6A4F]/25 rounded-lg px-3.5 py-2.5"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{savedNotice}</span>
          </p>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#2D6A4F] hover:bg-[#14281D] rounded-xl transition-colors cursor-pointer"
          >
            Save Profile &amp; Recalculate
          </button>
        </div>
      </form>
    </div>
  );
}
