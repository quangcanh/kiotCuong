import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Building2,
  Eye,
  Package,
  Receipt,
  RotateCcw,
  ShoppingCart,
  Store,
  Users,
} from 'lucide-react';
import { BRANCHES } from '../data/seed';
import { useStore } from '../context/StoreContext';
import type { ActiveModule } from '../types';

const NAV_ITEMS: Array<{ id: ActiveModule; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Tổng quan', icon: <Eye className="w-4 h-4" /> },
  { id: 'products', label: 'Hàng hóa', icon: <Package className="w-4 h-4" /> },
  { id: 'transactions', label: 'Giao dịch', icon: <Receipt className="w-4 h-4" /> },
  { id: 'customers', label: 'Khách hàng', icon: <Users className="w-4 h-4" /> },
  { id: 'reports', label: 'Báo cáo', icon: <BarChart3 className="w-4 h-4" /> },
];

export const Navbar: React.FC = () => {
  const {
    activeModule,
    setActiveModule,
    branch,
    setBranch,
    products,
    resetDemoData,
  } = useStore();
  const [showNotif, setShowNotif] = useState(false);

  const lowStockProducts = products.filter((p) => p.stock <= p.minStock);

  return (
    <header className="sticky top-0 z-30 shadow-sm">
      {/* Top white utility bar */}
      <div className="bg-white border-b border-slate-200 px-4 lg:px-6 h-12 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveModule('overview')}
            className="flex items-center gap-2 text-left group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[#0070F4] flex items-center justify-center text-white shadow-sm">
              <Store className="w-4.5 h-4.5" />
            </div>
            <div className="leading-tight">
              <span className="font-bold text-lg tracking-tight text-[#0070F4]">Kiot</span>
              <span className="font-bold text-lg tracking-tight text-[#00B14F]">Cường</span>
            </div>
          </button>

          <div className="hidden md:flex items-center gap-1.5 ml-4 pl-4 border-l border-slate-200 text-xs text-slate-600">
            <Building2 className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="bg-transparent font-medium text-slate-700 focus:outline-none cursor-pointer"
              aria-label="Chọn chi nhánh"
            >
              {BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Low stock notification */}
          <div className="relative">
            <button
              onClick={() => setShowNotif((v) => !v)}
              className="relative p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              title="Thông báo tồn kho"
            >
              <Bell className="w-4.5 h-4.5" />
              {lowStockProducts.length > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {lowStockProducts.length}
                </span>
              )}
            </button>

            {showNotif && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowNotif(false)}
                />
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      Cảnh báo tồn kho ({lowStockProducts.length})
                    </span>
                    <button
                      onClick={() => {
                        setShowNotif(false);
                        setActiveModule('products');
                      }}
                      className="text-xs text-[#0070F4] hover:underline cursor-pointer"
                    >
                      Xem tất cả
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                    {lowStockProducts.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500">
                        Tất cả hàng hóa đều đủ tồn kho
                      </div>
                    ) : (
                      lowStockProducts.map((p) => (
                        <div key={p.id} className="px-4 py-2.5 flex items-start gap-2.5 hover:bg-slate-50">
                          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-slate-800 truncate">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Mã: {p.sku} • Còn{' '}
                              <span className="font-semibold text-amber-600">
                                {p.stock} {p.unit}
                              </span>{' '}
                              (Định mức: {p.minStock})
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            onClick={() => {
              if (window.confirm('Khôi phục dữ liệu mẫu ban đầu?')) {
                resetDemoData();
              }
            }}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            title="Khôi phục dữ liệu mẫu"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Dữ liệu mẫu</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="w-7 h-7 rounded-full bg-[#0070F4]/10 text-[#0070F4] font-semibold text-xs flex items-center justify-center">
              CA
            </div>
            <span className="text-xs font-medium text-slate-700 hidden md:inline">
              Cường Admin
            </span>
          </div>
        </div>
      </div>

      {/* Main KiotViet Blue Navigation Bar */}
      <nav className="bg-[#0070F4] text-white px-4 lg:px-6 h-11 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {NAV_ITEMS.map((item) => {
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveModule(item.id)}
                className={`flex items-center gap-1.5 px-3.5 h-9 rounded-md text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? 'bg-[#0056C1] text-white shadow-inner'
                    : 'text-white/90 hover:bg-white/15 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          onClick={() => setActiveModule('pos')}
          className="flex items-center gap-1.5 bg-[#00B14F] hover:bg-[#009944] active:scale-[0.98] text-white font-semibold text-sm px-4 h-8.5 rounded-md shadow-sm transition shrink-0 cursor-pointer"
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Bán hàng</span>
        </button>
      </nav>
    </header>
  );
};
