import { useState, type FormEvent } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import type { FarmProfile } from '../types/agri';
import { CROP_LIST } from '../engine/presets';

interface EditFarmModalProps {
  isOpen: boolean;
  profile: FarmProfile;
  onClose: () => void;
  onApply: (nextProfile: FarmProfile) => void;
}

export function EditFarmModal({
  isOpen,
  profile,
  onClose,
  onApply,
}: EditFarmModalProps) {
  const [draft, setDraft] = useState<FarmProfile>(profile);
  const [trackedKey, setTrackedKey] = useState<string>(
    `${isOpen}:${profile.farmerName}:${profile.crop}:${profile.acres}`
  );
  const currentKey = `${isOpen}:${profile.farmerName}:${profile.crop}:${profile.acres}`;
  if (isOpen && trackedKey !== currentKey) {
    setTrackedKey(currentKey);
    setDraft(profile);
  }

  const [error, setError] = useState<string | null>(null);

  if (!isOpen) {
    return null;
  }

  const updateField = <K extends keyof FarmProfile>(
    key: K,
    value: FarmProfile[K]
  ) => {
    setError(null);
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const updateNumber = (key: keyof FarmProfile, raw: string) => {
    const num = raw === '' ? 0 : Number(raw);
    updateField(key, (Number.isNaN(num) ? 0 : num) as never);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.farmerName.trim()) {
      setError('Please enter a farmer name.');
      return;
    }
    if (!draft.crop.trim()) {
      setError('Please enter a crop name.');
      return;
    }
    if (draft.acres <= 0 || draft.expectedYieldKg <= 0) {
      setError('Acres and Expected Yield must be greater than 0.');
      return;
    }
    if (draft.currentMandiPrice <= 0 || draft.forecast7DayPrice <= 0) {
      setError('Mandi and 7-day forecast prices must be greater than ₹0.');
      return;
    }
    if (draft.humidityPct < 0 || draft.humidityPct > 100) {
      setError('Humidity must be between 0% and 100%.');
      return;
    }
    if (draft.rainfall48hMm < 0 || draft.pestTrapCount < 0) {
      setError('Rainfall and Pest Trap Count cannot be negative.');
      return;
    }

    setError(null);
    onApply(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-farm-modal-title"
    >
      <div className="bg-white border border-[#E5E7EB] rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 bg-[#14281D] text-white flex items-center justify-between rounded-t-2xl">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal
              className="w-5 h-5 text-[#A7D7B8]"
              aria-hidden="true"
            />
            <h2 id="edit-farm-modal-title" className="text-lg font-semibold">
              Adjust Farm Inputs
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-white/75 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="modal-farmerName"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Farmer Name
              </label>
              <input
                id="modal-farmerName"
                type="text"
                value={draft.farmerName}
                onChange={(e) => updateField('farmerName', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>

            <div>
              <label
                htmlFor="modal-fpoRegion"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Village / District
              </label>
              <input
                id="modal-fpoRegion"
                type="text"
                value={draft.fpoRegion}
                onChange={(e) => updateField('fpoRegion', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="modal-crop"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Crop
              </label>
              <input
                id="modal-crop"
                type="text"
                list="modal-crop-suggestions"
                value={draft.crop}
                onChange={(e) => updateField('crop', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
              <datalist id="modal-crop-suggestions">
                {CROP_LIST.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="modal-acres"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Acres
              </label>
              <input
                id="modal-acres"
                type="number"
                step="0.25"
                min="0.25"
                value={draft.acres}
                onChange={(e) => updateNumber('acres', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>

            <div>
              <label
                htmlFor="modal-yield"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Expected Yield (kg)
              </label>
              <input
                id="modal-yield"
                type="number"
                step="100"
                min="100"
                value={draft.expectedYieldKg}
                onChange={(e) =>
                  updateNumber('expectedYieldKg', e.target.value)
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="modal-mandiPrice"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Mandi Price (₹/kg)
              </label>
              <input
                id="modal-mandiPrice"
                type="number"
                step="0.5"
                min="1"
                value={draft.currentMandiPrice}
                onChange={(e) =>
                  updateNumber('currentMandiPrice', e.target.value)
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>

            <div>
              <label
                htmlFor="modal-forecastPrice"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                7-Day Price (₹/kg)
              </label>
              <input
                id="modal-forecastPrice"
                type="number"
                step="0.5"
                min="0.5"
                value={draft.forecast7DayPrice}
                onChange={(e) =>
                  updateNumber('forecast7DayPrice', e.target.value)
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>

            <div>
              <label
                htmlFor="modal-rainfall"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                48h Rainfall (mm)
              </label>
              <input
                id="modal-rainfall"
                type="number"
                step="1"
                min="0"
                value={draft.rainfall48hMm}
                onChange={(e) => updateNumber('rainfall48hMm', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>

            <div>
              <label
                htmlFor="modal-temp"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Max Temp (°C)
              </label>
              <input
                id="modal-temp"
                type="number"
                step="1"
                min="0"
                max="55"
                value={draft.maxTempC}
                onChange={(e) => updateNumber('maxTempC', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="modal-humidity"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Humidity (%)
              </label>
              <input
                id="modal-humidity"
                type="number"
                step="1"
                min="0"
                max="100"
                value={draft.humidityPct}
                onChange={(e) => updateNumber('humidityPct', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>

            <div>
              <label
                htmlFor="modal-pestTrap"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Pest Trap Count (per trap)
              </label>
              <input
                id="modal-pestTrap"
                type="number"
                step="1"
                min="0"
                value={draft.pestTrapCount}
                onChange={(e) => updateNumber('pestTrapCount', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-semibold text-[#C85A32] bg-[#C85A32]/8 border border-[#C85A32]/25 rounded-lg px-3 py-2"
            >
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E5E7EB]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-[#F8F9F7] hover:bg-slate-200/70 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-[#2D6A4F] hover:bg-[#14281D] rounded-lg cursor-pointer"
            >
              Apply &amp; Recalculate
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
