import React, { useState, useRef } from 'react';
import { ProjectItem, AppUser, PaymentMethod } from '../types';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { processAndUploadImage } from '../utils/imageUpload';
import {
  X,
  Sparkles,
  CheckCircle2,
  Copy,
  Check,
  Upload,
  CreditCard,
  Calendar,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Smartphone,
  Building2,
} from 'lucide-react';

interface PromoteProjectModalProps {
  isOpen: boolean;
  project: ProjectItem | null;
  user: AppUser | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const PromoteProjectModal: React.FC<PromoteProjectModalProps> = ({
  isOpen,
  project,
  user,
  onClose,
  onSuccess,
}) => {
  if (!isOpen || !project) return null;

  const [durationDays, setDurationDays] = useState<7 | 30>(7);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('JazzCash');
  const [trxId, setTrxId] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedSuccessfully, setSubmittedSuccessfully] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const pricePkr = durationDays === 7 ? 150 : 300;

  const paymentAccounts = {
    JazzCash: {
      title: 'Muhammad Moiz Khan (LogicTrade)',
      number: '0300-1234567',
      copyValue: '03001234567',
      instruction: 'Send via JazzCash mobile app or retail shop',
      badge: 'Instant Transfer',
    },
    EasyPaisa: {
      title: 'Muhammad Moiz Khan (LogicTrade)',
      number: '0312-7654321',
      copyValue: '03127654321',
      instruction: 'Send via EasyPaisa app to mobile account',
      badge: 'Instant Transfer',
    },
    'Bank Transfer': {
      title: 'LogicTrade Campus Network',
      bank: 'Meezan Bank Limited',
      number: '0101-0105432198',
      iban: 'PK00MEZN0001010105432198',
      copyValue: 'PK00MEZN0001010105432198',
      instruction: 'Interbank Raast / IBFT bank transfer',
      badge: '0% Raast Fee',
    },
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please select a valid image file (JPEG, PNG, WEBP).');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setErrorMessage('Receipt image must be smaller than 15MB.');
      return;
    }

    setReceiptFile(file);
    setErrorMessage(null);

    const reader = new FileReader();
    reader.onload = () => {
      setReceiptPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMessage('Please sign in to submit a promotion request.');
      return;
    }

    if (!trxId.trim()) {
      setErrorMessage('Please enter the Transaction / TRX ID from your payment receipt.');
      return;
    }

    if (!receiptFile && !receiptPreview) {
      setErrorMessage('Please upload a screenshot or photo of your payment receipt.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      let receiptUrl = receiptPreview || '';
      if (receiptFile) {
        setUploadProgress('Uploading receipt proof via ImgBB...');
        receiptUrl = await processAndUploadImage(
          receiptFile,
          user.uid,
          (status) => setUploadProgress(status)
        );
      }

      setUploadProgress('Saving promotion request to Firestore...');
      await addDoc(collection(db, 'featuredRequests'), {
        projectId: project.id,
        projectTitle: project.title,
        sellerId: user.uid,
        sellerName: user.name || 'Seller',
        sellerEmail: user.email || '',
        sellerContact: project.whatsappNumber || project.sellerContact || '',
        durationDays,
        amountPkr: pricePkr,
        paymentMethod,
        receiptUrl,
        trxId: trxId.trim(),
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      setSubmittedSuccessfully(true);
      onSuccess();
    } catch (err: any) {
      console.error('Error submitting promotion request:', err);
      setErrorMessage(
        err.message || 'Failed to submit promotion request. Please check your connection and retry.'
      );
    } finally {
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div
        className="rounded-2xl max-w-xl w-full max-h-[92vh] flex flex-col shadow-2xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--app-card-bg)',
          borderColor: 'var(--app-card-border)',
          color: 'var(--app-text-primary)',
        }}
      >
        {/* Header */}
        <div
          className="px-6 py-4 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--app-card-border)' }}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center border border-amber-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold" style={{ color: 'var(--app-text-primary)' }}>
                Feature / Promote Listing
              </h2>
              <p className="text-xs truncate max-w-[260px] sm:max-w-md" style={{ color: 'var(--app-text-muted)' }}>
                {project.title}
              </p>
            </div>
          </div>
          <button
            id="btn-close-promote-modal"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-500/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {submittedSuccessfully ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto border border-emerald-500/30 shadow-inner">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-bold" style={{ color: 'var(--app-text-primary)' }}>
                  Proof Submitted for Review!
                </h3>
                <p className="text-sm max-w-md mx-auto leading-relaxed" style={{ color: 'var(--app-text-muted)' }}>
                  Your manual payment receipt for <span className="font-semibold text-amber-500">{durationDays} Days Featured Badge</span> has been submitted to the admin team.
                </p>
              </div>

              <div
                className="p-4 rounded-xl border text-left text-xs space-y-2 max-w-md mx-auto"
                style={{
                  backgroundColor: 'var(--app-chip-bg)',
                  borderColor: 'var(--app-card-border)',
                }}
              >
                <div className="flex justify-between">
                  <span style={{ color: 'var(--app-text-muted)' }}>Listing:</span>
                  <span className="font-medium truncate max-w-[220px]" style={{ color: 'var(--app-text-primary)' }}>{project.title}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--app-text-muted)' }}>Amount Paid:</span>
                  <span className="font-bold text-emerald-600">Rs. {pricePkr} PKR</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--app-text-muted)' }}>TRX ID:</span>
                  <span className="font-mono font-medium" style={{ color: 'var(--app-text-primary)' }}>{trxId}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--app-text-muted)' }}>Status:</span>
                  <span className="bg-amber-500/10 text-amber-600 px-2 py-0.5 rounded font-semibold">Under Review</span>
                </div>
              </div>

