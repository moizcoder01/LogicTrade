import React, { useState } from 'react';
import { ProjectItem, AppUser } from '../types';
import { checkIsAdmin } from '../utils/adminAuth';
import {
  ArrowLeft,
  MessageSquare,
  Cpu,
  User,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Edit,
  Trash2,
  Tag,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  Copy,
  Check,
  Lock,
  LogIn,
  Mail,
} from 'lucide-react';

interface ProjectDetailProps {
  project: ProjectItem;
  currentUser: AppUser | null;
  onBack: () => void;
  onEdit: (project: ProjectItem) => void;
  onDelete: (projectId: string) => void;
  onToggleStatus: (project: ProjectItem) => void;
  onLogin?: () => void;
}

export const ProjectDetail: React.FC<ProjectDetailProps> = ({
  project,
  currentUser,
  onBack,
  onEdit,
  onDelete,
  onToggleStatus,
  onLogin,
}) => {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [copiedContact, setCopiedContact] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const isAdmin = checkIsAdmin(currentUser);
  const isOwner = (currentUser && currentUser.uid === project.sellerId) || isAdmin;
  const isSold = project.status === 'sold';

  const rawImages = (project.images && project.images.length > 0)
    ? project.images
    : (project.imageURLs && project.imageURLs.length > 0)
    ? project.imageURLs
    : ['https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80'];

  const images = rawImages.filter(Boolean);

  // Derive WhatsApp phone number & Email
  const rawWhatsApp = project.sellerWhatsapp || project.whatsappNumber || (project.sellerContact && !project.sellerContact.includes('@') ? project.sellerContact : '');
  const emailAddress = project.sellerEmail || (project.sellerContact && project.sellerContact.includes('@') ? project.sellerContact : '');

  const numericOnly = rawWhatsApp.replace(/[^0-9]/g, '');
  // If local Pakistani 03XX number, convert to international 923XX for WhatsApp wa.me
  const whatsappNumber = numericOnly.startsWith('03')
    ? '92' + numericOnly.substring(1)
    : numericOnly.length > 0
    ? numericOnly
    : '923000000000';

  const handleCopyContact = () => {
    navigator.clipboard.writeText(rawWhatsApp);
    setCopiedContact(true);
    setTimeout(() => setCopiedContact(false), 2000);
  };

  const handleCopyEmail = () => {
    if (emailAddress) {
      navigator.clipboard.writeText(emailAddress);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    }
  };

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this listing? This action cannot be undone.')) {
      setIsDeleting(true);
      onDelete(project.id);
    }
  };

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedImageIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
  };

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedImageIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
  };

  const formattedDate = new Date(project.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const formattedPrice = Number(project.price || 0).toLocaleString();

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 box-border">
      {/* Top navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          id="btn-back-to-projects"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium transition-colors hover:opacity-80"
          style={{ color: 'var(--app-text-secondary)' }}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to all projects</span>
        </button>

        {isOwner && (
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && currentUser?.uid !== project.sellerId && (
              <span className="inline-flex items-center gap-1 text-xs bg-purple-100 text-purple-800 font-medium px-2.5 py-1 rounded-md">
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin Action
              </span>
            )}
            <button
              id="btn-owner-toggle-sold"
              onClick={() => onToggleStatus(project)}
              className={`text-xs sm:text-sm font-medium px-3 py-1.5 rounded-lg border transition-colors ${
                isSold
                  ? 'border-emerald-600 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {isSold ? 'Reactivate Listing' : 'Mark as Sold'}
            </button>
            <button
              id="btn-owner-edit"
              onClick={() => onEdit(project)}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
            <button
              id="btn-owner-delete"
              onClick={handleDelete}
              disabled={isDeleting}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full max-w-full box-border">
        {/* Left column: Images gallery */}
        <div className="lg:col-span-7 flex flex-col gap-3 w-full max-w-full box-border">
          {/* Main Image Stage */}
          <div
            onClick={() => setIsLightboxOpen(true)}
            className="group relative aspect-video sm:aspect-4/3 w-full max-w-full bg-slate-100 rounded-xl overflow-hidden border border-slate-200 shadow-xs cursor-zoom-in"
          >
            <img
              src={images[selectedImageIndex] || images[0]}
              alt={project.title}
              className={`w-full max-w-full h-full object-cover transition-opacity duration-200 ${
                isSold ? 'grayscale opacity-80' : ''
              }`}
            />

            {/* Sold Badge */}
            {isSold && (
              <div className="absolute top-4 left-4 bg-slate-900/90 text-white text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-md shadow-md">
                Sold Out
              </div>
            )}

            {/* Photo Counter Badge & Zoom Hint */}
            <div className="absolute bottom-3 right-3 flex items-center gap-2">
              <span className="bg-black/60 text-white text-xs px-2.5 py-1 rounded-md backdrop-blur-xs font-medium">
                Photo {selectedImageIndex + 1} of {images.length}
              </span>
              <span className="bg-black/60 text-white p-1 rounded-md backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity">
                <Maximize2 className="w-3.5 h-3.5" />
              </span>
            </div>

            {/* Previous / Next Arrow Controls */}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  id="btn-prev-image"
                  onClick={handlePrevImage}
                  aria-label="Previous image"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 p-2 bg-black/50 hover:bg-black/75 text-white rounded-full backdrop-blur-xs transition-colors opacity-80 hover:opacity-100"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  id="btn-next-image"
                  onClick={handleNextImage}
                  aria-label="Next image"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 bg-black/50 hover:bg-black/75 text-white rounded-full backdrop-blur-xs transition-colors opacity-80 hover:opacity-100"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnails Gallery Strip */}
          {images.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1 w-full max-w-full box-border">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  id={`thumbnail-btn-${idx}`}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative w-20 h-14 sm:w-24 sm:h-16 shrink-0 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                    selectedImageIndex === idx
                      ? 'border-blue-600 ring-2 ring-blue-500/30 scale-102 shadow-xs'
                      : 'border-slate-200 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`Circuit view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {idx === 0 && (
                    <div className="absolute top-1 left-1 bg-blue-600 text-white text-[9px] px-1 rounded font-semibold leading-tight">
                      Main
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Components used section */}
          <div
            className="mt-2 rounded-xl p-5 border w-full max-w-full box-border"
            style={{
              backgroundColor: 'var(--app-card-bg)',
              borderColor: 'var(--app-card-border)',
            }}
          >
            <div className="flex items-center gap-2 mb-3 font-semibold text-base" style={{ color: 'var(--app-text-primary)' }}>
              <Cpu className="w-5 h-5 shrink-0" style={{ color: 'var(--app-accent)' }} />
              <h4>Components Included in this Project</h4>
            </div>
            <div className="flex flex-wrap gap-2">
              {project.components.map((component, idx) => (
                <span
                  key={idx}
                  className="text-xs font-mono font-medium px-3 py-1.5 rounded-md border break-words"
                  style={{
                    backgroundColor: 'var(--app-chip-bg)',
                    color: 'var(--app-chip-text)',
                    borderColor: 'var(--app-card-border)',
                  }}
                >
                  {component}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right column: Details & Seller Contact */}
        <div className="lg:col-span-5 flex flex-col gap-6 w-full max-w-full box-border">
          <div
            className="rounded-xl p-5 sm:p-6 border shadow-xs w-full max-w-full box-border"
            style={{
              backgroundColor: 'var(--app-card-bg)',
              borderColor: 'var(--app-card-border)',
            }}
          >
            {/* Status & Date */}
            <div className="flex items-center justify-between gap-2 text-xs mb-2" style={{ color: 'var(--app-text-muted)' }}>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                Listed on {formattedDate}
              </span>
              <span
                className={`font-semibold px-2 py-0.5 rounded text-[11px] ${
                  isSold ? 'bg-slate-100 text-slate-700' : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {isSold ? 'Marked as Sold' : 'Available'}
              </span>
            </div>

            {/* Title with responsive scaling and break-words */}
            <h1
              className="text-xl sm:text-2xl md:text-3xl font-bold leading-tight mb-3 break-words"
              style={{ color: 'var(--app-text-primary)' }}
            >
              {project.title}
            </h1>

            {/* Price in PKR Rupees with Negotiable badge */}
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4 pb-4 border-b" style={{ borderColor: 'var(--app-card-border)' }}>
              <div className="flex items-baseline gap-2">
                <span
                  className="text-2xl sm:text-3xl font-extrabold"
                  style={{ color: 'var(--app-accent)' }}
                >
                  Rs. {formattedPrice}
                </span>
                <span className="text-sm font-semibold" style={{ color: 'var(--app-text-muted)' }}>PKR</span>
              </div>

              {/* Negotiable status badge */}
              <div className="inline-flex items-center gap-1.5 text-xs font-medium">
                {project.isNegotiable ? (
                  <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Price is Negotiable
                  </span>
                ) : (
                  <span className="text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    Fixed Price
                  </span>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="mb-6">
              <h3 className="text-sm font-semibold mb-2" style={{ color: 'var(--app-text-primary)' }}>Project Description</h3>
              <p className="text-sm whitespace-pre-line leading-relaxed break-words" style={{ color: 'var(--app-text-secondary)' }}>
                {project.description}
              </p>
            </div>

            {/* Conditional Seller Identity & Contact Visibility */}
            {!currentUser ? (
              <div
                id="seller-contact-protected-banner"
                className="rounded-xl p-5 border shadow-xs space-y-4 text-center sm:text-left"
                style={{
                  backgroundColor: 'var(--app-card-bg)',
                  borderColor: 'var(--app-card-border)',
                }}
              >
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                    <Lock className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900" style={{ color: 'var(--app-text-primary)' }}>
                      Seller Contact & Identity Protected
                    </h4>
                    <p className="text-xs text-slate-500 mt-1" style={{ color: 'var(--app-text-muted)' }}>
                      To prevent campus spam and keep student numbers private, seller identity, WhatsApp direct chat, and email address are visible exclusively to signed-in students.
                    </p>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    id="btn-login-to-view-contact"
                    type="button"
                    onClick={onLogin}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-2.5 shadow-sm hover:shadow transition-all text-sm cursor-pointer"
                    style={{
                      backgroundColor: 'var(--app-accent)',
                      color: 'var(--app-accent-text)',
                    }}
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Login / Sign In to View Seller Contact Details</span>
                  </button>
                </div>

                <div className="flex items-center justify-center sm:justify-start gap-1.5 text-[11px] text-slate-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Verified university student accounts only</span>
                </div>
              </div>
            ) : (
              /* Seller Contact Card for Logged-In Users */
              <div
                className="bg-slate-50 rounded-xl p-4 sm:p-5 border border-slate-200 space-y-4"
                style={{
                  backgroundColor: 'var(--app-card-bg)',
                  borderColor: 'var(--app-card-border)',
                }}
              >
                <div className="flex items-center gap-3">
                  {project.sellerPhotoURL ? (
                    <img
                      src={project.sellerPhotoURL}
                      alt={project.sellerName}
                      className="w-12 h-12 rounded-full object-cover border border-slate-300 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-base shrink-0">
                      <User className="w-6 h-6" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="font-semibold text-slate-900 text-sm truncate" style={{ color: 'var(--app-text-primary)' }}>
                        {project.sellerName}
                      </h4>
                      <span className="inline-flex items-center text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-medium">
                        Seller
                      </span>
                    </div>
                    <p className="text-xs text-slate-500" style={{ color: 'var(--app-text-muted)' }}>DLD Student / Hardware Creator</p>
                  </div>
                </div>

                {/* WhatsApp Number Display */}
                {rawWhatsApp && (
                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5" style={{ color: 'var(--app-text-muted)' }}>
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                      <span>WhatsApp Number:</span>
                    </div>
                    <div
                      className="flex items-center justify-between p-2.5 bg-white rounded-lg border border-slate-200 text-xs font-mono text-slate-800 break-all"
                      style={{
                        backgroundColor: 'var(--app-input-bg)',
                        borderColor: 'var(--app-card-border)',
                        color: 'var(--app-text-primary)',
                      }}
                    >
                      <span className="truncate mr-2 font-semibold">{rawWhatsApp}</span>
                      <button
                        id="btn-copy-seller-whatsapp"
                        onClick={handleCopyContact}
                        className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 shrink-0 font-sans font-medium text-xs px-2 py-1 rounded hover:bg-blue-50 transition-colors"
                      >
                        {copiedContact ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-600">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Optional Email Address Display */}
                {emailAddress && (
                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5" style={{ color: 'var(--app-text-muted)' }}>
                      <Mail className="w-3.5 h-3.5 text-blue-600" />
                      <span>Email Address:</span>
                    </div>
                    <div
                      className="flex items-center justify-between p-2.5 bg-white rounded-lg border border-slate-200 text-xs font-mono text-slate-800 break-all"
                      style={{
                        backgroundColor: 'var(--app-input-bg)',
                        borderColor: 'var(--app-card-border)',
                        color: 'var(--app-text-primary)',
                      }}
                    >
                      <a
                        href={`mailto:${emailAddress}?subject=${encodeURIComponent(`LogicTrade inquiry: ${project.title}`)}`}
                        className="truncate mr-2 hover:underline text-blue-600"
                      >
                        {emailAddress}
                      </a>
                      <button
                        id="btn-copy-seller-email"
                        onClick={handleCopyEmail}
                        className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 shrink-0 font-sans font-medium text-xs px-2 py-1 rounded hover:bg-blue-50 transition-colors"
                      >
                        {copiedEmail ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-600">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Exclusive "Chat on WhatsApp" Action Button (w-full) */}
                <div className="pt-1">
                  <a
                    id="btn-chat-whatsapp"
                    href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                      `Hi ${project.sellerName}, I saw your DLD project "${project.title}" on LogicTrade listed for Rs. ${formattedPrice} PKR. I would like to buy it!`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-2.5 shadow-sm hover:shadow transition-all text-sm"
                  >
                    <MessageSquare className="w-5 h-5 shrink-0" />
                    <span>Chat on WhatsApp</span>
                  </a>
                </div>

                {/* Informational campus trade disclaimer */}
                <div
                  className="pt-2 border-t border-slate-200/80 flex items-start gap-2 text-[11px] text-slate-500"
                  style={{ borderColor: 'var(--app-card-border)', color: 'var(--app-text-muted)' }}
                >
                  <AlertCircle className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                  <span>
                    No online payment commission. Chat directly on WhatsApp to coordinate an on-campus demonstration, verify hardware function, and pay the seller in person.
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full-Screen Lightbox Modal for high-res circuit inspection */}
      {isLightboxOpen && (
        <div
          id="circuit-lightbox-modal"
          onClick={() => setIsLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4"
        >
          {/* Close button */}
          <button
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-4 right-4 p-2.5 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-colors z-10"
            aria-label="Close lightbox"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Prev/Next inside lightbox */}
          {images.length > 1 && (
            <>
              <button
                onClick={handlePrevImage}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-3 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-colors z-10"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                onClick={handleNextImage}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-3 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-colors z-10"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          {/* Lightbox Image */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl max-h-[80vh] flex flex-col items-center"
          >
            <img
              src={images[selectedImageIndex]}
              alt={project.title}
              className="max-w-full max-h-[75vh] object-contain rounded-lg shadow-2xl"
            />
            <div className="mt-3 text-center text-white/80 text-xs">
              {project.title} &mdash; Photo {selectedImageIndex + 1} of {images.length}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

