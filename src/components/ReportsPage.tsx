import React, { useMemo } from 'react';
import { Download } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { PaymentMethod } from '../types';
import { exportCSV, formatVND } from '../utils/format';

const PAYMENT_NAMES: Record<PaymentMethod, string> = {
  cash: 'Tiền mặt',
  transfer: 'Chuyển khoản',
  card: 'Thẻ ngân hàng',
  ewallet: 'Ví điện tử',
};

export const ReportsPage: React.FC = () => {
  const { invoices, products } = useStore();

  const summary = useMemo(() => {
    const completed = invoices.filter((i) => i.status === 'completed');
    const revenue = completed.reduce((s, i) => s + i.total, 0);
    const cost = completed.reduce(
      (s, i) => s + i.items.reduce((ss, it) => ss + it.costPrice * it.quantity, 0),
      0
    );
    const profit = revenue - cost;
    const avgOrder = completed.length > 0 ? revenue / completed.length : 0;

    // By category
    const catMap = new Map<string, { revenue: number; profit: number; qty: number }>();
    for (const inv of completed) {
      for (const it of inv.items) {
        const prod = products.find((p) => p.id === it.productId);
        const cat = prod?.category ?? 'Khác';
        const cur = catMap.get(cat) ?? { revenue: 0, profit: 0, qty: 0 };
        cur.revenue += it.total;
        cur.profit += it.total - it.costPrice * it.quantity;
        cur.qty += it.quantity;
        catMap.set(cat, cur);
      }
    }
    const byCategory = Array.from(catMap.entries())
      .map(([category, val]) => ({ category, ...val }))
      .sort((a, b) => b.revenue - a.revenue);

    // By payment method
    const pmMap = new Map<PaymentMethod, { count: number; amount: number }>();
    for (const inv of completed) {
      const cur = pmMap.get(inv.paymentMethod) ?? { count: 0, amount: 0 };
      cur.count += 1;
      cur.amount += inv.total;
      pmMap.set(inv.paymentMethod, cur);
    }
    const byPayment = Array.from(pmMap.entries()).map(([method, val]) => ({
      method,
      label: PAYMENT_NAMES[method],
      ...val,
    }));

    return {
      orderCount: completed.length,
      revenue,
      cost,
      profit,
      avgOrder,
      byCategory,
      byPayment,
    };
  }, [invoices, products]);

  const handleExport = () => {
    exportCSV(
      'bao-cao-doanh-thu-nhom-hang.csv',
      summary.byCategory.map((c) => ({
        'Nhóm hàng': c.category,
        'Số lượng bán': c.qty,
        'Doanh thu': c.revenue,
        'Lợi nhuận gộp': c.profit,
      }))
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-800">Báo cáo tài chính & bán hàng</h2>
          <p className="text-xs text-slate-500">
            Tổng hợp doanh thu, giá vốn và lợi nhuận gộp theo dữ liệu thực tế
          </p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Xuất báo cáo CSV</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs">
          <p className="text-xs text-slate-500">Tổng doanh thu thuần</p>
          <p className="text-xl font-bold text-[#0070F4] mt-1">{formatVND(summary.revenue)}</p>
          <p className="text-[11px] text-slate-400 mt-1">{summary.orderCount} đơn hoàn thành</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs">
          <p className="text-xs text-slate-500">Tổng giá vốn hàng bán</p>
          <p className="text-xl font-bold text-slate-800 mt-1">{formatVND(summary.cost)}</p>
          <p className="text-[11px] text-slate-400 mt-1">Chi phí nhập hàng</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs">
          <p className="text-xs text-slate-500">Lợi nhuận gộp</p>
          <p className="text-xl font-bold text-[#00B14F] mt-1">{formatVND(summary.profit)}</p>
          <p className="text-[11px] text-slate-400 mt-1">
            Tỷ suất:{' '}
            {summary.revenue > 0 ? Math.round((summary.profit / summary.revenue) * 100) : 0}%
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs">
          <p className="text-xs text-slate-500">Giá trị trung bình / đơn</p>
          <p className="text-xl font-bold text-slate-800 mt-1">{formatVND(summary.avgOrder)}</p>
          <p className="text-[11px] text-slate-400 mt-1">AOV (Average Order Value)</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Revenue by Category */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-4">
            Doanh thu & Lợi nhuận theo nhóm hàng
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Nhóm hàng</th>
                  <th className="py-2.5 px-3 text-center">SL bán</th>
                  <th className="py-2.5 px-3 text-right">Doanh thu</th>
                  <th className="py-2.5 px-3 text-right">Lợi nhuận gộp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.byCategory.map((row) => (
                  <tr key={row.category} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-medium text-slate-800">{row.category}</td>
                    <td className="py-2.5 px-3 text-center text-slate-600">{row.qty}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#0070F4]">
                      {formatVND(row.revenue)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#00B14F]">
                      {formatVND(row.profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Payment Method Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-4">
            Theo hình thức thanh toán
          </h3>
          <div className="space-y-3.5">
            {summary.byPayment.map((pm) => {
              const pct =
                summary.revenue > 0 ? Math.round((pm.amount / summary.revenue) * 100) : 0;
              return (
                <div key={pm.method} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      {pm.label} ({pm.count} đơn)
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatVND(pm.amount)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full bg-[#0070F4] rounded-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
