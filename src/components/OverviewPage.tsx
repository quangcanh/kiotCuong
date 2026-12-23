import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  DollarSign,
  Package,
  RotateCcw,
  ShoppingBag,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatTimeAgo, formatVND, isSameDay } from '../utils/format';

export const OverviewPage: React.FC = () => {
  const { invoices, products, activities, setActiveModule } = useStore();
  const [topMode, setTopMode] = useState<'revenue' | 'quantity'>('revenue');

  // Today's metrics
  const todayStats = useMemo(() => {
    const todayInvoices = invoices.filter((inv) => isSameDay(inv.createdAt));
    const completedToday = todayInvoices.filter((i) => i.status === 'completed');
    const returnedToday = todayInvoices.filter((i) => i.status === 'returned');

    const revenue = completedToday.reduce((sum, i) => sum + i.total, 0);
    const returnTotal = returnedToday.reduce((sum, i) => sum + i.total, 0);
    const costTotal = completedToday.reduce(
      (sum, i) => sum + i.items.reduce((s, it) => s + it.costPrice * it.quantity, 0),
      0
    );
    const profit = revenue - costTotal;

    // Yesterday for comparison
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayRevenue = invoices
      .filter((i) => i.status === 'completed' && isSameDay(i.createdAt, yesterday))
      .reduce((sum, i) => sum + i.total, 0);

    const growth =
      yesterdayRevenue > 0
        ? Math.round(((revenue - yesterdayRevenue) / yesterdayRevenue) * 100)
        : 100;

    return {
      count: completedToday.length,
      revenue,
      returnCount: returnedToday.length,
      returnTotal,
      profit,
      growth,
    };
  }, [invoices]);

  // Last 7 days revenue chart
  const chartData = useMemo(() => {
    const days: Array<{ label: string; fullDate: string; revenue: number; count: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayInvoices = invoices.filter(
        (inv) => inv.status === 'completed' && isSameDay(inv.createdAt, d)
      );
      const revenue = dayInvoices.reduce((s, inv) => s + inv.total, 0);
      days.push({
        label: i === 0 ? 'Hôm nay' : d.toLocaleDateString('vi-VN', { weekday: 'short' }),
        fullDate: d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
        revenue,
        count: dayInvoices.length,
      });
    }
    const maxRev = Math.max(...days.map((d) => d.revenue), 1);
    return { days, maxRev };
  }, [invoices]);

  // Top selling products across all completed invoices
  const topProducts = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; sku: string; qty: number; revenue: number }
    >();
    for (const inv of invoices) {
      if (inv.status !== 'completed') continue;
      for (const item of inv.items) {
        const cur = map.get(item.productId) ?? {
          id: item.productId,
          name: item.name,
          sku: item.sku,
          qty: 0,
          revenue: 0,
        };
        cur.qty += item.quantity;
        cur.revenue += item.total;
        map.set(item.productId, cur);
      }
    }
    const arr = Array.from(map.values());
    arr.sort((a, b) => (topMode === 'revenue' ? b.revenue - a.revenue : b.qty - a.qty));
    return arr.slice(0, 5);
  }, [invoices, topMode]);

  const lowStockList = useMemo(
    () => products.filter((p) => p.stock <= p.minStock).slice(0, 5),
    [products]
  );

  return (
    <div className="space-y-5">
      {/* Today's Result Banner */}
      <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
            Kết quả bán hàng hôm nay
          </h2>
          <button
            onClick={() => setActiveModule('pos')}
            className="text-xs font-semibold text-[#0070F4] hover:underline cursor-pointer"
          >
            + Tạo đơn bán hàng mới
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Revenue */}
          <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-blue-50/60 border border-blue-100">
            <div className="w-10 h-10 rounded-full bg-[#0070F4] text-white flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">
                {todayStats.count} Hóa đơn hôm nay
              </p>
              <p className="text-xl font-bold text-[#0070F4] mt-0.5">
                {formatVND(todayStats.revenue)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Doanh thu thuần</p>
            </div>
          </div>

          {/* Profit */}
          <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-100">
            <div className="w-10 h-10 rounded-full bg-[#00B14F] text-white flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Lợi nhuận gộp</p>
              <p className="text-xl font-bold text-[#00B14F] mt-0.5">
                {formatVND(todayStats.profit)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Biên lãi:{' '}
                {todayStats.revenue > 0
                  ? Math.round((todayStats.profit / todayStats.revenue) * 100)
                  : 0}
                %
              </p>
            </div>
          </div>

          {/* Returns */}
          <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-amber-50/60 border border-amber-100">
            <div className="w-10 h-10 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">
                {todayStats.returnCount} Phiếu trả hàng
              </p>
              <p className="text-xl font-bold text-amber-600 mt-0.5">
                {formatVND(todayStats.returnTotal)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Khách trả lại hôm nay</p>
            </div>
          </div>

          {/* Comparison */}
          <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-white ${
                todayStats.growth >= 0 ? 'bg-teal-500' : 'bg-rose-500'
              }`}
            >
              {todayStats.growth >= 0 ? (
                <ArrowUpRight className="w-5 h-5" />
              ) : (
                <ArrowDownRight className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">So với hôm qua</p>
              <p
                className={`text-xl font-bold mt-0.5 ${
                  todayStats.growth >= 0 ? 'text-teal-600' : 'text-rose-600'
                }`}
              >
                {todayStats.growth >= 0 ? `+${todayStats.growth}%` : `${todayStats.growth}%`}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Tốc độ tăng trưởng ngày</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-5">
          {/* 7-Day Revenue Bar Chart */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-700">
                  Doanh thu thuần 7 ngày gần nhất
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tổng doanh thu 7 ngày:{' '}
                  <span className="font-semibold text-slate-700">
                    {formatVND(chartData.days.reduce((s, d) => s + d.revenue, 0))}
                  </span>
                </p>
              </div>
              <button
                onClick={() => setActiveModule('reports')}
                className="text-xs font-medium text-[#0070F4] hover:underline cursor-pointer"
              >
                Chi tiết báo cáo →
              </button>
            </div>

            <div className="h-56 flex items-end justify-between gap-2 sm:gap-4 pt-6 border-b border-slate-200 pb-2">
              {chartData.days.map((d, idx) => {
                const heightPct = Math.max(4, Math.round((d.revenue / chartData.maxRev) * 100));
                const isToday = idx === chartData.days.length - 1;
                return (
                  <div
                    key={d.fullDate}
                    className="flex-1 flex flex-col items-center h-full justify-end group relative"
                  >
                    {/* Tooltip on hover */}
                    <div className="opacity-0 group-hover:opacity-100 transition pointer-events-none absolute -top-2 bg-slate-800 text-white text-[11px] rounded-md px-2 py-1 whitespace-nowrap z-10 shadow-md">
                      <div className="font-semibold">{formatVND(d.revenue)}</div>
                      <div className="text-slate-300 text-[10px]">
                        {d.count} hóa đơn • {d.fullDate}
                      </div>
                    </div>

                    <div className="w-full max-w-[44px] flex-1 flex items-end justify-center">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t-md transition-all duration-300 ${
                          isToday
                            ? 'bg-[#00B14F] hover:bg-[#009944]'
                            : 'bg-[#0070F4]/80 hover:bg-[#0070F4]'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-2 sm:gap-4 pt-2">
              {chartData.days.map((d, idx) => (
                <div key={d.fullDate} className="flex-1 text-center">
                  <div
                    className={`text-xs font-medium ${
                      idx === chartData.days.length - 1 ? 'text-[#00B14F] font-bold' : 'text-slate-600'
                    }`}
                  >
                    {d.label}
                  </div>
                  <div className="text-[10px] text-slate-400">{d.fullDate}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Selling Products */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="text-sm font-bold uppercase tracking-wide text-slate-700">
                Top hàng hóa bán chạy
              </h3>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
                <button
                  onClick={() => setTopMode('revenue')}
                  className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
                    topMode === 'revenue'
                      ? 'bg-white text-[#0070F4] shadow-xs'
                      : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  Theo doanh thu
                </button>
                <button
                  onClick={() => setTopMode('quantity')}
                  className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
                    topMode === 'quantity'
                      ? 'bg-white text-[#0070F4] shadow-xs'
                      : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  Theo số lượng
                </button>
              </div>
            </div>

            <div className="space-y-3.5">
              {topProducts.map((item, idx) => {
                const maxVal =
                  topMode === 'revenue' ? topProducts[0]?.revenue || 1 : topProducts[0]?.qty || 1;
                const val = topMode === 'revenue' ? item.revenue : item.qty;
                const pct = Math.max(8, Math.round((val / maxVal) * 100));
                return (
                  <div key={item.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-bold text-[11px] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-medium text-slate-800 truncate">{item.name}</span>
                        <span className="text-[11px] text-slate-400 shrink-0">({item.sku})</span>
                      </div>
                      <span className="font-semibold text-[#0070F4] shrink-0 ml-2">
                        {topMode === 'revenue' ? formatVND(item.revenue) : `${item.qty} sp`}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full bg-[#0070F4] rounded-full transition-all duration-300"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Activity Feed & Low Stock */}
        <div className="space-y-5">
          {/* Low stock alert card */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Sắp hết hàng ({lowStockList.length})
              </h3>
              <button
                onClick={() => setActiveModule('products')}
                className="text-xs text-[#0070F4] hover:underline cursor-pointer"
              >
                Nhập kho
              </button>
            </div>
            {lowStockList.length === 0 ? (
              <p className="text-xs text-slate-500 py-3 text-center">
                Kho hàng đang ở mức an toàn.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {lowStockList.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-800 truncate">{p.name}</p>
                      <p className="text-[11px] text-slate-400">{p.sku}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-700 shrink-0">
                      Còn {p.stock} {p.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activities */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-700 mb-3">
              Hoạt động gần đây
            </h3>
            <div className="space-y-3.5 max-h-[380px] overflow-y-auto pr-1">
              {activities.slice(0, 10).map((act) => (
                <div key={act.id} className="flex items-start gap-3">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      act.type === 'sale'
                        ? 'bg-emerald-100 text-[#00B14F]'
                        : act.type === 'return'
                        ? 'bg-rose-100 text-rose-600'
                        : act.type === 'customer'
                        ? 'bg-purple-100 text-purple-600'
                        : 'bg-blue-100 text-[#0070F4]'
                    }`}
                  >
                    {act.type === 'sale' ? (
                      <ShoppingBag className="w-3.5 h-3.5" />
                    ) : act.type === 'return' ? (
                      <RotateCcw className="w-3.5 h-3.5" />
                    ) : act.type === 'customer' ? (
                      <UserPlus className="w-3.5 h-3.5" />
                    ) : (
                      <Package className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="text-slate-700 leading-snug">
                      <span className="font-semibold text-slate-900">{act.actor}</span> vừa{' '}
                      <span className="font-medium">{act.action}</span>
                      {act.amount !== undefined && (
                        <>
                          {' '}
                          trị giá{' '}
                          <span className="font-semibold text-[#0070F4]">
                            {formatVND(act.amount)}
                          </span>
                        </>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">{act.detail}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{formatTimeAgo(act.time)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
