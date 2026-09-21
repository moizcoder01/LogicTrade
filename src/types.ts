export interface AppUser {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
}

export interface ProjectItem {
  id: string;
  sellerId: string;
  sellerName: string; // Publisher / Seller Name
  sellerPhotoURL?: string;
  sellerContact: string; // WhatsApp number or legacy contact
  whatsappNumber?: string; // Mandatory WhatsApp number
  sellerWhatsapp?: string; // Form WhatsApp number
  sellerEmail?: string; // Optional email address
  university?: string; // Optional legacy field (replaced by sellerName)
  title: string;
  description: string;
  price: number;
  components: string[];
  images: string[];
  imageURLs?: string[];
  status: 'active' | 'sold';
  isNegotiable?: boolean;
  createdAt: any;
  // Paid Featured Listing
  isFeatured?: boolean;
  featuredUntil?: any;
}

export type PaymentMethod = 'JazzCash' | 'EasyPaisa' | 'Bank Transfer';

export interface FeaturedRequest {
  id: string;
  projectId: string;
  projectTitle: string;
  sellerId: string;
  sellerName: string;
  sellerEmail?: string;
  sellerContact?: string;
  durationDays: 7 | 30;
  amountPkr: number;
  paymentMethod: PaymentMethod;
  receiptUrl: string;
  trxId: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  createdAt: any;
  approvedAt?: any;
}

/**
 * Checks if a project is currently featured and the promotion has not expired
 */
export function isProjectFeatured(project?: ProjectItem | null): boolean {
  if (!project || !project.isFeatured) return false;
  if (!project.featuredUntil) return true; // If set without expiration, active by default

  let expiryMs = 0;
  if (typeof project.featuredUntil === 'number') {
    expiryMs = project.featuredUntil;
  } else if (project.featuredUntil?.toMillis) {
    expiryMs = project.featuredUntil.toMillis();
  } else if (project.featuredUntil?.seconds) {
    expiryMs = project.featuredUntil.seconds * 1000;
  } else if (typeof project.featuredUntil === 'string') {
    expiryMs = new Date(project.featuredUntil).getTime();
  } else if (project.featuredUntil instanceof Date) {
    expiryMs = project.featuredUntil.getTime();
  }

  return expiryMs > Date.now();
}

/**
 * Calculates remaining days of featured promotion
 */
export function getFeaturedRemainingDays(project?: ProjectItem | null): number {
  if (!project || !project.featuredUntil) return 0;
  let expiryMs = 0;
  if (typeof project.featuredUntil === 'number') {
    expiryMs = project.featuredUntil;
  } else if (project.featuredUntil?.toMillis) {
    expiryMs = project.featuredUntil.toMillis();
  } else if (project.featuredUntil?.seconds) {
    expiryMs = project.featuredUntil.seconds * 1000;
  } else if (typeof project.featuredUntil === 'string') {
    expiryMs = new Date(project.featuredUntil).getTime();
  } else if (project.featuredUntil instanceof Date) {
    expiryMs = project.featuredUntil.getTime();
  }

  const diffMs = expiryMs - Date.now();
  if (diffMs <= 0) return 0;
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export type AppTheme = 'default' | 'pcb' | 'midnight' | 'amber';

export interface ThemeOption {
  id: AppTheme;
  name: string;
  subtitle: string;
  previewColor: string;
  accentColor: string;
  badgeBg: string;
  badgeText: string;
}
