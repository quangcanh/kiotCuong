import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  BRANCHES,
  SEED_ACTIVITIES,
  SEED_CUSTOMERS,
  SEED_INVOICES,
  SEED_PRODUCTS,
} from '../data/seed';
import type {
  ActiveModule,
  ActivityLog,
  Customer,
  Invoice,
  InvoiceItem,
  PaymentMethod,
  PosTab,
  Product,
} from '../types';

const STORAGE_KEY = 'kiotcuong_store_v1';

interface PersistedState {
  products: Product[];
  customers: Customer[];
  invoices: Invoice[];
  activities: ActivityLog[];
  branch: string;
}

interface StoreContextValue extends PersistedState {
  activeModule: ActiveModule;
  setActiveModule: (mod: ActiveModule) => void;
  setBranch: (branch: string) => void;

  // Products
  addProduct: (p: Omit<Product, 'id' | 'updatedAt'>) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  adjustStock: (id: string, delta: number, reason?: string) => void;

  // Customers
  addCustomer: (c: Omit<Customer, 'id' | 'code' | 'totalSpent' | 'points' | 'debt' | 'createdAt'>) => Customer;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;

  // POS & Invoices
  posTabs: PosTab[];
  activePosTabId: string;
  setActivePosTabId: (id: string) => void;
  addPosTab: () => void;
  closePosTab: (id: string) => void;
  updateActivePosTab: (patch: Partial<PosTab>) => void;
  addToPosCart: (productId: string) => void;
  updatePosItemQty: (productId: string, qty: number) => void;
  updatePosItemDiscount: (productId: string, discount: number) => void;
  removePosItem: (productId: string) => void;
  checkoutActiveTab: () => Invoice | null;
  returnInvoice: (invoiceId: string) => void;

