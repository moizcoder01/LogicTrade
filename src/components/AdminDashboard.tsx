import React, { useState, useEffect, useCallback } from 'react';
import { ProjectItem, AppUser } from '../types';
import { getImgbbApiKey, setImgbbApiKey } from '../utils/imageUpload';
import {
  checkIsAdmin,
  validateAdminSession,
  verifyAdminPassword,
  clearAdminSession,
  getAdminSecurityStatus,
  getSessionRemainingMinutes,
  validatePasswordStrength,
  syncAdminSecurityConfig,
  changeAdminPassword,
  getAdminAuditLog,
  clearAdminAuditLog,
  AdminAuditEntry,
  logAuditEntry,
} from '../utils/adminAuth';
import {
  ShieldCheck,
  ShieldAlert,
  Cpu,
  Layers,
  CheckCircle2,
  DollarSign,
  Key,
  Database,
  Trash2,
  ExternalLink,
  Download,
  Search,
  AlertTriangle,
  RefreshCw,
  Lock,
  Unlock,
  Check,
  X,
  Eye,
  EyeOff,
  Clock,
  Activity,
  FileText,
  AlertCircle,
  Edit,
  UserCheck,
  Sparkles,
  Copy,
} from 'lucide-react';
import { isProjectFeatured, getFeaturedRemainingDays } from '../types';
import { db } from '../firebase';
import { doc, updateDoc, Timestamp } from 'firebase/firestore';

