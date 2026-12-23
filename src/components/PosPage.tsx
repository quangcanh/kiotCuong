import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingCart,
  Smartphone,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/seed';
import { useStore } from '../context/StoreContext';
import type { Invoice, PaymentMethod } from '../types';
import { formatVND } from '../utils/format';
import { ReceiptModal } from './ReceiptModal';

const PAYMENT_METHODS: Array<{ id: PaymentMethod; label: string; icon: React.ReactNode }> = [
  { id: 'cash', label: 'Tiền mặt', icon: <Banknote className="w-3.5 h-3.5" /> },
  { id: 'transfer', label: 'Chuyển khoản', icon: <QrCode className="w-3.5 h-3.5" /> },
  { id: 'card', label: 'Thẻ', icon: <CreditCard className="w-3.5 h-3.5" /> },
  { id: 'ewallet', label: 'Ví điện tử', icon: <Smartphone className="w-3.5 h-3.5" /> },
];

export const PosPage: React.FC = () => {
  const {
    products,
    customers,
    posTabs,
    activePosTabId,
    setActivePosTabId,
    addPosTab,
    closePosTab,
    updateActivePosTab,
    addToPosCart,
    updatePosItemQty,
    removePosItem,
    checkoutActiveTab,
    addCustomer,
    setActiveModule,
    branch,
  } = useStore();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tất cả');
  const [completedInvoice, setCompletedInvoice] = useState<Invoice | null>(null);
  const [showQuickCustomer, setShowQuickCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const activeTab = posTabs.find((t) => t.id === activePosTabId) ?? posTabs[0];

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (!p.isActive) return false;
      if (selectedCategory !== 'Tất cả' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q)
      );
    });
  }, [products, search, selectedCategory]);

  const cartDetails = useMemo(() => {
    if (!activeTab) return { lines: [], subtotal: 0, discountVnd: 0, total: 0 };
    const lines = activeTab.items
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return null;
        const lineTotal = Math.max(0, (product.sellPrice - item.discount) * item.quantity);
        return { ...item, product, lineTotal };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
    const discountVnd =
      activeTab.discountType === 'percent'
        ? Math.round((subtotal * Math.min(100, Math.max(0, activeTab.orderDiscount))) / 100)
        : Math.min(subtotal, Math.max(0, activeTab.orderDiscount));
    const total = Math.max(0, subtotal - discountVnd);

    return { lines, subtotal, discountVnd, total };
  }, [activeTab, products]);

  // Keyboard shortcuts: F3 focus search, F9 checkout
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F3') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (cartDetails.lines.length > 0) {
          const inv = checkoutActiveTab();
          if (inv) setCompletedInvoice(inv);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cartDetails.lines.length, checkoutActiveTab]);

  const handleCheckout = () => {
    const inv = checkoutActiveTab();
    if (inv) {
      setCompletedInvoice(inv);
    }
  };

  const handleQuickAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim() || !newCustPhone.trim()) return;
    const created = addCustomer({
      name: newCustName.trim(),
      phone: newCustPhone.trim(),
      group: 'Khách lẻ',
    });
    updateActivePosTab({ customerId: created.id });
    setNewCustName('');
    setNewCustPhone('');
    setShowQuickCustomer(false);
  };

  const paidAmount =
    activeTab?.paymentMethod === 'cash'
      ? activeTab.customerPaid || cartDetails.total
      : cartDetails.total;
  const changeAmount = Math.max(0, paidAmount - cartDetails.total);

  return (
    <div className="h-screen flex flex-col bg-[#F0F2F5] overflow-hidden">
      {/* POS Top Bar (KiotViet Blue) */}
      <header className="bg-[#0070F4] text-white h-12 px-3 flex items-center justify-between gap-3 shrink-0 shadow-sm">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="relative w-full max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm hàng hóa theo tên, mã SKU, mã vạch (F3)"
              className="w-full h-8.5 pl-9 pr-8 rounded-md bg-white text-slate-800 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-white/40"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Multi-tab Invoices */}
          <div className="hidden md:flex items-center gap-1 ml-2 overflow-x-auto">
            {posTabs.map((tab) => {
              const isActive = tab.id === activeTab?.id;
              return (
                <div
                  key={tab.id}
                  onClick={() => setActivePosTabId(tab.id)}
                  className={`flex items-center gap-1.5 px-3 h-8 rounded-t-md text-xs font-medium cursor-pointer transition select-none ${
                    isActive
                      ? 'bg-[#F0F2F5] text-[#0070F4] font-semibold'
                      : 'bg-white/15 text-white/90 hover:bg-white/25'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.items.length > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                        isActive ? 'bg-[#0070F4] text-white' : 'bg-white/25 text-white'
                      }`}
                    >
                      {tab.items.reduce((s, i) => s + i.quantity, 0)}
                    </span>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      closePosTab(tab.id);
                    }}
                    className="hover:text-rose-500 ml-0.5 cursor-pointer"
                    title="Đóng hóa đơn"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
            <button
              onClick={addPosTab}
              className="w-7 h-7 rounded-md bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
              title="Thêm hóa đơn mới"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden lg:inline text-xs text-white/80">{branch}</span>
          <button
            onClick={() => setActiveModule('overview')}
            className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white text-xs font-medium px-3 h-8 rounded-md transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quản lý</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Product Catalog */}
        <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3">
          {/* Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0">
            {['Tất cả', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#0070F4] text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Product Grid */}
          <div className="flex-1 overflow-y-auto pr-1">
            {filteredProducts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm">
                <ShoppingCart className="w-10 h-10 mb-2 opacity-40" />
                <p>Không tìm thấy hàng hóa phù hợp</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
                {filteredProducts.map((p) => {
                  const outOfStock = p.stock <= 0;
                  const inCart = activeTab?.items.find((i) => i.productId === p.id);
                  return (
                    <button
                      key={p.id}
                      disabled={outOfStock}
                      onClick={() => addToPosCart(p.id)}
                      className={`text-left bg-white rounded-xl border p-3 flex flex-col justify-between transition relative group cursor-pointer ${
                        outOfStock
                          ? 'opacity-50 cursor-not-allowed border-slate-200'
                          : inCart
                          ? 'border-[#0070F4] ring-1 ring-[#0070F4]/30 shadow-xs'
                          : 'border-slate-200 hover:border-[#0070F4]/60 hover:shadow-sm'
                      }`}
                    >
                      {inCart && (
                        <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#0070F4] text-white text-xs font-bold flex items-center justify-center shadow">
                          {inCart.quantity}
                        </span>
                      )}
                      <div>
                        <div className="flex items-center justify-between gap-1 text-[10px] text-slate-400 mb-1">
                          <span className="font-mono">{p.sku}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded font-medium ${
                              p.stock <= 0
                                ? 'bg-rose-100 text-rose-600'
                                : p.stock <= p.minStock
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            Tồn: {p.stock}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 line-clamp-2 leading-snug min-h-[34px]">
                          {p.name}
                        </p>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-baseline justify-between">
                        <span className="text-sm font-bold text-[#0070F4]">
                          {formatVND(p.sellPrice)}
                        </span>
                        <span className="text-[10px] text-slate-400">/{p.unit}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Cart & Checkout Panel */}
        <aside className="w-full lg:w-[410px] xl:w-[440px] bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col shrink-0 h-[52vh] lg:h-auto">
          {/* Customer Bar */}
          <div className="p-3 border-b border-slate-200 flex items-center gap-2">
            <select
              value={activeTab?.customerId ?? ''}
              onChange={(e) =>
                updateActivePosTab({ customerId: e.target.value || null })
              }
              className="flex-1 h-9 px-2.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 bg-slate-50 focus:outline-none focus:border-[#0070F4]"
              aria-label="Chọn khách hàng"
            >
              <option value="">Khách lẻ</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} - {c.phone} ({c.group})
                </option>
              ))}
            </select>
            <button
              onClick={() => setShowQuickCustomer(true)}
              className="h-9 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-[#0070F4] flex items-center gap-1 text-xs font-medium cursor-pointer"
              title="Thêm khách hàng nhanh"
            >
              <UserPlus className="w-4 h-4" />
            </button>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 px-3">
            {cartDetails.lines.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs py-8">
                <ShoppingCart className="w-8 h-8 mb-2 opacity-30" />
                <p>Chưa có sản phẩm nào trong hóa đơn</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Nhấn vào sản phẩm bên trái để thêm nhanh
                </p>
              </div>
            ) : (
              cartDetails.lines.map((line, idx) => (
                <div key={line.productId} className="py-2.5 flex items-center gap-2">
                  <span className="text-[11px] text-slate-400 w-4 shrink-0">{idx + 1}.</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-slate-800 truncate">
                      {line.product.name}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {formatVND(line.product.sellPrice)} / {line.product.unit}
                    </p>
                  </div>

                  {/* Qty Controls */}
                  <div className="flex items-center border border-slate-200 rounded-md overflow-hidden shrink-0">
                    <button
                      onClick={() => updatePosItemQty(line.productId, line.quantity - 1)}
                      className="w-6 h-6 flex items-center justify-center hover:bg-slate-100 text-slate-600 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={line.product.stock}
                      value={line.quantity}
                      onChange={(e) =>
                        updatePosItemQty(line.productId, parseInt(e.target.value, 10) || 1)
                      }
                      className="w-9 h-6 text-center text-xs font-semibold text-slate-800 focus:outline-none"
                    />
                    <button
                      onClick={() => updatePosItemQty(line.productId, line.quantity + 1)}
                      className="w-6 h-6 flex items-center justify-center hover:bg-slate-100 text-slate-600 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="w-20 text-right text-xs font-semibold text-slate-800 shrink-0">
                    {formatVND(line.lineTotal)}
                  </div>

                  <button
                    onClick={() => removePosItem(line.productId)}
                    className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                    title="Xóa"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Summary & Payment */}
          <div className="border-t border-slate-200 bg-slate-50/80 p-3.5 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>
                  Tổng tiền hàng ({cartDetails.lines.reduce((s, l) => s + l.quantity, 0)} sp)
                </span>
                <span className="font-semibold text-slate-800">
                  {formatVND(cartDetails.subtotal)}
                </span>
              </div>

              <div className="flex items-center justify-between text-slate-600">
                <span>Giảm giá</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    value={activeTab?.orderDiscount || ''}
                    onChange={(e) =>
                      updateActivePosTab({ orderDiscount: Number(e.target.value) || 0 })
                    }
                    placeholder="0"
                    className="w-24 h-7 px-2 text-right rounded border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:border-[#0070F4]"
                  />
                  <button
                    onClick={() =>
                      updateActivePosTab({
                        discountType: activeTab?.discountType === 'vnd' ? 'percent' : 'vnd',
                        orderDiscount: 0,
                      })
                    }
                    className="h-7 px-2 rounded border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    {activeTab?.discountType === 'percent' ? '%' : 'VNĐ'}
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center pt-1.5 border-t border-slate-200">
                <span className="font-bold text-slate-800 text-sm">Khách cần trả</span>
                <span className="font-bold text-lg text-[#0070F4]">
                  {formatVND(cartDetails.total)}
                </span>
              </div>
            </div>

            {/* Payment Methods */}
            <div className="grid grid-cols-4 gap-1.5">
              {PAYMENT_METHODS.map((pm) => {
                const selected = activeTab?.paymentMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    onClick={() => updateActivePosTab({ paymentMethod: pm.id })}
                    className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg border text-[11px] font-medium transition cursor-pointer ${
                      selected
                        ? 'border-[#0070F4] bg-blue-50 text-[#0070F4]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {pm.icon}
                    <span className="mt-0.5 truncate">{pm.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Cash input & quick denominations */}
            {activeTab?.paymentMethod === 'cash' && cartDetails.total > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Khách thanh toán</span>
                  <input
                    type="number"
                    min={0}
                    value={activeTab.customerPaid || ''}
                    placeholder={String(cartDetails.total)}
                    onChange={(e) =>
                      updateActivePosTab({ customerPaid: Number(e.target.value) || 0 })
                    }
                    className="w-32 h-7 px-2 text-right rounded border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-[#0070F4]"
                  />
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {[
                    { label: 'Vừa đủ', val: cartDetails.total },
                    { label: '100k', val: 100000 },
                    { label: '200k', val: 200000 },
                    { label: '500k', val: 500000 },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      onClick={() => updateActivePosTab({ customerPaid: btn.val })}
                      className="px-2 py-0.5 rounded bg-white border border-slate-200 hover:border-[#0070F4] text-[11px] font-medium text-slate-600 cursor-pointer"
                    >
                      {btn.label}
                    </button>
                  ))}
                  {changeAmount > 0 && (
                    <span className="ml-auto text-[11px] font-semibold text-emerald-600">
                      Tiền thừa: {formatVND(changeAmount)}
                    </span>
                  )}
                </div>
              </div>
            )}

            {activeTab?.paymentMethod === 'transfer' && cartDetails.total > 0 && (
              <div className="bg-white border border-blue-100 rounded-lg p-2 flex items-center gap-2.5 text-xs">
                <div className="w-10 h-10 rounded bg-blue-50 text-[#0070F4] flex items-center justify-center shrink-0">
                  <QrCode className="w-6 h-6" />
                </div>
                <div className="text-[11px] text-slate-600">
                  <p className="font-semibold text-slate-800">VietQR • KiotCường</p>
                  <p>Số tiền: {formatVND(cartDetails.total)}</p>
                </div>
              </div>
            )}

            <button
              disabled={cartDetails.lines.length === 0}
              onClick={handleCheckout}
              className="w-full h-11 rounded-xl bg-[#00B14F] hover:bg-[#009944] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm tracking-wide shadow-sm transition cursor-pointer"
            >
              THANH TOÁN (F9)
            </button>
          </div>
        </aside>
      </div>

      {/* Quick Add Customer Modal */}
      {showQuickCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleQuickAddCustomer}
            className="bg-white rounded-xl shadow-xl w-full max-w-sm p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-sm">Thêm khách hàng nhanh</h3>
              <button
                type="button"
                onClick={() => setShowQuickCustomer(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Tên khách hàng *
                </label>
                <input
                  required
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="VD: Nguyễn Minh Tuấn"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0070F4]"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Số điện thoại *
                </label>
                <input
                  required
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  placeholder="VD: 0912345678"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0070F4]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowQuickCustomer(false)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0070F4] hover:bg-[#0056C1] text-white cursor-pointer"
              >
                Lưu khách hàng
              </button>
            </div>
          </form>
        </div>
      )}

      <ReceiptModal
        invoice={completedInvoice}
        onClose={() => setCompletedInvoice(null)}
      />
    </div>
  );
};
