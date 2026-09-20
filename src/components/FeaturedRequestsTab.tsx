import React, { useState, useEffect } from 'react';
import { ProjectItem, AppUser, FeaturedRequest, isProjectFeatured, getFeaturedRemainingDays } from '../types';
import { db } from '../firebase';
import { collection, query, onSnapshot, doc, updateDoc, Timestamp, orderBy } from 'firebase/firestore';
import { logAuditEntry } from '../utils/adminAuth';
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  Copy,
  Check,
  AlertCircle,
  Eye,
  X,
  ShieldCheck,
  Calendar,
  Layers,
  ArrowUpRight,
  Receipt,
  User,
  AlertTriangle,
} from 'lucide-react';

interface FeaturedRequestsTabProps {
  projects: ProjectItem[];
  currentUser: AppUser | null;
  onSelectProject: (project: ProjectItem) => void;
}

export const FeaturedRequestsTab: React.FC<FeaturedRequestsTabProps> = ({
  projects,
  currentUser,
  onSelectProject,
}) => {
  const [requests, setRequests] = useState<FeaturedRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [selectedReceiptUrl, setSelectedReceiptUrl] = useState<string | null>(null);
  const [copiedTrxId, setCopiedTrxId] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectionModalRequest, setRejectionModalRequest] = useState<FeaturedRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState('Payment receipt could not be verified or TRX ID not matched.');
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(null);

  // Realtime subscription to featuredRequests
  useEffect(() => {
    let unsubscribe: () => void;
    try {
      const q = query(collection(db, 'featuredRequests'), orderBy('createdAt', 'desc'));
      unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const reqs: FeaturedRequest[] = [];
          snapshot.forEach((d) => {
            reqs.push({ id: d.id, ...d.data() } as FeaturedRequest);
          });
          setRequests(reqs);
          setLoading(false);
        },
        (error) => {
          console.warn('Falling back to unordered query for featuredRequests:', error);
          // Fallback if index not yet initialized
          const fallbackQ = query(collection(db, 'featuredRequests'));
          unsubscribe = onSnapshot(fallbackQ, (fallbackSnapshot) => {
            const reqs: FeaturedRequest[] = [];
            fallbackSnapshot.forEach((d) => {
              reqs.push({ id: d.id, ...d.data() } as FeaturedRequest);
            });
            // Sort locally in memory
            reqs.sort((a, b) => {
              const timeA = (a.createdAt as any)?.toMillis?.() || (a.createdAt as any)?.seconds * 1000 || 0;
              const timeB = (b.createdAt as any)?.toMillis?.() || (b.createdAt as any)?.seconds * 1000 || 0;
              return timeB - timeA;
            });
            setRequests(reqs);
            setLoading(false);
          });
        }
      );
    } catch (err) {
      console.error('Error fetching featuredRequests:', err);
      setLoading(false);
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const handleCopyTrx = (trxId: string) => {
    navigator.clipboard.writeText(trxId);
    setCopiedTrxId(trxId);
    setTimeout(() => setCopiedTrxId(null), 2500);
  };

  // 1. Approve & Activate Featured Promotion
  const handleApprove = async (req: FeaturedRequest) => {
    setProcessingId(req.id);
    setActionErrorMessage(null);
    setActionSuccessMessage(null);

    try {
      const durationDays = req.durationDays || 7;
      const durationMs = durationDays * 24 * 60 * 60 * 1000;
      const expirationDate = new Date(Date.now() + durationMs);
      const featuredUntilTimestamp = Timestamp.fromDate(expirationDate);

      // Update the Project doc
      const projectRef = doc(db, 'projects', req.projectId);
      await updateDoc(projectRef, {
        isFeatured: true,
        featuredUntil: featuredUntilTimestamp,
      });

      // Update the FeaturedRequest doc
      const reqRef = doc(db, 'featuredRequests', req.id);
      await updateDoc(reqRef, {
        status: 'approved',
        reviewedAt: Timestamp.now(),
        reviewedBy: currentUser?.email || 'admin',
      });

      // Log in Admin Audit Log
      logAuditEntry(
        `Approved featured listing (${durationDays}d)`,
        'success',
        `Project: "${req.projectTitle || req.projectId}". TRX: ${req.trxId}. Approved by: ${currentUser?.email || 'admin'}`
      );

      setActionSuccessMessage(
        `Successfully activated ${durationDays}-day Featured badge for "${req.projectTitle || 'Project'}"!`
      );
      setTimeout(() => setActionSuccessMessage(null), 6000);
    } catch (err: any) {
      console.error('Failed to approve featured request:', err);
      setActionErrorMessage(err.message || 'Failed to approve request.');
    } finally {
      setProcessingId(null);
    }
  };

  // 2. Reject Featured Request
  const handleRejectConfirm = async () => {
    if (!rejectionModalRequest) return;
    setProcessingId(rejectionModalRequest.id);
    setActionErrorMessage(null);

    try {
      const reqRef = doc(db, 'featuredRequests', rejectionModalRequest.id);
      await updateDoc(reqRef, {
        status: 'rejected',
        rejectionReason: rejectionReason.trim(),
        reviewedAt: Timestamp.now(),
        reviewedBy: currentUser?.email || 'admin',
      });

      logAuditEntry(
        'Rejected featured request',
        'warning',
        `Project: "${rejectionModalRequest.projectTitle}". Reason: ${rejectionReason}`
      );

      setActionSuccessMessage(
        `Featured request for "${rejectionModalRequest.projectTitle}" marked as rejected.`
      );
      setTimeout(() => setActionSuccessMessage(null), 5000);
      setRejectionModalRequest(null);
    } catch (err: any) {
      console.error('Failed to reject featured request:', err);
      setActionErrorMessage(err.message || 'Failed to reject request.');
    } finally {
      setProcessingId(null);
    }
  };

  // 3. Manually Revoke/Unfeature a live project
  const handleRevokeFeatured = async (project: ProjectItem) => {
    setProcessingId(project.id);
    setActionErrorMessage(null);

    try {
      const projectRef = doc(db, 'projects', project.id);
      await updateDoc(projectRef, {
        isFeatured: false,
      });

      logAuditEntry(
        'Revoked featured badge',
        'warning',
        `Manually revoked for project: "${project.title}" by ${currentUser?.email || 'admin'}`
      );

      setActionSuccessMessage(`Revoked featured status for "${project.title}".`);
      setTimeout(() => setActionSuccessMessage(null), 5000);
    } catch (err: any) {
      console.error('Failed to revoke featured status:', err);
      setActionErrorMessage(err.message || 'Failed to revoke featured status.');
    } finally {
      setProcessingId(null);
    }
  };

  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const activeFeaturedProjects = projects.filter((p) => isProjectFeatured(p));

  const filteredRequests = requests.filter((r) => {
    if (filter === 'all') return true;
    return r.status === filter;
  });

  return (
    <div className="space-y-6">
      {/* Action Messages */}
      {actionSuccessMessage && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 p-4 rounded-xl flex items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{actionSuccessMessage}</span>
          </div>
          <button
            onClick={() => setActionSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-950 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {actionErrorMessage && (
        <div className="bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-800 dark:text-red-300 p-4 rounded-xl flex items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{actionErrorMessage}</span>
          </div>
          <button
            onClick={() => setActionErrorMessage(null)}
            className="text-red-700 hover:text-red-950 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          className="p-4 rounded-xl border flex items-center justify-between"
          style={{
            backgroundColor: 'var(--app-card-bg)',
            borderColor: 'var(--app-card-border)',
          }}
        >
          <div>
            <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Pending Verification
            </div>
            <div className="text-2xl font-black mt-1" style={{ color: 'var(--app-text-primary)' }}>
              {pendingRequests.length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div
          className="p-4 rounded-xl border flex items-center justify-between"
          style={{
            backgroundColor: 'var(--app-card-bg)',
            borderColor: 'var(--app-card-border)',
          }}
        >
          <div>
            <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Currently Featured Live
            </div>
            <div className="text-2xl font-black mt-1" style={{ color: 'var(--app-text-primary)' }}>
              {activeFeaturedProjects.length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        <div
          className="p-4 rounded-xl border flex items-center justify-between"
          style={{
            backgroundColor: 'var(--app-card-bg)',
            borderColor: 'var(--app-card-border)',
          }}
        >
          <div>
            <div className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              Total Processed
            </div>
            <div className="text-2xl font-black mt-1" style={{ color: 'var(--app-text-primary)' }}>
              {requests.length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* SECTION 1: Active Live Featured Projects (Quick Revoke Control) */}
      {activeFeaturedProjects.length > 0 && (
        <div
          className="rounded-2xl border p-5 transition-colors"
          style={{
            backgroundColor: 'var(--app-card-bg)',
            borderColor: 'rgba(245, 158, 11, 0.4)',
          }}
        >
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <h3 className="font-bold text-base" style={{ color: 'var(--app-text-primary)' }}>
                Live Featured Projects on Homepage ({activeFeaturedProjects.length})
              </h3>
            </div>
            <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
              Actively promoted on top carousel
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeFeaturedProjects.map((project) => {
              const remainingDays = getFeaturedRemainingDays(project);
              return (
                <div
                  key={project.id}
                  className="p-3 rounded-xl border flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: 'var(--app-bg)',
                    borderColor: 'var(--app-card-border)',
                  }}
                >
                  <div className="min-w-0">
                    <h4
                      onClick={() => onSelectProject(project)}
                      className="font-bold text-xs truncate hover:text-amber-500 cursor-pointer"
                      style={{ color: 'var(--app-text-primary)' }}
                    >
                      {project.title}
                    </h4>
                    <div className="flex items-center gap-2 text-[11px] mt-0.5" style={{ color: 'var(--app-text-muted)' }}>
                      <span>Rs. {Number(project.price || 0).toLocaleString()} PKR</span>
                      <span>•</span>
                      <span className="text-amber-600 font-bold">{remainingDays}d remaining</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleRevokeFeatured(project)}
                    disabled={processingId === project.id}
                    className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                    title="Immediately remove from Featured carousel"
                  >
                    {processingId === project.id ? 'Revoking...' : 'Revoke'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2: Payment Verification Requests */}
      <div
        className="rounded-2xl border overflow-hidden shadow-2xs"
        style={{
          backgroundColor: 'var(--app-card-bg)',
          borderColor: 'var(--app-card-border)',
        }}
      >
        {/* Table Filter Tabs */}
        <div
          className="p-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ borderColor: 'var(--app-card-border)' }}
        >
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-purple-600" />
            <h3 className="font-bold text-sm" style={{ color: 'var(--app-text-primary)' }}>
              Promotion Payment Verifications ({requests.length})
            </h3>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer uppercase tracking-wider ${
                  filter === tab
                    ? 'bg-purple-600 text-white shadow-2xs font-bold'
                    : 'hover:bg-slate-500/10'
                }`}
                style={filter !== tab ? { color: 'var(--app-text-secondary)' } : undefined}
              >
                {tab} {tab === 'pending' && pendingRequests.length > 0 && `(${pendingRequests.length})`}
              </button>
            ))}
          </div>
        </div>

        {/* Requests Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-sm" style={{ color: 'var(--app-text-muted)' }}>
              <div className="w-8 h-8 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <span>Loading payment verification requests...</span>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="p-12 text-center text-sm" style={{ color: 'var(--app-text-muted)' }}>
              <Receipt className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <span>No {filter !== 'all' ? filter : ''} featured listing requests found.</span>
            </div>
          ) : (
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
                  <th className="p-3.5">Project Title</th>
                  <th className="p-3.5">Seller Info</th>
                  <th className="p-3.5">Duration & Amount</th>
                  <th className="p-3.5">Transaction ID</th>
                  <th className="p-3.5">Proof Receipt</th>
                  <th className="p-3.5">Submitted</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--app-card-border)' }}>
                {filteredRequests.map((req) => {
                  const correspondingProject = projects.find((p) => p.id === req.projectId);
                  const isPending = req.status === 'pending';
                  const isApproved = req.status === 'approved';
                  const isRejected = req.status === 'rejected';

                  // Format submission date
                  let submittedDate = 'Recently';
                  if (req.createdAt) {
                    try {
                      const dateObj = (req.createdAt as any)?.toDate?.() || new Date(req.createdAt as any);
                      submittedDate = dateObj.toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                    } catch (e) {
                      submittedDate = 'Recently';
                    }
                  }

                  return (
                    <tr
                      key={req.id}
                      className="hover:bg-slate-500/5 transition-colors"
                      style={{ color: 'var(--app-text-primary)' }}
                    >
                      {/* Project Title */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-2 max-w-[220px]">
                          <span className="font-bold truncate" title={req.projectTitle}>
                            {req.projectTitle}
                          </span>
                          {correspondingProject && (
                            <button
                              onClick={() => onSelectProject(correspondingProject)}
                              title="Inspect Project"
                              className="text-purple-600 hover:text-purple-700 cursor-pointer shrink-0"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                          ID: {req.projectId.slice(0, 8)}...
                        </div>
                      </td>

                      {/* Seller Info */}
                      <td className="p-3.5">
                        <div className="font-medium">{req.sellerName || 'Campus Maker'}</div>
                        <div className="text-[11px]" style={{ color: 'var(--app-text-muted)' }}>
                          {req.sellerEmail || 'No email provided'}
                        </div>
                      </td>

                      {/* Duration & Amount */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5 font-bold">
                          <span className="text-amber-600 dark:text-amber-400">
                            {req.durationDays} Days
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          Rs. {req.amountPkr || (req.durationDays === 30 ? 300 : 150)} PKR
                        </div>
                      </td>

                      {/* Transaction ID */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono bg-slate-500/10 px-2 py-0.5 rounded text-[11px] font-bold">
                            {req.trxId}
                          </span>
                          <button
                            onClick={() => handleCopyTrx(req.trxId)}
                            title="Copy TRX ID"
                            className="p-1 rounded hover:bg-slate-500/15 transition-colors cursor-pointer text-slate-400 hover:text-slate-600"
                          >
                            {copiedTrxId === req.trxId ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Receipt Screenshot */}
                      <td className="p-3.5">
                        {req.receiptUrl ? (
                          <div
                            onClick={() => setSelectedReceiptUrl(req.receiptUrl)}
                            className="group relative w-12 h-12 rounded-lg border overflow-hidden cursor-pointer hover:ring-2 hover:ring-purple-500 transition-all shrink-0"
                            style={{ borderColor: 'var(--app-card-border)' }}
                            title="Click to view full receipt"
                          >
                            <img
                              src={req.receiptUrl}
                              alt="Payment Proof"
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                              <Eye className="w-3.5 h-3.5" />
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">No receipt</span>
                        )}
                      </td>

                      {/* Submitted Time */}
                      <td className="p-3.5 text-[11px]" style={{ color: 'var(--app-text-muted)' }}>
                        {submittedDate}
                      </td>

                      {/* Status */}
                      <td className="p-3.5">
                        {isPending && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                            <Clock className="w-3 h-3" />
                            <span>Pending</span>
                          </span>
                        )}
                        {isApproved && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Approved</span>
                          </span>
                        )}
                        {isRejected && (
                          <div>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950/50 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800">
                              <XCircle className="w-3 h-3" />
                              <span>Rejected</span>
                            </span>
                            {req.rejectionReason && (
                              <p className="text-[10px] text-red-500 mt-1 max-w-[150px] truncate" title={req.rejectionReason}>
                                {req.rejectionReason}
                              </p>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isPending ? (
                            <>
                              <button
                                onClick={() => handleApprove(req)}
                                disabled={processingId === req.id}
                                className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{processingId === req.id ? 'Approving...' : 'Approve & Activate'}</span>
                              </button>
                              <button
                                onClick={() => {
                                  setRejectionModalRequest(req);
                                  setRejectionReason('Payment receipt could not be verified or TRX ID not matched.');
                                }}
                                disabled={processingId === req.id}
                                className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">
                              Processed
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* FULL RECEIPT LIGHTBOX MODAL */}
      {selectedReceiptUrl && (
        <div
          onClick={() => setSelectedReceiptUrl(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full rounded-2xl overflow-hidden border shadow-2xl p-4"
            style={{
              backgroundColor: 'var(--app-card-bg)',
              borderColor: 'var(--app-card-border)',
            }}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b" style={{ borderColor: 'var(--app-card-border)' }}>
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-sm" style={{ color: 'var(--app-text-primary)' }}>
                  Manual Payment Proof Receipt
                </h3>
              </div>
              <button
                onClick={() => setSelectedReceiptUrl(null)}
                className="p-1 rounded-lg hover:bg-slate-500/15 cursor-pointer text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[75vh] overflow-auto flex items-center justify-center bg-slate-950 rounded-xl p-2">
              <img
                src={selectedReceiptUrl}
                alt="Full Payment Proof"
                className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-lg"
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-xs" style={{ color: 'var(--app-text-muted)' }}>
              <span>Verify that amount matches JazzCash / EasyPaisa / Bank statement.</span>
              <a
                href={selectedReceiptUrl}
                target="_blank"
                rel="noreferrer"
                className="text-purple-600 hover:underline flex items-center gap-1 font-semibold"
              >
                <span>Open full image in new tab</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* REJECTION REASON MODAL */}
      {rejectionModalRequest && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4"
            style={{
              backgroundColor: 'var(--app-card-bg)',
              borderColor: 'var(--app-card-border)',
            }}
          >
            <div className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-bold text-base">Reject Featured Request</h3>
            </div>

            <p className="text-xs" style={{ color: 'var(--app-text-muted)' }}>
              Provide a clear reason for rejecting the promotion request for{' '}
              <strong>"{rejectionModalRequest.projectTitle}"</strong> (TRX:{' '}
              {rejectionModalRequest.trxId}):
            </p>

            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={3}
              className="w-full text-xs p-3 rounded-xl border focus:outline-none focus:ring-1 focus:ring-red-500"
              style={{
                backgroundColor: 'var(--app-bg)',
                borderColor: 'var(--app-card-border)',
                color: 'var(--app-text-primary)',
              }}
              placeholder="e.g., Payment could not be found in JazzCash statement. Please verify and re-submit."
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setRejectionModalRequest(null)}
                className="text-xs px-3.5 py-2 rounded-xl border transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--app-chip-bg)',
                  borderColor: 'var(--app-card-border)',
                  color: 'var(--app-text-primary)',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleRejectConfirm}
                disabled={processingId === rejectionModalRequest.id}
                className="text-xs font-bold px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                {processingId === rejectionModalRequest.id ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
