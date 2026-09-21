import React, { useState } from 'react';
import { ProjectItem, AppUser } from '../types';
import {
  X,
  Sparkles,
  Mail,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Clock,
  Flame,
} from 'lucide-react';

interface PromoteProjectModalProps {
  isOpen: boolean;
  project: ProjectItem | null;
  user: AppUser | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export const PromoteProjectModal: React.FC<PromoteProjectModalProps> = ({
  isOpen,
  project,
  onClose,
}) => {
  if (!isOpen || !project) return null;

  const [selectedDuration, setSelectedDuration] = useState<7 | 30>(7);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedTemplate, setCopiedTemplate] = useState(false);

  const durationText = selectedDuration === 7 ? '7 Days' : '1 Month';
  const pricePkr = selectedDuration === 7 ? 100 : 200;

  const adminEmail = 'hmagency@protonmail.com';
  const emailSubject = `Request to Feature Project - ${project.title}`;
  const emailBody = `Hello Admin, I would like to feature my project (ID: ${project.id}, Title: ${project.title}) for ${durationText}. Please share the payment details.`;

  const mailtoLink = `mailto:${adminEmail}?subject=${encodeURIComponent(
    emailSubject
  )}&body=${encodeURIComponent(emailBody)}`;

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(adminEmail);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleCopyTemplate = () => {
    navigator.clipboard.writeText(
      `To: ${adminEmail}\nSubject: ${emailSubject}\n\n${emailBody}`
    );
    setCopiedTemplate(true);
    setTimeout(() => setCopiedTemplate(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)' }}
    >
      <div
        id="promote-project-modal"
        className="w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 relative my-auto flex flex-col"
        style={{
          backgroundColor: 'var(--app-card-bg, #ffffff)',
          borderColor: 'var(--app-card-border, #e2e8f0)',
          color: 'var(--app-text-primary, #0f172a)',
        }}
      >
        {/* Modal Header */}
        <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: 'var(--app-card-border, #e2e8f0)' }}>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center border border-amber-500/20">
              <Sparkles className="w-5 h-5 fill-amber-500/20" />
            </div>
            <div>
              <h3 className="text-lg font-bold" style={{ color: 'var(--app-text-primary)' }}>
                Promote / Feature Listing
              </h3>
              <p className="text-xs" style={{ color: 'var(--app-text-muted)' }}>
                Get top placement & badges on the marketplace carousel
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg opacity-70 hover:opacity-100 hover:bg-slate-500/15 transition-all cursor-pointer"
            style={{ color: 'var(--app-text-primary)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto max-h-[75vh]">
          {/* Project Summary */}
          <div
            className="flex items-center gap-3 p-3 rounded-xl border"
            style={{
              backgroundColor: 'var(--app-chip-bg, #f8fafc)',
              borderColor: 'var(--app-card-border, #e2e8f0)',
            }}
          >
            <img
              src={
                project.images?.[0] ||
                project.imageURLs?.[0] ||
                'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=150&q=80'
              }
              alt={project.title}
              className="w-14 h-12 rounded-lg object-cover border shrink-0"
              style={{ borderColor: 'var(--app-card-border)' }}
            />
            <div className="min-w-0 flex-1">
              <h4 className="font-semibold text-sm truncate" style={{ color: 'var(--app-text-primary)' }}>
                {project.title}
              </h4>
              <div className="flex items-center gap-2 text-xs mt-0.5" style={{ color: 'var(--app-text-muted)' }}>
                <span className="font-semibold text-blue-600">
                  Rs. {Number(project.price || 0).toLocaleString()} PKR
                </span>
                <span>•</span>
                <span className="truncate">Publisher: {project.sellerName}</span>
              </div>
            </div>
          </div>

          {/* Feature Plans Selection */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-2.5" style={{ color: 'var(--app-text-secondary)' }}>
              Choose Feature Plan
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Option A: 7 Days Top Feature */}
              <div
                id="plan-option-7-days"
                onClick={() => setSelectedDuration(7)}
                className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  selectedDuration === 7
                    ? 'border-amber-500 bg-amber-500/5 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
                style={{
                  backgroundColor: selectedDuration === 7 ? 'rgba(245, 158, 11, 0.05)' : 'var(--app-card-bg)',
                  borderColor: selectedDuration === 7 ? '#f59e0b' : 'var(--app-card-border)',
                }}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-500" />
                    <span className="font-bold text-sm" style={{ color: 'var(--app-text-primary)' }}>
                      7 Days Top Feature
                    </span>
                  </div>
                  <input
                    type="radio"
                    name="featurePlan"
                    checked={selectedDuration === 7}
                    onChange={() => setSelectedDuration(7)}
                    className="mt-0.5 accent-amber-500"
                  />
                </div>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-2xl font-black text-amber-600">Rs. 100</span>
                  <span className="text-xs font-medium text-slate-500">PKR</span>
                </div>
                <ul className="mt-2.5 space-y-1 text-xs text-slate-600" style={{ color: 'var(--app-text-muted)' }}>
                  <li className="flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                    <span>Top carousel placement</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                    <span>Highlighted card border</span>
                  </li>
                </ul>
              </div>

              {/* Option B: 30 Days (1 Month) Top Feature */}
              <div
                id="plan-option-30-days"
                onClick={() => setSelectedDuration(30)}
                className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  selectedDuration === 30
                    ? 'border-amber-500 bg-amber-500/5 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
                style={{
                  backgroundColor: selectedDuration === 30 ? 'rgba(245, 158, 11, 0.05)' : 'var(--app-card-bg)',
                  borderColor: selectedDuration === 30 ? '#f59e0b' : 'var(--app-card-border)',
                }}
              >
                <div className="absolute -top-2.5 right-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                  <Flame className="w-3 h-3 fill-white" />
                  Best Value
                </div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-500" />
                    <span className="font-bold text-sm" style={{ color: 'var(--app-text-primary)' }}>
                      30 Days (1 Month)
                    </span>
                  </div>
                  <input
                    type="radio"
                    name="featurePlan"
                    checked={selectedDuration === 30}
                    onChange={() => setSelectedDuration(30)}
                    className="mt-0.5 accent-amber-500"
                  />
                </div>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-2xl font-black text-amber-600">Rs. 200</span>
                  <span className="text-xs font-medium text-slate-500">PKR</span>
                </div>
                <ul className="mt-2.5 space-y-1 text-xs text-slate-600" style={{ color: 'var(--app-text-muted)' }}>
                  <li className="flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                    <span>30 days maximum reach</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                    <span>Priority student views</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Email Request Preview / Instructions */}
          <div
            className="p-4 rounded-xl border space-y-2 text-xs"
            style={{
              backgroundColor: 'var(--app-chip-bg, #f8fafc)',
              borderColor: 'var(--app-card-border, #e2e8f0)',
            }}
          >
            <div className="flex items-center justify-between font-semibold" style={{ color: 'var(--app-text-secondary)' }}>
              <span className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-blue-600" />
                Direct Email Request to Admin
              </span>
              <span className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified Admin Email
              </span>
            </div>
            <p style={{ color: 'var(--app-text-muted)' }}>
              Clicking below will open your email client with your request pre-filled. Admin will reply directly with payment details (JazzCash, EasyPaisa, or Raast) and activate your featured status.
            </p>
            <div className="pt-2 border-t font-mono text-[11px] space-y-1 break-all select-all" style={{ borderColor: 'var(--app-card-border)', color: 'var(--app-text-primary)' }}>
              <div>
                <span className="text-slate-400">To: </span>
                <span className="font-semibold text-blue-600">{adminEmail}</span>
              </div>
              <div>
                <span className="text-slate-400">Subject: </span>
                <span>{emailSubject}</span>
              </div>
              <div className="pt-1 text-slate-600" style={{ color: 'var(--app-text-secondary)' }}>
                "{emailBody}"
              </div>
            </div>
          </div>

          {/* Primary Action Button */}
          <div className="space-y-2 pt-1">
            <a
              id="btn-send-email-feature"
              href={mailtoLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-sm rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer no-underline text-center"
            >
              <Mail className="w-4 h-4" />
              <span>Send Email to Feature Project (Rs. {pricePkr} PKR)</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </a>

            {/* Quick Copy Helpers */}
            <div className="flex items-center justify-between gap-2.5 pt-1">
              <button
                type="button"
                id="btn-copy-admin-email"
                onClick={handleCopyEmail}
                className="copy-helper-btn flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer select-none"
              >
                {copiedEmail ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="text-emerald-500 font-bold">Email Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 opacity-75 shrink-0" />
                    <span>Copy Admin Email</span>
                  </>
                )}
              </button>

              <button
                type="button"
                id="btn-copy-message-template"
                onClick={handleCopyTemplate}
                className="copy-helper-btn flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer select-none"
              >
                {copiedTemplate ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="text-emerald-500 font-bold">Template Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 opacity-75 shrink-0" />
                    <span>Copy Message</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div
          className="p-4 border-t flex items-center justify-end"
          style={{ borderColor: 'var(--app-card-border, #e2e8f0)', backgroundColor: 'var(--app-chip-bg, #f8fafc)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="copy-helper-btn px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
