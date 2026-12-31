import type { LanguageCode } from './i18n/translations';

declare const __APP_VERSION__: string | undefined;
export const APP_VERSION =
  typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? __APP_VERSION__ : '1.0.0';

export type DocumentType = 'quote' | 'invoice';

export type DocumentStatus = 'draft' | 'sent' | 'accepted' | 'paid';

export type ThemeMode = 'light' | 'dark';

export interface DevAdMobConfig {
  adMode: 'test' | 'live';
  enableBanner: boolean;
  enableInterstitial: boolean;
  enableRewarded: boolean;
  appId: string;
  bannerId: string;
  interstitialId: string;
  rewardedId: string;
  testAppId: string;
  testBannerId: string;
  testInterstitialId: string;
  testRewardedId: string;
  websiteUrl: string;
  youtubeUrl: string;
}

export interface BusinessProfile {
  businessName: string;
  taxId: string;
  address: string;
  phone: string;
  email: string;
  iban: string;
  bizum: string;
  logoDataUrl: string;
  currencySymbol: string;
  taxName: string;
  defaultTaxRate: number;
  defaultIrpfRate: number;
  defaultNotes: string;
}

export interface Client {
  id: string;
  name: string;
  taxId: string;
  phone: string;
  email: string;
  address: string;
  createdAt: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  unitPrice: number;
  unit: string;
  createdAt: string;
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface DocumentRecord {
  id: string;
  type: DocumentType;
  number: string;
  status: DocumentStatus;
  issueDate: string; // YYYY-MM-DD
  dueDate: string;   // YYYY-MM-DD
  clientId?: string;
  clientName: string;
  clientTaxId: string;
  clientPhone: string;
  clientEmail: string;
  clientAddress: string;
  items: LineItem[];
  discountPercent: number;
  taxName: string;
  taxRate: number;
  irpfRate: number;
  notes: string;
  hideWatermarkOnce?: boolean;
  convertedFromId?: string;
  convertedFromNumber?: string;
  convertedToId?: string;
  convertedToNumber?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonetizationState {
  isPro: boolean;
  proPlan: 'none' | 'monthly' | 'annual';
  monthlyDocsCreated: Record<string, number>; // YYYY-MM -> count
  monthlyBonusDocs: Record<string, number>;   // YYYY-MM -> extra unlocked via rewarded ads
  dailyRewardedAds: Record<string, number>;   // YYYY-MM-DD -> count (max 5/day)
  adFreeUntilTimestamp?: number;              // Voluntary rewarded ad: 24h without top banner / interstitials
  csvUnlockUntilTimestamp?: number;           // Voluntary rewarded ad: 24h CSV export access
  gdprConsentChecked: boolean;
  gdprPersonalizedAds: boolean;
}

export interface AppDataState {
  profile: BusinessProfile;
  clients: Client[];
  services: ServiceItem[];
  documents: DocumentRecord[];
  monetization: MonetizationState;
  theme: ThemeMode;
  language: LanguageCode;
  devConfig: DevAdMobConfig;
}

export interface AppBackupPayload {
  app: 'InvoPDF' | 'PresuFacilPDF';
  version: number;
  exportedAt: string;
  data: Omit<AppDataState, 'monetization' | 'devConfig' | 'language'> & {
    language?: LanguageCode;
    devConfig?: Partial<DevAdMobConfig>;
    monetization?: Partial<MonetizationState>;
  };
}

export const FREE_MONTHLY_DOC_LIMIT = 4;
export const DAILY_REWARDED_AD_LIMIT = 5;

export const CURRENCY_OPTIONS = [
  { label: 'Euro (€)', symbol: '€' },
  { label: 'Dólar USD ($)', symbol: '$' },
  { label: 'Peso Mexicano (MXN $)', symbol: 'MXN $' },
  { label: 'Peso Colombiano (COP $)', symbol: 'COP $' },
  { label: 'Peso Argentino (ARS $)', symbol: 'ARS $' },
  { label: 'Peso Chileno (CLP $)', symbol: 'CLP $' },
  { label: 'Sol Peruano (S/)', symbol: 'S/' },
  { label: 'Libra (£)', symbol: '£' },
];

export const TAX_NAME_OPTIONS = ['IVA', 'IGIC', 'ITBIS', 'IGV', 'ISV', 'Impuesto'];
export const TAX_RATE_OPTIONS = [21, 10, 4, 0];
export const IRPF_RATE_OPTIONS = [0, -7, -15];
