export type ActiveModule =
  | 'overview'
  | 'products'
  | 'transactions'
  | 'customers'
  | 'reports'
  | 'pos';

export type PaymentMethod = 'cash' | 'transfer' | 'card' | 'ewallet';

export type InvoiceStatus = 'completed' | 'returned' | 'cancelled';

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  costPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  isActive: boolean;
  updatedAt: string;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  group: 'Khách lẻ' | 'Khách thân thiết' | 'Khách VIP' | 'Đại lý';
  totalSpent: number;
  points: number;
  debt: number;
  createdAt: string;
}

export interface InvoiceItem {
  productId: string;
  sku: string;
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  discount: number; // per-item discount in VND
  total: number;
}

export interface Invoice {
  id: string;
  code: string; // e.g., HD000125
  createdAt: string; // ISO string
  customerId: string | null;
  customerName: string;
  customerPhone?: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number; // order-level discount in VND
  total: number;
  paid: number;
  change: number;
  paymentMethod: PaymentMethod;
  status: InvoiceStatus;
  cashier: string;
  branch: string;
  note?: string;
}

export interface ActivityLog {
  id: string;
  time: string;
  actor: string;
  action: string;
  detail: string;
  amount?: number;
  type: 'sale' | 'stock' | 'customer' | 'return';
}

export interface PosTab {
  id: string;
  label: string;
  customerId: string | null;
  items: Array<{
    productId: string;
    quantity: number;
    discount: number;
  }>;
  orderDiscount: number;
  discountType: 'vnd' | 'percent';
  paymentMethod: PaymentMethod;
  customerPaid: number;
  note: string;
}
