import { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  Home,
  LogOut,
  Menu,
  Scale,
  Sprout,
  Truck,
  UserCog,
  X,
} from 'lucide-react';
import type {
  AppPageId,
  FarmerAccount,
  OrchestrationResult,
  PresetScenario,
} from '../types/agri';
import { PRESET_SCENARIOS } from '../engine/presets';

interface SidebarNavProps {
  account: FarmerAccount;
  activePage: AppPageId;
  activePresetId: string | null;
  orchestration: OrchestrationResult;
  onSelectPage: (page: AppPageId) => void;
  onSelectPreset: (preset: PresetScenario) => void;
  onSelectMyFarm: () => void;
  onLogout: () => void;
}

export function SidebarNav({
  account,
  activePage,
  activePresetId,
  orchestration,
  onSelectPage,
  onSelectPreset,
  onSelectMyFarm,
  onLogout,
}: SidebarNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { profile, recoveryPlan } = orchestration;

  const navItems: Array<{
    id: AppPageId;
    label: string;
    icon: typeof Home;
    statusDot?: 'pending' | 'approved' | 'declined';
  }> = [
    { id: 'overview', label: 'At-a-Glance Summary', icon: Home },
    { id: 'risk', label: '1. Risk Agent', icon: Activity },
    { id: 'decision', label: '2. Decision Agent', icon: Scale },
    {
      id: 'recovery',
      label: '3. Recovery Agent',
      icon: Truck,
      statusDot:
        recoveryPlan.status === 'PENDING_APPROVAL'
          ? 'pending'
          : recoveryPlan.status === 'DECLINED'
          ? 'declined'
          : 'approved',
    },
    { id: 'verification', label: '4. Verification Agent', icon: ClipboardCheck },
    { id: 'profile', label: 'Farmer Profile & Crop Setup', icon: UserCog },
  ];

  const handleScenarioChange = (value: string) => {
    if (value === 'my-farm') {
      onSelectMyFarm();
      return;
    }
    const found = PRESET_SCENARIOS.find((p) => p.id === value);
    if (found) {
      onSelectPreset(found);
    }
  };

  const handleNavClick = (id: AppPageId) => {
    onSelectPage(id);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Wordmark */}
      <div className="px-6 pt-6 pb-5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Sprout className="w-5 h-5 text-[#A7D7B8]" aria-hidden="true" />
          <span className="text-lg font-semibold tracking-tight text-white">
            KisanSathi AI
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-white/70 hover:text-white rounded-md"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Quick Farm / Preset Switcher */}
      <div className="px-5 py-4 border-b border-white/10">
        <label
          htmlFor="farm-scenario-switcher"
          className="block text-xs font-medium text-[#A7D7B8] mb-2"
        >
          Active Farm &amp; Quick Presets
        </label>
        <select
          id="farm-scenario-switcher"
          value={activePresetId || 'my-farm'}
          onChange={(e) => handleScenarioChange(e.target.value)}
          className="w-full px-3 py-2.5 text-sm bg-[#1E3A2B] text-white border border-white/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A7D7B8] cursor-pointer"
        >
          <option value="my-farm">
            My Farm — {account.primaryCrop} ({account.acres} ac)
          </option>
          {PRESET_SCENARIOS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              Preset: {preset.label}
            </option>
          ))}
        </select>
      </div>

      {/* 6 Focused Pages */}
      <nav aria-label="Workspace pages" className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full text-left px-3.5 py-2.5 rounded-lg transition-colors duration-150 flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A7D7B8] ${
                isActive
                  ? 'bg-[#2D6A4F] text-white font-medium'
                  : 'text-white/80 hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-[#A7D7B8]'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-sm truncate">{item.label}</span>
              </span>

              {item.statusDot === 'approved' && (
                <CheckCircle2
                  className="w-4 h-4 text-[#A7D7B8] shrink-0"
                  aria-label="Dispatched"
                />
              )}
              {item.statusDot === 'pending' && (
                <span className="text-[11px] font-medium text-amber-200 shrink-0">
                  Review
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Logged-In Farmer Badge & Logout Control */}
      <div className="px-5 py-4 border-t border-white/10 space-y-3">
        <div className="text-xs text-white/75 space-y-0.5">
          <p className="font-semibold text-white truncate">{account.fullName}</p>
          <p className="truncate">{account.villageDistrict}</p>
          <p className="font-mono tabular-nums text-[#A7D7B8] pt-0.5">
            {profile.crop} · {profile.acres} acres
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-white/90 bg-white/8 hover:bg-white/15 border border-white/15 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 text-[#A7D7B8]" aria-hidden="true" />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header */}
      <div className="lg:hidden sticky top-0 z-30 bg-[#14281D] text-white px-4 py-3 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2">
          <Sprout className="w-5 h-5 text-[#A7D7B8]" aria-hidden="true" />
          <span className="text-base font-semibold tracking-tight">
            KisanSathi AI
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          className="p-2 text-white/85 hover:text-white rounded-md"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-[#14281D] text-white">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary sidebar navigation"
        className="hidden lg:block w-72 shrink-0 bg-[#14281D] text-white sticky top-0 h-screen"
      >
        {sidebarContent}
      </aside>
    </>
  );
}
