
export interface PurchaseItem {
  name: string;
  price: number;
  quantity: number;
  productId?: string; // Optional link to inventory
}

export interface Purchase {
  id: string;
  date: string; // ISO string
  items: PurchaseItem[];
  totalAmount: number;
  subtotal?: number;
  discount?: number; // The actual amount deducted
  discountType?: 'percent' | 'fixed'; // Type of discount applied
  summary: string; // AI generated summary of the purchase
}

export interface Customer {
  id: string;
  name: string;
  phoneNumber: string; // International format without +
  birthday?: string; // MM-DD
  anniversary?: string; // MM-DD
  purchases: Purchase[];
  notes?: string;
  loyaltyPoints?: number;
  joinedDate?: string; // ISO string
}

export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  sku: string;
  category: string;
  lowStockThreshold?: number;
  barcode?: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  quantityChange: number;
  reason: 'sale' | 'restock' | 'correction' | 'return' | 'import';
  note?: string;
  date: string;
}

export interface OfferSuggestion {
  title: string;
  message: string;
  type: 'discount' | 'new_arrival' | 'bundle' | 'event';
}

export interface AppSettings {
  shopName: string;
  currencySymbol: string;
  apiKey?: string;
}

export interface AppState {
  customers: Customer[];
  products: Product[];
}

export enum ViewState {
  DASHBOARD = 'DASHBOARD',
  POS = 'POS',
  INVENTORY = 'INVENTORY',
  CUSTOMERS = 'CUSTOMERS',
  SCAN_BILL = 'SCAN_BILL',
  OFFER_MAKER = 'OFFER_MAKER',
  REVIEW_MANAGER = 'REVIEW_MANAGER',
  REPORTS = 'REPORTS',
  SETTINGS = 'SETTINGS',
}