              <p className="text-xs" style={{ color: 'var(--app-text-muted)' }}>
                Upon manual verification of your transaction, your listing will be moved to the top of the Explore grid with the glowing ⭐ FEATURED badge activated automatically!
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  id="btn-done-promote"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl font-semibold text-sm bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Highlight Perks Banner */}
              <div
                className="p-3.5 rounded-xl border flex items-start gap-3"
                style={{
                  backgroundColor: 'rgba(245, 158, 11, 0.08)',
                  borderColor: 'rgba(245, 158, 11, 0.25)',
                }}
              >
                <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <span className="font-bold text-amber-600 dark:text-amber-400 block mb-0.5">
                    Why Top Feature Your Project?
                  </span>
                  <span style={{ color: 'var(--app-text-secondary)' }}>
                    Top featured listings are pinned to the very top positions of the main Explore feed grid, highlighted with a glowing ⭐ FEATURED badge and amber border, and receive maximum buyer WhatsApp inquiries.
                  </span>
                </div>
              </div>

              {/* 1. Duration Choice */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--app-text-muted)' }}>
                  1. Select Promotion Duration
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Option A: 7 Days */}
                  <div
                    onClick={() => setDurationDays(7)}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                      durationDays === 7
                        ? 'border-amber-500 ring-2 ring-amber-500/20 shadow-md'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 opacity-90'
                    }`}
                    style={{ backgroundColor: 'var(--app-card-bg)' }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-amber-500" />
                        <span className="font-bold text-sm" style={{ color: 'var(--app-text-primary)' }}>
                          7 Days Top Feature
                        </span>
                      </div>
                      {durationDays === 7 && (
                        <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs">
                          ✓
                        </span>
                      )}
                    </div>
                    <div className="mt-2">
                      <div className="text-xl font-extrabold text-amber-600 dark:text-amber-400">
                        Rs. 150 <span className="text-xs font-normal" style={{ color: 'var(--app-text-muted)' }}>PKR</span>
                      </div>
                      <p className="text-[11px] mt-1" style={{ color: 'var(--app-text-muted)' }}>
                        Top-priority placement for mid-terms or exam weeks
                      </p>
                    </div>
                  </div>

                  {/* Option B: 30 Days */}
                  <div
                    onClick={() => setDurationDays(30)}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between relative overflow-hidden ${
                      durationDays === 30
                        ? 'border-amber-500 ring-2 ring-amber-500/20 shadow-md'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 opacity-90'
                    }`}
                    style={{ backgroundColor: 'var(--app-card-bg)' }}
                  >
                    <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-yellow-500 text-slate-950 font-bold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-bl-lg">
                      Popular Value
                    </div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-amber-500" />
                        <span className="font-bold text-sm" style={{ color: 'var(--app-text-primary)' }}>
                          30 Days (1 Month) Top Feature
                        </span>
                      </div>
                      {durationDays === 30 && (
                        <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs">
                          ✓
                        </span>
                      )}
                    </div>
                    <div className="mt-2">
                      <div className="text-xl font-extrabold text-amber-600 dark:text-amber-400">
                        Rs. 300 <span className="text-xs font-normal" style={{ color: 'var(--app-text-muted)' }}>PKR</span>
                      </div>
                      <p className="text-[11px] mt-1" style={{ color: 'var(--app-text-muted)' }}>
                        Continuous top-priority placement for full semester
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Payment Method & Account Details */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--app-text-muted)' }}>
                  2. Transfer To Admin Account (Manual Verification)
                </label>
                
                {/* Method selector tabs */}
                <div className="flex gap-2 mb-3">
                  {(['JazzCash', 'EasyPaisa', 'Bank Transfer'] as PaymentMethod[]).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        paymentMethod === method
                          ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-500'
                          : 'border-slate-200 dark:border-slate-700 opacity-80 hover:opacity-100'
                      }`}
                      style={
                        paymentMethod !== method
                          ? { backgroundColor: 'var(--app-chip-bg)', color: 'var(--app-text-primary)' }
                          : undefined
                      }
                    >
                      {method === 'JazzCash' || method === 'EasyPaisa' ? (
                        <Smartphone className="w-3.5 h-3.5" />
                      ) : (
                        <Building2 className="w-3.5 h-3.5" />
                      )}
                      <span>{method}</span>
                    </button>
                  ))}
                </div>

                {/* Account Details Box */}
                <div
                  className="p-4 rounded-xl border space-y-2.5"
                  style={{
                    backgroundColor: 'var(--app-chip-bg)',
                    borderColor: 'var(--app-card-border)',
                  }}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span style={{ color: 'var(--app-text-muted)' }}>Account Title:</span>
                    <span className="font-bold" style={{ color: 'var(--app-text-primary)' }}>
                      {paymentAccounts[paymentMethod].title}
                    </span>
                  </div>

                  {'bank' in paymentAccounts[paymentMethod] && (
                    <div className="flex items-center justify-between text-xs">
                      <span style={{ color: 'var(--app-text-muted)' }}>Bank Name:</span>
                      <span className="font-semibold" style={{ color: 'var(--app-text-primary)' }}>
                        {(paymentAccounts[paymentMethod] as any).bank}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1 border-t" style={{ borderColor: 'var(--app-card-border)' }}>
                    <div>
                      <span className="text-[11px] block" style={{ color: 'var(--app-text-muted)' }}>
                        {paymentMethod === 'Bank Transfer' ? 'IBAN / Raast' : `${paymentMethod} Mobile Number`}:
                      </span>
                      <span className="font-mono text-sm sm:text-base font-bold text-blue-600 dark:text-blue-400">
                        {paymentAccounts[paymentMethod].number}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          paymentAccounts[paymentMethod].copyValue,
                          paymentMethod
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all cursor-pointer shadow-2xs shrink-0"
                      style={{
                        borderColor: 'var(--app-card-border)',
                        color: 'var(--app-text-primary)',
                      }}
                    >
                      {copiedKey === paymentMethod ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-600">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-500" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-1 text-slate-500 dark:text-slate-400">
                    <span>{paymentAccounts[paymentMethod].instruction}</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      Exact Amount: Rs. {pricePkr} PKR
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Proof Submission: TRX ID & Receipt Photo */}
              <div className="space-y-4">
                <label className="block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--app-text-muted)' }}>
                  3. Enter Proof of Payment
                </label>

                {/* Transaction ID */}
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--app-text-secondary)' }}>
                    Transaction ID / TRX ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="input-trx-id"
                    type="text"
                    required
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder="e.g. 09384721983 or TID-492193"
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-colors font-mono"
                    style={{
                      backgroundColor: 'var(--app-input-bg)',
                      borderColor: 'var(--app-input-border)',
                      color: 'var(--app-text-primary)',
                    }}
                  />
                  <p className="text-[11px] mt-1" style={{ color: 'var(--app-text-muted)' }}>
                    Found in your SMS receipt or mobile app confirmation screen
                  </p>
                </div>

                {/* Receipt Screenshot Upload */}
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--app-text-secondary)' }}>
                    Upload Payment Screenshot / Receipt <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {receiptPreview ? (
                    <div
                      className="relative rounded-xl border p-2 flex items-center gap-3"
                      style={{
                        backgroundColor: 'var(--app-chip-bg)',
                        borderColor: 'var(--app-card-border)',
                      }}
                    >
                      <img
                        src={receiptPreview}
                        alt="Payment Receipt Preview"
                        className="w-16 h-16 rounded-lg object-cover border"
                        style={{ borderColor: 'var(--app-card-border)' }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Receipt Selected</span>
                        </div>
                        <p className="text-xs truncate" style={{ color: 'var(--app-text-muted)' }}>
                          {receiptFile ? receiptFile.name : 'Screenshot ready'}
                        </p>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-xs text-blue-600 hover:underline mt-0.5"
                        >
                          Change Screenshot
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setReceiptFile(null);
                          setReceiptPreview(null);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-200/50 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed rounded-xl p-5 text-center cursor-pointer hover:border-amber-500/60 hover:bg-amber-500/5 transition-all"
                      style={{ borderColor: 'var(--app-card-border)' }}
                    >
                      <Upload className="w-7 h-7 text-amber-500 mx-auto mb-2" />
                      <p className="text-xs font-semibold" style={{ color: 'var(--app-text-primary)' }}>
                        Click to browse or drop payment screenshot
                      </p>
                      <p className="text-[11px] mt-0.5" style={{ color: 'var(--app-text-muted)' }}>
                        PNG, JPG, or WEBP up to 15MB
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Error Display */}
              {errorMessage && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-start gap-2 text-xs text-red-600 dark:text-red-400">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{errorMessage}</span>
                </div>
              )}

              {/* Modal Actions */}
              <div
                className="pt-4 border-t flex items-center justify-end gap-3"
                style={{ borderColor: 'var(--app-card-border)' }}
              >
                <button
                  type="button"
                  id="btn-cancel-promote"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-2xs hover:shadow-xs"
                  style={{
                    backgroundColor: 'var(--app-bg)',
                    borderColor: 'var(--app-card-border)',
                    color: 'var(--app-text-primary)',
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  id="btn-submit-promote"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                      <span>{uploadProgress || 'Submitting...'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-slate-950" />
                      <span>Submit Payment Proof (Rs. {pricePkr})</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