interface AdminDashboardProps {
  currentUser: AppUser | null;
  projects: ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
  onEditProject?: (project: ProjectItem) => void;
  onDeleteProject: (projectId: string) => void;
  onToggleStatus: (project: ProjectItem) => void;
  onSeedSampleData: () => Promise<void>;
  onClearAllProjects?: () => Promise<void>;
  onBackToHome: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentUser,
  projects,
  onSelectProject,
  onEditProject,
  onDeleteProject,
  onToggleStatus,
  onSeedSampleData,
  onBackToHome,
}) => {
  // Navigation tabs within Admin
  const [activeTab, setActiveTab] = useState<'listings' | 'security' | 'imgbb' | 'database'>('listings');

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'sold'>('all');
  const [featuredFilter, setFeaturedFilter] = useState<'all' | 'featured' | 'standard'>('all');
  const [processingFeatureId, setProcessingFeatureId] = useState<string | null>(null);
  const [featuredActionToast, setFeaturedActionToast] = useState<string | null>(null);
  const [adminProjectToDelete, setAdminProjectToDelete] = useState<ProjectItem | null>(null);
  const [copiedProjectId, setCopiedProjectId] = useState<string | null>(null);

  // ImgBB state
  const [imgbbKeyInput, setImgbbKeyInput] = useState(getImgbbApiKey());
  const [keySavedMessage, setKeySavedMessage] = useState(false);
  const [isTestingImgbb, setIsTestingImgbb] = useState(false);
  const [imgbbTestResult, setImgbbTestResult] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);

  // Security & Authentication Gate state
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);
  const [gateErrorMessage, setGateErrorMessage] = useState<string | null>(null);
  const [gateSuccessMessage, setGateSuccessMessage] = useState<string | null>(null);

  // Live security status
  const [securityStatus, setSecurityStatus] = useState(getAdminSecurityStatus());
  const [sessionRemainingMinutes, setSessionRemainingMinutes] = useState(getSessionRemainingMinutes());
  const [auditLogs, setAuditLogs] = useState<AdminAuditEntry[]>([]);

  // State to re-trigger security evaluation
  const [sessionNonce, setSessionNonce] = useState(0);
  const [isVerifyingSession, setIsVerifyingSession] = useState(false);

  // Check admin authorization (strict master key session)
  const hasAdminAccess = checkIsAdmin(currentUser);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordChangeError, setPasswordChangeError] = useState<string | null>(null);
  const [passwordChangeSuccess, setPasswordChangeSuccess] = useState<string | null>(null);

  // Sync security state with Firestore on mount
  useEffect(() => {
    let isMounted = true;
    syncAdminSecurityConfig().then(() => {
      if (isMounted) {
        setSecurityStatus(getAdminSecurityStatus());
        setSessionNonce((prev) => prev + 1);
      }
    }).catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  // Refresh status tick (lockout countdown, session expiry)
  useEffect(() => {
    const updateStats = () => {
      setSecurityStatus(getAdminSecurityStatus());
      setSessionRemainingMinutes(getSessionRemainingMinutes());
      setAuditLogs(getAdminAuditLog());
    };

    updateStats();
    const interval = setInterval(updateStats, 1000);
    return () => clearInterval(interval);
  }, [sessionNonce]);

  // Handle password unlock submission for initialized password
  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordInput) return;

    setIsSubmittingPassword(true);
    setGateErrorMessage(null);
    setGateSuccessMessage(null);

    try {
      const result = await verifyAdminPassword(passwordInput);

      if (result.success) {
        setGateSuccessMessage('Access granted! Unlocking administrative terminal...');
        setPasswordInput('');
        setTimeout(() => {
          setSessionNonce((prev) => prev + 1);
        }, 400);
      } else {
        setGateErrorMessage(result.error || 'Authentication failed. Access denied.');
        setSecurityStatus(getAdminSecurityStatus());
      }
    } catch (err: any) {
      setGateErrorMessage('Security subsystem error during verification: ' + err.message);
    } finally {
      setIsSubmittingPassword(false);
    }
  };

  // Emergency lockdown
  const handleEmergencyLockout = () => {
    clearAdminSession();
    setSessionNonce((prev) => prev + 1);
    setGateErrorMessage('Admin session logged out. Enter your admin password to re-enter.');
  };

  // Change master password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordChangeError(null);
    setPasswordChangeSuccess(null);

    if (!currentPassword) {
      setPasswordChangeError('Please enter your current admin password.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordChangeError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordChangeError('New passwords do not match.');
      return;
    }

    const res = await changeAdminPassword(currentPassword, newPassword);
    if (res.success) {
      setPasswordChangeSuccess('Admin password successfully updated! This is now your only accepted password.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setSessionNonce((prev) => prev + 1);
      setTimeout(() => setPasswordChangeSuccess(null), 5000);
    } else {
      setPasswordChangeError(res.error || 'Failed to update password.');
    }
  };

  // ImgBB actions
  const handleSaveImgbbKey = () => {
    setImgbbApiKey(imgbbKeyInput);
    setKeySavedMessage(true);
    logAuditEntry('ImgBB API key updated in system configuration', 'info');
    setTimeout(() => setKeySavedMessage(false), 2500);
  };

  const handleTestImgbb = async () => {
    const key = imgbbKeyInput.trim() || getImgbbApiKey();
    if (!key) {
      setImgbbTestResult('Please enter an ImgBB API key first.');
      return;
    }

    setIsTestingImgbb(true);
    setImgbbTestResult(null);

    try {
      const testBase64 =
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
      const formData = new FormData();
      formData.append('image', testBase64);

      const res = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(key)}`, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        setImgbbTestResult(`Success! Connected to ImgBB. Verified upload URL: ${data.data.url}`);
        logAuditEntry('ImgBB API connectivity test succeeded', 'success');
      } else {
        setImgbbTestResult(`ImgBB error: ${data.error?.message || 'Invalid API key'}`);
        logAuditEntry('ImgBB API test failed: ' + (data.error?.message || 'Invalid key'), 'warning');
      }
    } catch (err: any) {
      setImgbbTestResult(`Network error testing ImgBB: ${err.message}`);
    } finally {
      setIsTestingImgbb(false);
    }
  };

  const handleSeed = async () => {
    if (window.confirm('Load sample DLD projects in PKR into Firestore?')) {
      setIsSeeding(true);
      try {
        await onSeedSampleData();
        logAuditEntry('Seeded sample DLD course projects in PKR', 'success');
      } finally {
        setIsSeeding(false);
      }
    }
  };

  const handleExportJSON = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(projects, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `dld_projects_backup_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    logAuditEntry(`Exported ${projects.length} marketplace listings as JSON`, 'info');
  };

  // Metrics
  const totalProjects = projects.length;
  const featuredProjectsCount = projects.filter((p) => isProjectFeatured(p)).length;
  const activeProjects = projects.filter((p) => p.status === 'active').length;
  const soldProjects = projects.filter((p) => p.status === 'sold').length;
  const totalInventoryPKR = projects
    .filter((p) => p.status === 'active')
    .reduce((acc, curr) => acc + (Number(curr.price) || 0), 0);

  // Quick Feature Toggle Handlers
  const handleFeatureForDays = async (project: ProjectItem, days: 7 | 30) => {
    try {
      setProcessingFeatureId(project.id);
      const expirationDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
      const featuredUntilTimestamp = Timestamp.fromDate(expirationDate);

      const projectRef = doc(db, 'projects', project.id);
      await updateDoc(projectRef, {
        isFeatured: true,
        featuredUntil: featuredUntilTimestamp,
      });

      logAuditEntry(
        `Feature Project (${days}d)`,
        'success',
        `Project "${project.title}" (ID: ${project.id}) featured until ${expirationDate.toLocaleDateString()}`
      );

      setFeaturedActionToast(
        `"${project.title}" (ID: ${project.id}) is now Featured for ${days === 7 ? '7 Days' : '1 Month'}!`
      );
      setTimeout(() => setFeaturedActionToast(null), 4500);
    } catch (err: any) {
      console.error('Failed to feature project:', err);
      alert('Failed to update feature status: ' + (err.message || err));
    } finally {
      setProcessingFeatureId(null);
    }
  };

  const handleRemoveFeature = async (project: ProjectItem) => {
    try {
      setProcessingFeatureId(project.id);
      const projectRef = doc(db, 'projects', project.id);
      await updateDoc(projectRef, {
        isFeatured: false,
        featuredUntil: null,
      });

      logAuditEntry(
        `Remove Feature`,
        'info',
        `Feature status removed from "${project.title}" (ID: ${project.id})`
      );

      setFeaturedActionToast(`Feature status removed from "${project.title}" (ID: ${project.id}).`);
      setTimeout(() => setFeaturedActionToast(null), 4500);
    } catch (err: any) {
      console.error('Failed to remove feature:', err);
      alert('Failed to remove feature: ' + (err.message || err));
    } finally {
      setProcessingFeatureId(null);
    }
  };

  const handleCopyProjectId = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedProjectId(id);
    setTimeout(() => {
      setCopiedProjectId((prev) => (prev === id ? null : prev));
    }, 2500);
  };

  // Filtered list (supports searching by Project ID, title, seller name, or components)
  const filteredProjects = projects.filter((p) => {
    const term = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !term ||
      p.id.toLowerCase().includes(term) ||
      p.title.toLowerCase().includes(term) ||
      p.sellerName.toLowerCase().includes(term) ||
      (p.sellerContact && p.sellerContact.toLowerCase().includes(term)) ||
      p.components.some((c) => c.toLowerCase().includes(term));
    const matchesStatus = statusFilter === 'all' ? true : p.status === statusFilter;
    const isFeatured = isProjectFeatured(p);
    const matchesFeatured =
      featuredFilter === 'all'
        ? true
        : featuredFilter === 'featured'
        ? isFeatured
        : !isFeatured;
    return matchesSearch && matchesStatus && matchesFeatured;
  });

  // Strength check for password update input
  const newPassStrength = validatePasswordStrength(newPassword);

  // =========================================================================
  // RENDER: SECURITY VAULT GATEKEEPER (If user is not authorized)
  // =========================================================================
  if (isVerifyingSession) {
    return (
      <div className="min-h-[85vh] py-12 px-4 sm:px-6 flex items-center justify-center bg-slate-900 text-slate-100">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-purple-950/60 border border-purple-600/40 text-purple-400 shadow-inner">
            <RefreshCw className="w-8 h-8 text-purple-400 animate-spin" />
          </div>
          <h2 className="text-lg font-bold text-white font-mono">Verifying Security Session...</h2>
          <p className="text-xs text-slate-400">Validating cryptographic session signature & enclave status</p>
        </div>
      </div>
    );
  }

  if (!hasAdminAccess) {
    return (
      <div className="min-h-[85vh] py-12 px-4 sm:px-6 flex items-center justify-center bg-slate-900 text-slate-100">
        <div className="max-w-xl w-full">
          {/* Outer Vault Container */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl backdrop-blur-md relative overflow-hidden">
            {/* Top Glow Accent */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-600 via-purple-600 to-blue-600"></div>

            {/* Header / Security Emblem */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-purple-950/60 border border-purple-600/40 text-purple-400 mb-4 shadow-inner">
                {securityStatus.isLockedOut ? (
                  <ShieldAlert className="w-8 h-8 text-red-500 animate-pulse" />
                ) : (
                  <Lock className="w-8 h-8 text-purple-400" />
                )}
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] font-mono uppercase tracking-widest text-slate-400 mb-2">
                <span className="w-2 h-2 rounded-full bg-purple-500 animate-ping"></span>
                <span>Restricted Admin Portal</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white mb-2">
                Administrative Security Vault
              </h1>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Only authenticated administrators with the master password may access this terminal.
              </p>
            </div>

            {/* Lockout Warning Banner if rate-limited */}
            {securityStatus.isLockedOut ? (
              <div className="mb-6 bg-red-950/70 border border-red-800 rounded-2xl p-4 text-red-200 text-xs flex items-start gap-3 animate-pulse">
                <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm text-red-300 mb-1">
                    Security Lockout Active
                  </div>
                  <p className="text-red-300/90 mb-2">
                    Multiple consecutive invalid passcode attempts detected. Input is frozen to prevent brute-force dictionary attacks.
                  </p>
                  <div className="font-mono font-bold text-base text-white bg-red-900/60 px-2.5 py-1 rounded inline-flex items-center gap-1.5 border border-red-700">
                    <Clock className="w-4 h-4" />
                    <span>Cooldown: {securityStatus.lockoutRemainingSeconds}s remaining</span>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Error Message */}
            {gateErrorMessage && !securityStatus.isLockedOut && (
              <div className="mb-6 bg-red-950/60 border border-red-800/80 rounded-xl p-3.5 text-xs text-red-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{gateErrorMessage}</span>
                </div>
                <button
                  onClick={() => setGateErrorMessage(null)}
                  className="text-red-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Success Message */}
            {gateSuccessMessage && (
              <div className="mb-6 bg-emerald-950/60 border border-emerald-800/80 rounded-xl p-3.5 text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{gateSuccessMessage}</span>
              </div>
            )}

            {/* REGULAR ADMIN LOGIN FORM (ONLY ACCEPTS MASTER PASSWORD) */}
            <form onSubmit={handleUnlockSubmit} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold text-slate-300">
                    Enter Admin Master Password:
                  </label>
                  <span className="text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    Protected by Salted SHA-256
                  </span>
                </div>

                <div className="relative">
                  <Key className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    id="admin-vault-password-input"
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    disabled={securityStatus.isLockedOut || isSubmittingPassword}
                    placeholder={
                      securityStatus.isLockedOut
                        ? `Locked (${securityStatus.lockoutRemainingSeconds}s remaining)`
                        : 'Enter master password...'
                    }
                    className="w-full pl-10 pr-11 py-3 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 disabled:opacity-50 font-mono"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-300"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Brute-force warning indicator */}
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 px-1">
                  <span>
                    Failed attempts:{' '}
                    <strong className="text-purple-400 font-mono">
                      {securityStatus.failedAttempts} / 5
                    </strong>
                  </span>
                  <span>Auto-lockout after 3 and 5 fails</span>
                </div>
              </div>

              {/* Submit Button */}
              <button
                id="btn-submit-vault-password"
                type="submit"
                disabled={securityStatus.isLockedOut || isSubmittingPassword || !passwordInput}
                className="w-full py-3 px-4 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
              >
                {isSubmittingPassword ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying Cryptographic Digest...</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-4 h-4" />
                    <span>Authenticate & Enter Admin Panel</span>
                  </>
                )}
              </button>
            </form>

            <div className="flex items-center justify-between text-xs pt-4 mt-6 border-t border-slate-800">
              <button
                type="button"
                onClick={onBackToHome}
                className="text-slate-400 hover:text-slate-200 transition-colors"
              >
                ← Return to Marketplace
              </button>
              <span className="text-[11px] text-slate-500 font-mono">
                Protected Administrative Session
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER: UNLOCKED ADMIN DASHBOARD
  // =========================================================================
  return (
    <div
      className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 box-border transition-colors"
      style={{ color: 'var(--app-text-primary)' }}
    >
      {/* Top Header & Session Bar */}
      <div
        className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b transition-colors"
        style={{ borderColor: 'var(--app-card-border)' }}
      >
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-md">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--app-text-primary)' }}>
                Admin Operations & Security Vault
              </h1>
              <span className="text-[11px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>UNLOCKED</span>
              </span>
            </div>
            <p className="text-xs" style={{ color: 'var(--app-text-muted)' }}>
              Hardware exchange listings oversight, ImgBB configuration, PKR inventory value, and cryptographic security settings.
            </p>
          </div>
        </div>

        {/* Action Controls & Emergency Lockdown */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1.5 font-mono"
            style={{
              backgroundColor: 'var(--app-chip-bg)',
              borderColor: 'var(--app-card-border)',
              color: 'var(--app-text-secondary)',
            }}
          >
            <Clock className="w-3.5 h-3.5 text-purple-600" />
            <span>
              Session: <strong>{sessionRemainingMinutes}m</strong> left
            </span>
          </div>

          <button
            id="admin-emergency-lock-btn"
            onClick={handleEmergencyLockout}
            className="text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
            title="Immediately revoke admin token and lock terminal"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Lock Terminal</span>
          </button>

          <button
            onClick={() => {
              clearAdminSession();
              onBackToHome();
            }}
            className="text-xs sm:text-sm font-medium px-3.5 py-1.5 rounded-xl border transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--app-card-bg)',
              borderColor: 'var(--app-card-border)',
              color: 'var(--app-text-primary)',
            }}
          >
            ← Public Store
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div
        className="flex border-b text-sm font-medium gap-2 sm:gap-4 overflow-x-auto"
        style={{ borderColor: 'var(--app-card-border)' }}
      >
        <button
          onClick={() => setActiveTab('listings')}
          className={`pb-3 px-3 flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'listings'
              ? 'border-purple-600 text-purple-700 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Marketplace Listings & Feature Controls ({projects.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`pb-3 px-3 flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'security'
              ? 'border-purple-600 text-purple-700 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Security & Master Password</span>
        </button>

        <button
          onClick={() => setActiveTab('imgbb')}
          className={`pb-3 px-3 flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'imgbb'
              ? 'border-purple-600 text-purple-700 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Key className="w-4 h-4" />
          <span>ImgBB API Integration</span>
        </button>

        <button
          onClick={() => setActiveTab('database')}
          className={`pb-3 px-3 flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'database'
              ? 'border-purple-600 text-purple-700 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Database & Backup</span>
        </button>
      </div>

      {/* Metrics Row (Always visible for quick pulse) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Total Listings</span>
            <Layers className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{totalProjects}</div>
          <span className="text-[11px] text-slate-400">All student submissions</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Featured Listings</span>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-600">{featuredProjectsCount}</div>
          <span className="text-[11px] text-slate-400">Active carousel highlights</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Available for Sale</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">{activeProjects}</div>
          <span className="text-[11px] text-slate-400">Ready for purchase</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Completed / Sold</span>
            <Cpu className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-slate-700">{soldProjects}</div>
          <span className="text-[11px] text-slate-400">Marked handed over</span>
        </div>
      </div>

      {/* Action Toast Notification */}
      {featuredActionToast && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs font-semibold flex items-center justify-between shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{featuredActionToast}</span>
          </div>
          <button
            onClick={() => setFeaturedActionToast(null)}
            className="text-amber-700 hover:text-amber-950 font-bold text-xs cursor-pointer p-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* TAB 1: LISTINGS MANAGEMENT & FEATURE CONTROLS */}
      {activeTab === 'listings' && (
        <div
          className="rounded-2xl border shadow-2xs overflow-hidden"
          style={{
            backgroundColor: 'var(--app-card-bg)',
            borderColor: 'var(--app-card-border)',
          }}
        >
          {/* Table Controls */}
          <div
            className="p-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ borderColor: 'var(--app-card-border)' }}
          >
            <div className="flex items-center gap-2">
              <h3
                className="font-bold text-sm"
                style={{ color: 'var(--app-text-primary)' }}
              >
                Hardware Projects Directory ({filteredProjects.length})
              </h3>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 opacity-60 absolute left-2.5 top-2.5"
                  style={{ color: 'var(--app-text-muted)' }}
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by project ID, title, or seller..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border focus:outline-none focus:ring-1 focus:ring-amber-500 w-56 sm:w-64"
                  style={{
                    backgroundColor: 'var(--app-input-bg)',
                    borderColor: 'var(--app-input-border)',
                    color: 'var(--app-text-primary)',
                  }}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="text-xs px-2.5 py-1.5 rounded-lg border"
                style={{
                  backgroundColor: 'var(--app-input-bg)',
                  borderColor: 'var(--app-input-border)',
                  color: 'var(--app-text-primary)',
                }}
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="sold">Sold</option>
              </select>

              <select
                id="filter-admin-featured"
                value={featuredFilter}
                onChange={(e) => setFeaturedFilter(e.target.value as any)}
                className="text-xs px-2.5 py-1.5 rounded-lg border"
                style={{
                  backgroundColor: 'var(--app-input-bg)',
                  borderColor: 'var(--app-input-border)',
                  color: 'var(--app-text-primary)',
                }}
              >
                <option value="all">All Promotions</option>
                <option value="featured">Featured Only ({featuredProjectsCount})</option>
                <option value="standard">Standard Only</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead
                className="uppercase tracking-wider font-semibold border-b text-[11px]"
                style={{
                  backgroundColor: 'var(--app-chip-bg)',
                  borderColor: 'var(--app-card-border)',
                  color: 'var(--app-text-muted)',
                }}
              >
                <tr>
                  <th className="p-3">Project Title & Unique ID</th>
                  <th className="p-3">Price (PKR)</th>
                  <th className="p-3">Negotiable</th>
                  <th className="p-3">Publisher</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Featured Controls</th>
                  <th className="p-3 text-right">Moderation Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--app-card-border)' }}>
                {filteredProjects.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center" style={{ color: 'var(--app-text-muted)' }}>
                      No matching projects found.
                    </td>
                  </tr>
                ) : (
                  filteredProjects.map((project) => (
                    <tr
                      key={project.id}
                      className="admin-table-row transition-colors"
                      style={{ borderBottom: '1px solid var(--app-card-border)' }}
                    >
                      <td className="p-3">
                        <div className="flex items-start gap-3">
                          <img
                            src={
                              project.images?.[0] ||
                              project.imageURLs?.[0] ||
                              'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=150&q=80'
                            }
                            alt={project.title}
                            className="w-11 h-9 rounded object-cover border shrink-0 mt-0.5"
                            style={{ borderColor: 'var(--app-card-border)' }}
                          />
                          <div className="max-w-xs space-y-1">
                            <span
                              onClick={() => onSelectProject(project)}
                              className="font-bold cursor-pointer line-clamp-1 transition-colors hover:underline hover:opacity-85 block text-xs sm:text-sm"
                              style={{ color: 'var(--app-text-primary)' }}
                              title={project.title}
                            >
                              {project.title}
                            </span>

                            {/* Prominent Unique Project ID badge with 1-click copy */}
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold border select-all"
                                style={{
                                  backgroundColor: 'var(--app-chip-bg)',
                                  borderColor: 'var(--app-card-border)',
                                }}
                                title={`Unique Project ID: ${project.id}`}
                              >
                                <span className="text-[9px] uppercase tracking-wider font-bold text-amber-600 dark:text-amber-400">ID:</span>
                                <span className="font-mono font-semibold" style={{ color: 'var(--app-text-primary)' }}>{project.id}</span>
                              </span>

                              <button
                                type="button"
                                id={`btn-copy-id-${project.id}`}
                                onClick={(e) => handleCopyProjectId(project.id, e)}
                                title="Copy unique project ID"
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-500/20 text-slate-400 hover:text-slate-200 transition-colors text-[10px] cursor-pointer"
                              >
                                {copiedProjectId === project.id ? (
                                  <span className="inline-flex items-center gap-0.5 text-emerald-400 font-bold">
                                    <Check className="w-3 h-3 text-emerald-400" />
                                    Copied!
                                  </span>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span className="text-[10px] opacity-75">Copy</span>
                                  </>
                                )}
                              </button>
                            </div>

                            <span
                              className="text-[10px] font-mono line-clamp-1 opacity-70 block"
                              style={{ color: 'var(--app-text-muted)' }}
                            >
                              {project.components.slice(0, 3).join(', ')}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="p-3 font-bold text-sm text-blue-600 dark:text-blue-400">
                        Rs. {Number(project.price || 0).toLocaleString()}
                      </td>

                      <td className="p-3">
                        {project.isNegotiable ? (
                          <span className="inline-flex items-center text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/30">
                            ✓ Yes
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded border"
                            style={{
                              backgroundColor: 'var(--app-chip-bg)',
                              borderColor: 'var(--app-card-border)',
                              color: 'var(--app-text-secondary)',
                            }}
                          >
                            Fixed
                          </span>
                        )}
                      </td>

                      <td className="p-3">
                        <div className="font-semibold" style={{ color: 'var(--app-text-primary)' }}>
                          {project.sellerName}
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--app-text-muted)' }}>
                          {project.sellerContact}
                        </div>
                      </td>

                      <td className="p-3">
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                            project.status === 'sold'
                              ? 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          }`}
                        >
                          {project.status}
                        </span>
                      </td>

                      {/* Featured Controls Column */}
                      <td className="p-3">
                        {(() => {
                          const isFeatured = isProjectFeatured(project);
                          const remainingDays = getFeaturedRemainingDays(project);
                          const isBusy = processingFeatureId === project.id;

                          if (isFeatured) {
                            return (
                              <div className="space-y-1.5 min-w-[210px]">
                                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
                                  <Sparkles className="w-3 h-3 fill-amber-500 text-amber-500 shrink-0" />
                                  <span>Featured ({remainingDays}d left)</span>
                                </div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <button
                                    id={`btn-remove-feature-${project.id}`}
                                    onClick={() => handleRemoveFeature(project)}
                                    disabled={isBusy}
                                    title="Remove featured status immediately"
                                    className="px-2 py-1 bg-red-500/15 hover:bg-red-500/25 text-red-700 dark:text-red-400 border border-red-500/30 rounded text-[10px] font-semibold transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1"
                                  >
                                    <X className="w-3 h-3" />
                                    Remove Feature
                                  </button>
                                  <button
                                    id={`btn-extend-7d-${project.id}`}
                                    onClick={() => handleFeatureForDays(project, 7)}
                                    disabled={isBusy}
                                    title="Extend / reset for 7 Days"
                                    className="px-1.5 py-1 rounded text-[10px] font-semibold transition-colors disabled:opacity-50 cursor-pointer border"
                                    style={{
                                      backgroundColor: 'var(--app-chip-bg)',
                                      borderColor: 'var(--app-card-border)',
                                      color: 'var(--app-text-primary)',
                                    }}
                                  >
                                    +7d
                                  </button>
                                  <button
                                    id={`btn-extend-30d-${project.id}`}
                                    onClick={() => handleFeatureForDays(project, 30)}
                                    disabled={isBusy}
                                    title="Extend / reset for 1 Month"
                                    className="px-1.5 py-1 rounded text-[10px] font-semibold transition-colors disabled:opacity-50 cursor-pointer border"
                                    style={{
                                      backgroundColor: 'var(--app-chip-bg)',
                                      borderColor: 'var(--app-card-border)',
                                      color: 'var(--app-text-primary)',
                                    }}
                                  >
                                    +30d
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div className="flex items-center gap-1.5 min-w-[210px]">
                              <button
                                id={`btn-feature-7d-${project.id}`}
                                onClick={() => handleFeatureForDays(project, 7)}
                                disabled={isBusy}
                                title="Feature for 7 Days"
                                className="px-2.5 py-1 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-500/30 rounded text-[11px] font-semibold transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1 whitespace-nowrap"
                              >
                                <Sparkles className="w-3 h-3 text-amber-500" />
                                Feature for 7 Days
                              </button>
                              <button
                                id={`btn-feature-1m-${project.id}`}
                                onClick={() => handleFeatureForDays(project, 30)}
                                disabled={isBusy}
                                title="Feature for 1 Month"
                                className="px-2.5 py-1 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded text-[11px] font-semibold shadow-2xs transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1 whitespace-nowrap"
                              >
                                <Clock className="w-3 h-3" />
                                Feature for 1 Month
                              </button>
                            </div>
                          );
                        })()}
                      </td>

                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onSelectProject(project)}
                            title="View on marketplace"
                            className="p-1.5 rounded transition-colors opacity-80 hover:opacity-100 hover:bg-slate-500/15 cursor-pointer"
                            style={{ color: 'var(--app-text-primary)' }}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>

                          {onEditProject && (
                            <button
                              id={`btn-admin-edit-${project.id}`}
                              onClick={() => onEditProject(project)}
                              title="Edit listing details"
                              className="p-1.5 rounded transition-colors opacity-80 hover:opacity-100 hover:bg-slate-500/15 cursor-pointer"
                              style={{ color: 'var(--app-text-primary)' }}
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            onClick={() => onToggleStatus(project)}
                            title={project.status === 'sold' ? 'Reactivate' : 'Mark as Sold'}
                            className={`text-[11px] px-2.5 py-1 rounded font-semibold transition-colors cursor-pointer border ${
                              project.status === 'sold'
                                ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                : 'bg-slate-500/15 hover:bg-slate-500/25 text-slate-700 dark:text-slate-200 border-slate-500/30'
                            }`}
                          >
                            {project.status === 'sold' ? 'Activate' : 'Mark Sold'}
                          </button>

                          <button
                            onClick={() => setAdminProjectToDelete(project)}
                            title="Delete listing"
                            className="p-1.5 text-red-500 hover:text-red-400 hover:bg-red-500/15 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: HARDENED SECURITY & MASTER PASSWORD */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          {/* Security Status Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-md">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs mb-2">
                <Key className="w-4 h-4" />
                <span>ADMIN MASTER PASSWORD</span>
              </div>
              <div className="text-lg font-black text-emerald-300 mb-1">
                {securityStatus.isInitialized ? 'ACTIVE & EXCLUSIVE' : 'SETUP REQUIRED'}
              </div>
              <p className="text-xs text-slate-400 font-mono">
                {securityStatus.isInitialized ? '1 Master Password Configured' : 'No Password Set Yet'}
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="flex items-center gap-2 text-slate-500 font-semibold text-xs mb-2">
                <ShieldCheck className="w-4 h-4 text-purple-600" />
                <span>CRYPTOGRAPHIC STATUS</span>
              </div>
              <div className="text-lg font-black text-emerald-600 mb-1">
                SALTED SHA-256
              </div>
              <p className="text-xs text-slate-500">
                128-bit dynamic salt with signed HMAC tokens.
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="flex items-center gap-2 text-slate-500 font-semibold text-xs mb-2">
                <Clock className="w-4 h-4 text-blue-600" />
                <span>SESSION TIME-TO-LIVE</span>
              </div>
              <div className="text-lg font-bold text-slate-900 mb-1">
                {sessionRemainingMinutes}m Remaining
              </div>
              <p className="text-xs text-slate-500">
                Automatic expiration revokes admin tokens.
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="flex items-center gap-2 text-slate-500 font-semibold text-xs mb-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>BRUTE FORCE DEFENSE</span>
              </div>
              <div className="text-lg font-bold text-slate-900 mb-1">
                {securityStatus.failedAttempts} / 5 Attempts
              </div>
              <p className="text-xs text-slate-500">
                Automatic progressive delay & 5-minute freeze.
              </p>
            </div>
          </div>

          {/* Master Password Policy Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Single Master Password Enforcement
                  </h3>
                  <p className="text-xs text-slate-500">
                    Strict zero-fallback security: only the password created on first setup can access the administrative panel.
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold font-mono border bg-emerald-50 text-emerald-700 border-emerald-200 self-start sm:self-auto">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                Strict Mode Active
              </span>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-2">
              <h4 className="font-bold text-slate-800">Security Architecture Highlights</h4>
              <ul className="list-disc list-inside space-y-1 text-slate-600 leading-relaxed">
                <li><strong>No secondary or factory passwords:</strong> Default keys and backdoor passwords are strictly disabled.</li>
                <li><strong>Cryptographic Salting:</strong> Passwords are stored in Firestore with a cryptographically secure 128-bit random salt and SHA-256 digest.</li>
                <li><strong>Cross-Device Consistency:</strong> Security settings synchronize in real-time across devices via Firestore.</li>
                <li><strong>Brute-Force Rate Limiting:</strong> 5 failed attempts trigger an enforced 5-minute cooldown.</li>
              </ul>
            </div>
          </div>

          {/* Change Master Password Panel */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <Key className="w-4 h-4 text-purple-600" />
                  Update Administrative Master Password
                </h3>
                <p className="text-xs text-slate-500">
                  Update your active master password. Requires verifying your existing password.
                </p>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Enforced Protection</span>
              </div>
            </div>

            {passwordChangeSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{passwordChangeSuccess}</span>
              </div>
            )}

            {passwordChangeError && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-xs text-red-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{passwordChangeError}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Current Master Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current master password..."
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  New Master Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new master password (min 6 chars)..."
                    className="w-full pl-3 pr-10 py-2 text-xs font-mono rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Live Password Entropy Checklist */}
                {newPassword && (
                  <div className="mt-2.5 p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-[11px]">
                    <div className="font-semibold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Entropy Strength Meter:</span>
                      <span
                        className={`font-bold ${
                          newPassStrength.score >= 4
                            ? 'text-emerald-600'
                            : newPassStrength.score >= 2
                            ? 'text-amber-600'
                            : 'text-red-600'
                        }`}
                      >
                        {newPassStrength.score >= 4
                          ? 'STRONG'
                          : newPassStrength.score >= 2
                          ? 'MODERATE'
                          : 'WEAK'}
                      </span>
                    </div>

                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          newPassStrength.score >= 4
                            ? 'w-full bg-emerald-500'
                            : newPassStrength.score >= 2
                            ? 'w-1/2 bg-amber-500'
                            : 'w-1/4 bg-red-500'
                        }`}
                      ></div>
                    </div>

                    <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-600 pt-1">
                      <div className="flex items-center gap-1">
                        {newPassword.length >= 6 ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <X className="w-3 h-3 text-slate-400" />
                        )}
                        <span>Min 6 characters</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {/[A-Z]/.test(newPassword) ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <X className="w-3 h-3 text-slate-400" />
                        )}
                        <span>Uppercase letter (A-Z)</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {/[0-9]/.test(newPassword) ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <X className="w-3 h-3 text-slate-400" />
                        )}
                        <span>Number (0-9)</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(newPassword) ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <X className="w-3 h-3 text-slate-400" />
                        )}
                        <span>Special symbol (!@#$)</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirm New Master Password
                </label>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Repeat new master password..."
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                />
              </div>

              <button
                type="submit"
                disabled={!currentPassword || !newPassword || !confirmNewPassword || newPassword.length < 6}
                className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-lg transition-colors shadow-xs"
              >
                Save & Apply New Password
              </button>
            </form>
          </div>

          {/* Security Audit Log */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-slate-700" />
                <h3 className="font-bold text-slate-900 text-sm">
                  Security Event Audit Log ({auditLogs.length})
                </h3>
              </div>
              <button
                onClick={() => {
                  clearAdminAuditLog();
                  setAuditLogs([]);
                }}
                className="text-[11px] text-slate-400 hover:text-slate-600"
              >
                Clear Log History
              </button>
            </div>

            <div
              className="rounded-xl overflow-hidden max-h-64 overflow-y-auto border"
              style={{ borderColor: 'var(--app-card-border)' }}
            >
              <table className="w-full text-left text-xs">
                <thead
                  className="uppercase tracking-wider font-mono text-[10px] border-b"
                  style={{
                    backgroundColor: 'var(--app-chip-bg)',
                    borderColor: 'var(--app-card-border)',
                    color: 'var(--app-text-muted)',
                  }}
                >
                  <tr>
                    <th className="p-2.5">Time</th>
                    <th className="p-2.5">Event Type</th>
                    <th className="p-2.5">Action / Security Event</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-mono text-[11px]" style={{ borderColor: 'var(--app-card-border)' }}>
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-4 text-center" style={{ color: 'var(--app-text-muted)' }}>
                        No security events recorded yet.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr
                        key={log.id}
                        className="admin-table-row transition-colors"
                        style={{ borderBottom: '1px solid var(--app-card-border)' }}
                      >
                        <td className="p-2.5 whitespace-nowrap" style={{ color: 'var(--app-text-muted)' }}>
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="p-2.5">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                              log.type === 'success'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                                : log.type === 'failure'
                                ? 'bg-red-500/15 text-red-700 dark:text-red-400 border border-red-500/30'
                                : log.type === 'warning'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                                : 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border border-slate-500/30'
                            }`}
                          >
                            {log.type}
                          </span>
                        </td>
                        <td className="p-2.5 font-medium" style={{ color: 'var(--app-text-primary)' }}>
                          {log.action}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: IMGBB API CONFIGURATION */}
      {activeTab === 'imgbb' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4 max-w-2xl">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <Key className="w-4 h-4 text-blue-600" />
            <h3>ImgBB API Image Hosting Configuration</h3>
          </div>
          <p className="text-xs text-slate-500">
            Configure direct image uploads to the ImgBB API. Students can upload circuit photos that are automatically hosted on ImgBB.
          </p>

          <div className="space-y-3">
            <label className="block text-xs font-medium text-slate-700">
              ImgBB API Key (obtained from https://api.imgbb.com)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={imgbbKeyInput}
                onChange={(e) => setImgbbKeyInput(e.target.value)}
                placeholder="Enter 32-character ImgBB API Key"
                className="flex-1 px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={handleSaveImgbbKey}
                className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition-colors"
              >
                Save Key
              </button>
              <button
                type="button"
                onClick={handleTestImgbb}
                disabled={isTestingImgbb}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors flex items-center gap-1"
              >
                {isTestingImgbb ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Test API'}
              </button>
            </div>

            {keySavedMessage && (
              <p className="text-[11px] text-emerald-600 flex items-center gap-1 font-medium">
                <Check className="w-3.5 h-3.5" /> Key saved successfully to application!
              </p>
            )}

            {imgbbTestResult && (
              <div
                className={`p-3 rounded-lg text-xs font-mono break-all ${
                  imgbbTestResult.startsWith('Success')
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {imgbbTestResult}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: DATABASE & BACKUP */}
      {activeTab === 'database' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4 max-w-2xl">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <Database className="w-4 h-4 text-purple-600" />
            <h3>Database Seeding & Export Operations</h3>
          </div>
          <p className="text-xs text-slate-500">
            Populate sample DLD projects with PKR pricing, export backup JSON data, or maintain marketplace inventory records.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={handleSeed}
              disabled={isSeeding}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-semibold rounded-xl transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSeeding ? 'animate-spin' : ''}`} />
              <span>{isSeeding ? 'Loading Projects...' : 'Load Sample DLD Projects (PKR)'}</span>
            </button>

            <button
              onClick={handleExportJSON}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold rounded-xl transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Export Listings JSON Backup</span>
            </button>
          </div>

          <div className="text-xs text-slate-500 border-t border-slate-100 pt-3">
            Admin privilege allows updating project availability or removing outdated lab hardware across all students.
          </div>
        </div>
      )}

      {/* Admin Delete Confirmation Modal */}
      {adminProjectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="max-w-md w-full bg-white rounded-2xl p-6 shadow-2xl border border-slate-200 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Admin: Delete Project Listing?
                </h3>
                <p className="text-xs text-slate-500">
                  Permanent removal from marketplace
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Are you sure you want to delete <span className="font-semibold text-slate-900">"{adminProjectToDelete.title}"</span>? This will permanently remove the listing and its record.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAdminProjectToDelete(null)}
                className="px-4 py-2 text-sm font-semibold rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => {
                  onDeleteProject(adminProjectToDelete.id);
                  logAuditEntry(`Deleted project "${adminProjectToDelete.title}" (${adminProjectToDelete.id})`, 'warning');
                  setAdminProjectToDelete(null);
                }}
                className="px-4 py-2 text-sm font-semibold rounded-xl bg-red-600 hover:bg-red-700 text-white shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
              >
                Yes, Delete Listing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
