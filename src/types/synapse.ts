export type Language = 'en' | 'bn' | 'hi';

export type Role = 'caregiver' | 'pos' | 'admin';

export type ClusterId = 'barasat' | 'howrah' | 'sector5';

export type ReservationStatus =
  | 'idle'
  | 'locked'
  | 'verified'
  | 'rerouted'
  | 'compliance_hold';

export type StoreStatus = 'active' | 'offline' | 'compliance_hold';

export interface PharmacyStore {
  id: string;
  name: string;
  shortName: string;
  cluster: ClusterId;
  address: string;
  ownerName: string;
  pharmacistName: string;
  licenseNo: string;
  licenseValidTill: string;
  licenseExpired?: boolean;
  distanceMeters: number;
  walkMins: number;
  phone: string;
  storageTempC: number;
  isColdChainOk: boolean;
  status: StoreStatus;
  posSystem: string;
  deadCapitalRecovered: number;
  rating: number;
  /** Map position in 0..100 coordinates on our cluster radar */
  mapX: number;
  mapY: number;
  routeSteps: {
    en: string[];
    bn: string[];
    hi: string[];
  };
}

export interface StoreStockEntry {
  storeId: string;
  units: number;
  batchCode: string;
  expiryDays: number;
  expiryDate: string;
  markdownPercent?: number;
  isColdChain?: boolean;
  shelfLocation: string;
}

export interface Medicine {
  id: string;
  name: string;
  genericName: string;
  category: 'respiratory' | 'cardiac' | 'pediatric' | 'parenteral' | 'diabetes' | 'antibiotic';
  dosageForm: string;
  packSize: string;
  mrp: number;
  synapsePrice: number;
  coldChainRequired: boolean;
  prescriptionRequired: boolean;
  emergencyTags: string[];
  substitutes: string[];
  symptoms: {
    en: string;
    bn: string;
    hi: string;
  }[];
  stockByStore: Record<string, StoreStockEntry>;
}

export interface PosBatchItem {
  id: string;
  medicineId: string;
  medicineName: string;
  batchCode: string;
  units: number;
  unitPrice: number;
  expiryDays: number;
  expiryDate: string;
  recommendedMarkdown: number;
  markdownApplied: boolean;
  listedOnNetwork: boolean;
  shelfLocation: string;
  coldChainRequired: boolean;
}

export interface PeerExchangeRequest {
  id: string;
  fromStoreName: string;
  cluster: ClusterId;
  distanceMeters: number;
  medicineName: string;
  batchCode: string;
  unitsRequested: number;
  offeredAmount: number;
  type: 'caregiver_reservation' | 'peer_restock' | 'markdown_claim';
  urgency: 'critical' | 'high' | 'normal';
  status: 'pending' | 'accepted' | 'completed' | 'rerouted';
  pin?: string;
  timestamp: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  eventType:
    | 'escrow_locked'
    | 'handover_verified'
    | 'auto_rerouted'
    | 'markdown_listed'
    | 'compliance_hold'
    | 'offline_synced'
    | 'refund_issued';
  actor: string;
  storeName: string;
  cluster: ClusterId;
  medicineName: string;
  amount: number;
  pin?: string;
  batchCode?: string;
  details: string;
  status: 'pass' | 'alert' | 'refunded' | 'queued';
}

export interface Reservation {
  id: string;
  medicineId: string;
  medicineName: string;
  storeId: string;
  storeName: string;
  storeDistanceMeters: number;
  storeWalkMins: number;
  batchCode: string;
  expiryDays: number;
  expiryDate: string;
  originalPrice: number;
  lockedAmount: number;
  discountPercent: number;
  pin: string;
  status: ReservationStatus;
  createdAt: number;
  expiresAt: number;
  previousStoreName?: string;
  refundAmount?: number;
  refundSeconds?: number;
  refundReceiptId?: string;
  verifiedAt?: string;
  isQueuedOffline?: boolean;
  txHash: string;
}

export interface AiForecastItem {
  id: string;
  medicineName: string;
  cluster: ClusterId;
  surgePercent: number;
  peakWindow: string;
  recommendedUnits: number;
  currentUnits: number;
  driver: {
    en: string;
    bn: string;
    hi: string;
  };
  allocated: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'teal' | 'amber' | 'red' | 'slate';
}

export interface GuidedStep {
  id: number;
  role: Role;
  titleKey: string;
  descKey: string;
  durationLabel: string;
}