  // Reset
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const createEmptyPosTab = (index: number): PosTab => ({
  id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  label: `Hóa đơn ${index}`,
  customerId: null,
  items: [],
  orderDiscount: 0,
  discountType: 'vnd',
  paymentMethod: 'cash',
  customerPaid: 0,
  note: '',
});

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed.products && parsed.invoices && parsed.customers) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted localStorage
  }
  return {
    products: SEED_PRODUCTS,
    customers: SEED_CUSTOMERS,
    invoices: SEED_INVOICES,
    activities: SEED_ACTIVITIES,
    branch: BRANCHES[0],
  };
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [activeModule, setActiveModule] = useState<ActiveModule>('overview');
  const [posTabs, setPosTabs] = useState<PosTab[]>(() => [createEmptyPosTab(1)]);
  const [activePosTabId, setActivePosTabId] = useState<string>(() => '');

  useEffect(() => {
    if (!activePosTabId && posTabs.length > 0) {
      setActivePosTabId(posTabs[0].id);
    }
  }, [activePosTabId, posTabs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const setBranch = (branch: string) => setState((s) => ({ ...s, branch }));

  const addProduct = (p: Omit<Product, 'id' | 'updatedAt'>): Product => {
    const newProduct: Product = {
      ...p,
      id: `p-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    setState((s) => ({
      ...s,
      products: [newProduct, ...s.products],
      activities: [
        {
          id: `act-${Date.now()}`,
          time: new Date().toISOString(),
          actor: 'Cường Admin',
          action: `thêm hàng hóa ${newProduct.sku}`,
          detail: newProduct.name,
          type: 'stock',
        },
        ...s.activities,
      ],
    }));
    return newProduct;
  };

  const updateProduct = (id: string, patch: Partial<Product>) => {
    setState((s) => ({
      ...s,
      products: s.products.map((p) =>
        p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
      ),
    }));
  };

  const deleteProduct = (id: string) => {
    setState((s) => ({
      ...s,
      products: s.products.filter((p) => p.id !== id),
    }));
  };

  const adjustStock = (id: string, delta: number, reason = 'Kiểm kho / Nhập hàng') => {
    setState((s) => {
      const target = s.products.find((p) => p.id === id);
      if (!target) return s;
      const nextStock = Math.max(0, target.stock + delta);
      return {
        ...s,
        products: s.products.map((p) =>
          p.id === id ? { ...p, stock: nextStock, updatedAt: new Date().toISOString() } : p
        ),
        activities: [
          {
            id: `act-${Date.now()}`,
            time: new Date().toISOString(),
            actor: 'Cường Admin',
            action: `${delta >= 0 ? 'nhập' : 'xuất'} kho ${target.sku}`,
            detail: `${target.name} (${delta >= 0 ? '+' : ''}${delta} ${target.unit}) • ${reason}`,
            type: 'stock',
          },
          ...s.activities,
        ],
      };
    });
  };

  const addCustomer = (
    c: Omit<Customer, 'id' | 'code' | 'totalSpent' | 'points' | 'debt' | 'createdAt'>
  ): Customer => {
    const nextNum = state.customers.length + 1;
    const newCustomer: Customer = {
      ...c,
      id: `c-${Date.now()}`,
      code: `KH${String(nextNum).padStart(4, '0')}`,
      totalSpent: 0,
      points: 0,
      debt: 0,
      createdAt: new Date().toISOString(),
    };
    setState((s) => ({
      ...s,
      customers: [newCustomer, ...s.customers],
      activities: [
        {
          id: `act-${Date.now()}`,
          time: new Date().toISOString(),
          actor: 'Cường Admin',
          action: `thêm khách hàng ${newCustomer.code}`,
          detail: `${newCustomer.name} • ${newCustomer.phone}`,
          type: 'customer',
        },
        ...s.activities,
      ],
    }));
    return newCustomer;
  };

  const updateCustomer = (id: string, patch: Partial<Customer>) => {
    setState((s) => ({
      ...s,
      customers: s.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const addPosTab = () => {
    const tab = createEmptyPosTab(posTabs.length + 1);
    setPosTabs((prev) => [...prev, tab]);
    setActivePosTabId(tab.id);
  };

  const closePosTab = (id: string) => {
    setPosTabs((prev) => {
      if (prev.length === 1) {
        const fresh = createEmptyPosTab(1);
        setActivePosTabId(fresh.id);
        return [fresh];
      }
      const filtered = prev.filter((t) => t.id !== id);
      if (activePosTabId === id) {
        setActivePosTabId(filtered[filtered.length - 1].id);
      }
      return filtered;
    });
  };

  const updateActivePosTab = (patch: Partial<PosTab>) => {
    setPosTabs((prev) =>
      prev.map((t) => (t.id === activePosTabId ? { ...t, ...patch } : t))
    );
  };

  const addToPosCart = (productId: string) => {
    const product = state.products.find((p) => p.id === productId);
    if (!product || product.stock <= 0) return;

    setPosTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activePosTabId) return t;
        const existing = t.items.find((i) => i.productId === productId);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + 1);
          return {
            ...t,
            items: t.items.map((i) =>
              i.productId === productId ? { ...i, quantity: nextQty } : i
            ),
          };
        }
        return {
          ...t,
          items: [...t.items, { productId, quantity: 1, discount: 0 }],
        };
      })
    );
  };

  const updatePosItemQty = (productId: string, qty: number) => {
    const product = state.products.find((p) => p.id === productId);
    const maxStock = product ? product.stock : 999;
    if (qty <= 0) {
      removePosItem(productId);
      return;
    }
    const clamped = Math.min(maxStock, qty);
    setPosTabs((prev) =>
      prev.map((t) =>
        t.id === activePosTabId
          ? {
              ...t,
              items: t.items.map((i) =>
                i.productId === productId ? { ...i, quantity: clamped } : i
              ),
            }
          : t
      )
    );
  };

  const updatePosItemDiscount = (productId: string, discount: number) => {
    setPosTabs((prev) =>
      prev.map((t) =>
        t.id === activePosTabId
          ? {
              ...t,
              items: t.items.map((i) =>
                i.productId === productId ? { ...i, discount: Math.max(0, discount) } : i
              ),
            }
          : t
      )
    );
  };

  const removePosItem = (productId: string) => {
    setPosTabs((prev) =>
      prev.map((t) =>
        t.id === activePosTabId
          ? { ...t, items: t.items.filter((i) => i.productId !== productId) }
          : t
      )
    );
  };

  const checkoutActiveTab = (): Invoice | null => {
    const tab = posTabs.find((t) => t.id === activePosTabId);
    if (!tab || tab.items.length === 0) return null;

    const invoiceItems: InvoiceItem[] = [];
    let subtotal = 0;

    for (const cartItem of tab.items) {
      const p = state.products.find((prod) => prod.id === cartItem.productId);
      if (!p) continue;
      const lineTotal = Math.max(0, (p.sellPrice - cartItem.discount) * cartItem.quantity);
      subtotal += lineTotal;
      invoiceItems.push({
        productId: p.id,
        sku: p.sku,
        name: p.name,
        unit: p.unit,
        quantity: cartItem.quantity,
        unitPrice: p.sellPrice,
        costPrice: p.costPrice,
        discount: cartItem.discount,
        total: lineTotal,
      });
    }

    if (invoiceItems.length === 0) return null;

    const discountVnd =
      tab.discountType === 'percent'
        ? Math.round((subtotal * Math.min(100, Math.max(0, tab.orderDiscount))) / 100)
        : Math.min(subtotal, Math.max(0, tab.orderDiscount));

    const total = Math.max(0, subtotal - discountVnd);
    const paid = tab.paymentMethod === 'cash' ? Math.max(total, tab.customerPaid || total) : total;
    const change = Math.max(0, paid - total);

    const customer = tab.customerId
      ? state.customers.find((c) => c.id === tab.customerId) ?? null
      : null;

    const nextNum = 101 + state.invoices.length;
    const code = `HD${String(nextNum).padStart(6, '0')}`;

    const paymentLabelMap: Record<PaymentMethod, string> = {
      cash: 'Tiền mặt',
      transfer: 'Chuyển khoản',
      card: 'Thẻ ngân hàng',
      ewallet: 'Ví điện tử',
    };

    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      code,
      createdAt: new Date().toISOString(),
      customerId: customer?.id ?? null,
      customerName: customer?.name ?? 'Khách lẻ',
      customerPhone: customer?.phone,
      items: invoiceItems,
      subtotal,
      discount: discountVnd,
      total,
      paid,
      change,
      paymentMethod: tab.paymentMethod,
      status: 'completed',
      cashier: 'Cường Admin',
      branch: state.branch,
      note: tab.note || undefined,
    };

    setState((s) => ({
      ...s,
      products: s.products.map((p) => {
        const sold = invoiceItems.find((i) => i.productId === p.id);
        if (!sold) return p;
        return {
          ...p,
          stock: Math.max(0, p.stock - sold.quantity),
          updatedAt: new Date().toISOString(),
        };
      }),
      customers: customer
        ? s.customers.map((c) =>
            c.id === customer.id
              ? {
                  ...c,
                  totalSpent: c.totalSpent + total,
                  points: c.points + Math.floor(total / 10000),
                }
              : c
          )
        : s.customers,
      invoices: [newInvoice, ...s.invoices],
      activities: [
        {
          id: `act-${Date.now()}`,
          time: new Date().toISOString(),
          actor: 'Cường Admin',
          action: `bán đơn hàng ${newInvoice.code}`,
          detail: `${newInvoice.customerName} • ${paymentLabelMap[newInvoice.paymentMethod]}`,
          amount: total,
          type: 'sale',
        },
        ...s.activities,
      ],
    }));

    // Reset current POS tab
    setPosTabs((prev) =>
      prev.map((t) =>
        t.id === activePosTabId
          ? {
              ...t,
              customerId: null,
              items: [],
              orderDiscount: 0,
              customerPaid: 0,
              note: '',
            }
          : t
      )
    );

    return newInvoice;
  };

  const returnInvoice = (invoiceId: string) => {
    setState((s) => {
      const inv = s.invoices.find((i) => i.id === invoiceId);
      if (!inv || inv.status !== 'completed') return s;

      return {
        ...s,
        invoices: s.invoices.map((i) =>
          i.id === invoiceId ? { ...i, status: 'returned' } : i
        ),
        products: s.products.map((p) => {
          const item = inv.items.find((it) => it.productId === p.id);
          if (!item) return p;
          return {
            ...p,
            stock: p.stock + item.quantity,
            updatedAt: new Date().toISOString(),
          };
        }),
        customers: inv.customerId
          ? s.customers.map((c) =>
              c.id === inv.customerId
                ? { ...c, totalSpent: Math.max(0, c.totalSpent - inv.total) }
                : c
            )
          : s.customers,
        activities: [
          {
            id: `act-${Date.now()}`,
            time: new Date().toISOString(),
            actor: 'Cường Admin',
            action: `trả hàng đơn ${inv.code}`,
            detail: `${inv.customerName} • Hoàn kho ${inv.items.length} sản phẩm`,
            amount: inv.total,
            type: 'return',
          },
          ...s.activities,
        ],
      };
    });
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      products: SEED_PRODUCTS,
      customers: SEED_CUSTOMERS,
      invoices: SEED_INVOICES,
      activities: SEED_ACTIVITIES,
      branch: BRANCHES[0],
    });
  };

  return (
    <StoreContext.Provider
      value={{
        ...state,
        activeModule,
        setActiveModule,
        setBranch,
        addProduct,
        updateProduct,
        deleteProduct,
        adjustStock,
        addCustomer,
        updateCustomer,
        posTabs,
        activePosTabId,
        setActivePosTabId,
        addPosTab,
        closePosTab,
        updateActivePosTab,
        addToPosCart,
        updatePosItemQty,
        updatePosItemDiscount,
        removePosItem,
        checkoutActiveTab,
        returnInvoice,
        resetDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
