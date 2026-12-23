import React, { useMemo, useState } from 'react';
import { Download, Eye, RotateCcw, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Invoice, InvoiceStatus, PaymentMethod } from '../types';
import { exportCSV, formatDateTime, formatVND } from '../utils/format';
import { ReceiptModal } from './ReceiptModal';

const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  cash: 'Tiền mặt',
  transfer: 'Chuyển khoản',
  card: 'Thẻ ngân hàng',
  ewallet: 'Ví điện tử',
};

const STATUS_BADGE: Record<InvoiceStatus, { label: string; cls: string }> = {
  completed: { label: 'Hoàn thành', cls: 'bg-emerald-50 text-emerald-700' },
  returned: { label: 'Đã trả hàng', cls: 'bg-amber-100 text-amber-700' },
  cancelled: { label: 'Đã hủy', cls: 'bg-rose-100 text-rose-700' },
};

export const TransactionsPage: React.FC = () => {
  const { invoices, returnInvoice } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.code.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        (inv.customerPhone && inv.customerPhone.includes(q))
      );
    });
  }, [invoices, search, statusFilter]);

  const totalCompleted = useMemo(
    () =>
      filtered
        .filter((i) => i.status === 'completed')
        .reduce((s, i) => s + i.total, 0),
    [filtered]
  );

  const handleExport = () => {
    exportCSV(
      'danh-sach-hoa-don.csv',
      filtered.map((i) => ({
        'Mã hóa đơn': i.code,
        'Thời gian': formatDateTime(i.createdAt),
        'Khách hàng': i.customerName,
        'Số lượng SP': i.items.reduce((s, it) => s + it.quantity, 0),
        'Tổng tiền': i.total,
        'Phương thức': PAYMENT_LABEL[i.paymentMethod],
        'Trạng thái': STATUS_BADGE[i.status].label,
      }))
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã hóa đơn, tên hoặc SĐT khách..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-slate-200 text-xs focus:outline-none focus:border-[#0070F4]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | InvoiceStatus)}
            className="h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none focus:border-[#0070F4]"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="completed">Hoàn thành</option>
            <option value="returned">Đã trả hàng</option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-xs text-slate-600 hidden sm:block">
            Tổng thực thu:{' '}
            <span className="font-bold text-[#0070F4]">{formatVND(totalCompleted)}</span>
          </div>
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất file</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#EAF2FE] text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Mã hóa đơn</th>
                <th className="py-3 px-4">Thời gian</th>
                <th className="py-3 px-4">Khách hàng</th>
                <th className="py-3 px-4">Thanh toán</th>
                <th className="py-3 px-4 text-right">Tổng cộng</th>
                <th className="py-3 px-4 text-center">Trạng thái</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Chưa có giao dịch nào phù hợp
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => {
                  const badge = STATUS_BADGE[inv.status];
                  return (
                    <tr
                      key={inv.id}
                      onClick={() => setSelectedInvoice(inv)}
                      className="hover:bg-slate-50/80 transition cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-[#0070F4]">
                        {inv.code}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {formatDateTime(inv.createdAt)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800">{inv.customerName}</div>
                        {inv.customerPhone && (
                          <div className="text-[11px] text-slate-400">{inv.customerPhone}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {PAYMENT_LABEL[inv.paymentMethod]}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-800">
                        {formatVND(inv.total)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td
                        className="py-3 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setSelectedInvoice(inv)}
                            className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-[#0070F4] cursor-pointer"
                            title="Xem & In hóa đơn"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {inv.status === 'completed' && (
                            <button
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Xác nhận trả hàng cho hóa đơn ${inv.code}? Tồn kho sẽ được hoàn lại.`
                                  )
                                ) {
                                  returnInvoice(inv.id);
                                }
                              }}
                              className="p-1.5 rounded hover:bg-amber-50 text-slate-400 hover:text-amber-600 cursor-pointer"
                              title="Trả hàng"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ReceiptModal
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />
    </div>
  );
};
