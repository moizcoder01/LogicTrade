export interface AppUser {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
}

export interface ProjectItem {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerPhotoURL?: string;
  sellerContact: string; // WhatsApp number or legacy contact
  whatsappNumber?: string; // Mandatory WhatsApp number
  sellerWhatsapp?: string; // Form WhatsApp number
  sellerEmail?: string; // Optional email address
  university?: string; // University name (e.g., UET Lahore, FAST NUCES, NUST, etc.)
  title: string;
  description: string;
  price: number;
  components: string[];
  images: string[];
  imageURLs?: string[];
  status: 'active' | 'sold';
  isNegotiable?: boolean;
  createdAt: any;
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
