import React, { useState, useMemo } from 'react';
import {
  Shield,
  Key,
  Smartphone,
  History,
  Lock,
  Download,
  Trash2,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
  UserCheck,
  Server,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';

const PREFS_KEY = 'sza_security_prefs_v1';

interface SecurityPrefs {
  twoFactorEnabled: boolean;
  localLockConfigured: boolean;
  updatedAt?: string;
}

function loadSecurityPrefs(): SecurityPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { twoFactorEnabled: false, localLockConfigured: false };
}

export const SecuritySettingsPage: React.FC = () => {
  const { siteSettings, role, cloudSyncStatus, lastCloudSync, adminSession, setActivePage } = useAcademy();

  const initialPrefs = useMemo(() => loadSecurityPrefs(), []);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(initialPrefs.twoFactorEnabled);
  const [localLockConfigured, setLocalLockConfigured] = useState(initialPrefs.localLockConfigured);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const browserInfo = useMemo(() => {
    if (typeof window === 'undefined') {
      return {
        agentSummary: 'Web Browser Session',
        timezone: 'UTC',
        origin: 'Active Session',
        protocol: 'HTTPS',
      };
    }
    const ua = navigator.userAgent || '';
    const browserName = ua.includes('Edg')
      ? 'Microsoft Edge'
      : ua.includes('Chrome')
      ? 'Google Chrome'
      : ua.includes('Firefox')
      ? 'Mozilla Firefox'
      : ua.includes('Safari')
      ? 'Apple Safari'
      : 'Web Browser';
    const platform = navigator.platform || 'Desktop / Mobile';
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Timezone';
    return {
      agentSummary: `${browserName} (${platform})`,
      timezone,
      origin: window.location.origin,
      protocol: window.location.protocol.replace(':', '').toUpperCase(),
    };
  }, []);

  const activeSessions = useMemo(() => {
    const list = [
      {
        id: 'current-browser',
        device: browserInfo.agentSummary,
        details: `Origin: ${browserInfo.origin} • Timezone: ${browserInfo.timezone}`,
        badge: 'Active Now',
        lastActive: 'Current Session',
      },
    ];
    if (adminSession) {
      list.push({
        id: 'admin-token',
        device: 'Authenticated Admin Console Token',
        details: `Admin: ${adminSession.email || 'Owner Admin'} • Expires: ${new Date(
          adminSession.expiresAt
        ).toLocaleString()}`,
        badge: 'Verified Token',
        lastActive: 'SessionStorage',
      });
    }
    return list;
  }, [browserInfo, adminSession]);

  const savePrefs = (next: SecurityPrefs) => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ ...next, updatedAt: new Date().toISOString() }));
    } catch {}
  };

  const handleSaveLocalLock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPin || newPin.length < 6) {
      setStatusMessage({ text: 'Portal security passphrase must be at least 6 characters long.', type: 'error' });
      return;
    }
    if (newPin !== confirmPin) {
      setStatusMessage({ text: 'Passphrases do not match. Please re-enter.', type: 'error' });
      return;
    }

    setLocalLockConfigured(true);
    savePrefs({ twoFactorEnabled, localLockConfigured: true });
    setStatusMessage({
      text: 'Browser portal security preference saved. Master Admin login continues to be verified via the server gate.',
      type: 'success',
    });
    setNewPin('');
    setConfirmPin('');
    setTimeout(() => setStatusMessage(null), 5000);
  };

  const handleExportData = () => {
    const backupData = {
      academy: siteSettings.academyName,
      headOffice: siteSettings.headOfficeCity,
      userRole: role,
      adminAuthenticated: Boolean(adminSession),
      twoFactorEnabled,
      timezone: browserInfo.timezone,
      exportDate: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', url);
    downloadAnchor.setAttribute('download', `shaheen-academy-security-export-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleClearOfflineCache = () => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('sz_') || k === PREFS_KEY)) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      setTwoFactorEnabled(false);
      setLocalLockConfigured(false);
      setStatusMessage({
        text: `Cleared ${keysToRemove.length} offline browser cache entries safely.`,
        type: 'success',
      });
    } catch {
      setStatusMessage({ text: 'Unable to clear browser cache.', type: 'error' });
    }
    setTimeout(() => setStatusMessage(null), 5000);
  };

  return (
    <div className="bg-red-950 text-white min-h-screen py-10 px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 bg-red-900/60 rounded-2xl border border-amber-500/30 text-amber-400">
            <Shield className="w-10 h-10" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-amber-100">
            Security & Account Settings
          </h1>
          <p className="text-xs sm:text-sm text-red-200">
            Portal Security Preferences, Live Browser Telemetry & Data Export Controls
          </p>
          <div className="text-[11px] text-amber-300 font-mono">
            Protocol: {browserInfo.protocol} • Role: <span className="uppercase font-bold text-emerald-400">{role}</span>
          </div>
        </div>

        {/* Status Alert Banner */}
        {statusMessage && (
          <div
            className={`p-4 rounded-xl flex items-center gap-3 text-sm font-semibold border ${
              statusMessage.type === 'success'
                ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200'
                : 'bg-red-900/80 border-red-500 text-red-100'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Cloud Security & Server Status */}
        <div className="bg-red-900/60 border border-amber-500/30 rounded-2xl p-5 shadow-lg flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-bold text-amber-200">Database & Server Authentication Status</div>
              <div className="text-xs text-red-200">
                Cloud Sync:{' '}
                <span className="text-emerald-400 font-bold uppercase">{cloudSyncStatus}</span>{' '}
                • Admin Gate:{' '}
                <span className="text-amber-300 font-bold">
                  {adminSession ? 'Authenticated' : 'Locked'}
                </span>
              </div>
            </div>
          </div>
          <div className="text-xs font-mono text-amber-300 bg-red-950/70 px-3 py-1.5 rounded-lg border border-red-800">
            Last Sync: {lastCloudSync || 'Ready'}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Portal Security Passphrase */}
          <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 text-xs sm:text-sm text-red-100 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-red-800 pb-3">
              <div className="flex items-center gap-2 text-base font-bold text-amber-200">
                <Key className="w-5 h-5 text-amber-400" />
                <span>Portal Security Preference</span>
              </div>
              {localLockConfigured && (
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                  Configured
                </span>
              )}
            </div>

            <p className="text-xs text-red-200">
              Set a local browser preference passphrase or manage your Master Admin login at the{' '}
              <button
                type="button"
                onClick={() => setActivePage('admin-portal')}
                className="text-amber-300 underline font-bold"
              >
                Admin Security Gate
              </button>
              .
            </p>

            <form onSubmit={handleSaveLocalLock} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-red-200 mb-1">Portal Security Passphrase</label>
                <div className="relative">
                  <input
                    type={showPin ? 'text' : 'password'}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full bg-red-950 text-white px-3.5 py-2 rounded-xl text-xs border border-red-700 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    aria-label="Toggle visibility"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-3 top-2.5 text-red-300 hover:text-amber-200"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-red-200 mb-1">Confirm Passphrase</label>
                <input
                  type={showPin ? 'text' : 'password'}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  placeholder="Re-type passphrase"
                  className="w-full bg-red-950 text-white px-3.5 py-2 rounded-xl text-xs border border-red-700 focus:outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-amber-500 hover:bg-amber-400 text-red-950 font-bold py-2.5 rounded-xl transition-all shadow-md text-xs flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>Save Security Preference</span>
              </button>
            </form>
          </div>

          {/* Card 2: Two-Factor Authentication Preference */}
          <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 text-xs sm:text-sm text-red-100 space-y-4 shadow-xl flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-base font-bold text-amber-200 border-b border-red-800 pb-3">
                <Smartphone className="w-5 h-5 text-emerald-400" />
                <span>Two-Factor Verification Preference</span>
              </div>
              <p className="text-xs text-red-200 leading-relaxed">
                Require coordinator WhatsApp confirmation for high-privilege billing edits and administrative actions.
              </p>
              <div className="p-3.5 rounded-xl bg-red-950/80 border border-red-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-amber-300 text-xs">WhatsApp Coordinator Check</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !twoFactorEnabled;
                      setTwoFactorEnabled(next);
                      savePrefs({ twoFactorEnabled: next, localLockConfigured });
                      setStatusMessage({
                        text: next
                          ? '2FA security preference enabled on this browser.'
                          : '2FA security preference disabled.',
                        type: 'success',
                      });
                      setTimeout(() => setStatusMessage(null), 4000);
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                      twoFactorEnabled
                        ? 'bg-emerald-500 text-red-950'
                        : 'bg-red-800 text-red-200 hover:bg-red-700'
                    }`}
                  >
                    {twoFactorEnabled ? 'Enabled ✓' : 'Enable 2FA'}
                  </button>
                </div>
                <div className="text-[11px] text-red-300">
                  Coordinator Contact: <span className="text-amber-200 font-mono">{siteSettings.whatsappNumber}</span>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200">
              <strong>Security Notice:</strong> Academy staff will never ask for your Admin password or personal bank PIN over phone calls.
            </div>
          </div>
        </div>

        {/* Card 3: Live Session Telemetry */}
        <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 sm:p-8 text-xs sm:text-sm text-red-100 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-red-800 pb-3">
            <div className="flex items-center gap-2 text-base font-bold text-amber-200">
              <History className="w-5 h-5 text-amber-400" />
              <span>Current Browser &amp; Token Telemetry</span>
            </div>
            <span className="text-xs text-emerald-400 font-mono font-semibold">
              {activeSessions.length} Active {activeSessions.length === 1 ? 'Session' : 'Sessions'}
            </span>
          </div>

          <div className="space-y-2.5">
            {activeSessions.map((s) => (
              <div
                key={s.id}
                className="p-3.5 rounded-xl bg-red-950/80 border border-red-800/80 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-amber-100 text-xs">{s.device}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      {s.badge}
                    </span>
                  </div>
                  <div className="text-[11px] text-red-300">{s.details}</div>
                </div>
                <div className="text-xs text-red-400 font-mono">{s.lastActive}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Card 4: Data Privacy, Export & Offline Cache Reset */}
        <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 sm:p-8 text-xs sm:text-sm text-red-100 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 text-base font-bold text-amber-200 border-b border-red-800 pb-3">
            <UserCheck className="w-5 h-5 text-emerald-400" />
            <span>Data Export &amp; Offline Browser Cache</span>
          </div>

          <p className="text-xs text-red-200 leading-relaxed">
            Download a JSON summary of your current portal security configuration or clear local browser cache entries on shared devices.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleExportData}
              className="bg-red-950 hover:bg-red-900 text-amber-300 border border-amber-500/40 font-bold px-4 py-2.5 rounded-xl transition-all shadow-md text-xs flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span>Export Security Summary (.JSON)</span>
            </button>

            <button
              type="button"
              onClick={handleClearOfflineCache}
              className="bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-700 font-bold px-4 py-2.5 rounded-xl transition-all shadow-md text-xs flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4 text-red-400" />
              <span>Clear Offline Cache</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

