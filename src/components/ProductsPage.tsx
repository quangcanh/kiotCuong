import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  PackagePlus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/seed';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { exportCSV, formatVND } from '../utils/format';

export const ProductsPage: React.FC = () => {
  const { products, addProduct, updateProduct, deleteProduct, adjustStock } = useStore();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Tất cả');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);

  const [formState, setFormState] = useState({
    sku: '',
    barcode: '',
    name: '',
    category: CATEGORIES[0],
    unit: 'Cái',
    costPrice: 0,
    sellPrice: 0,
    stock: 0,
    minStock: 5,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'Tất cả' && p.category !== categoryFilter) return false;
      if (stockFilter === 'low' && !(p.stock > 0 && p.stock <= p.minStock)) return false;
      if (stockFilter === 'out' && p.stock > 0) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q)
      );
    });
  }, [products, search, categoryFilter, stockFilter]);

  const openCreateModal = () => {
    setEditingProduct(null);
    const nextNum = products.length + 1;
    setFormState({
      sku: `SP${String(nextNum).padStart(4, '0')}`,
      barcode: `893${String(Date.now()).slice(-10)}`,
      name: '',
      category: CATEGORIES[0],
      unit: 'Cái',
      costPrice: 50000,
      sellPrice: 75000,
      stock: 10,
      minStock: 5,
    });
    setShowFormModal(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setFormState({
      sku: p.sku,
      barcode: p.barcode,
      name: p.name,
      category: p.category,
      unit: p.unit,
      costPrice: p.costPrice,
      sellPrice: p.sellPrice,
      stock: p.stock,
      minStock: p.minStock,
    });
    setShowFormModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim()) return;
    if (editingProduct) {
      updateProduct(editingProduct.id, { ...formState });
    } else {
      addProduct({ ...formState, isActive: true });
    }
    setShowFormModal(false);
  };

  const handleExport = () => {
    exportCSV(
      'danh-sach-hang-hoa.csv',
      filtered.map((p) => ({
        'Mã hàng': p.sku,
        'Mã vạch': p.barcode,
        'Tên hàng': p.name,
        'Nhóm hàng': p.category,
        'ĐVT': p.unit,
        'Giá vốn': p.costPrice,
        'Giá bán': p.sellPrice,
        'Tồn kho': p.stock,
      }))
    );
  };

  return (
    <div className="flex flex-col lg:flex-row gap-5">
      {/* Left KiotViet Filter Sidebar */}
      <aside className="w-full lg:w-60 shrink-0 space-y-4">
        <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 mb-3">
            Nhóm hàng
          </h3>
          <div className="space-y-1">
            {['Tất cả', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-blue-50 text-[#0070F4] font-semibold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 mb-3">
            Tồn kho
          </h3>
          <div className="space-y-1.5 text-xs">
            {[
              { id: 'all', label: 'Tất cả hàng hóa' },
              { id: 'low', label: 'Dưới định mức tồn' },
              { id: 'out', label: 'Hết hàng trong kho' },
            ].map((opt) => (
              <label key={opt.id} className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="radio"
                  name="stockFilter"
                  checked={stockFilter === opt.id}
                  onChange={() => setStockFilter(opt.id as 'all' | 'low' | 'out')}
                  className="accent-[#0070F4]"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Theo mã hàng, tên hàng, mã vạch..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-slate-200 text-xs focus:outline-none focus:border-[#0070F4]"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất file</span>
            </button>
            <button
              onClick={openCreateModal}
              className="flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#00B14F] hover:bg-[#009944] text-white text-xs font-semibold shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm mới</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#EAF2FE] text-slate-700 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Mã hàng</th>
                  <th className="py-3 px-4">Tên hàng</th>
                  <th className="py-3 px-4">Nhóm hàng</th>
                  <th className="py-3 px-4 text-right">Giá bán</th>
                  <th className="py-3 px-4 text-right">Giá vốn</th>
                  <th className="py-3 px-4 text-center">Tồn kho</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      Không có hàng hóa nào phù hợp với bộ lọc
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const isLow = p.stock > 0 && p.stock <= p.minStock;
                    const isOut = p.stock <= 0;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 font-mono text-[#0070F4] font-medium">
                          {p.sku}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-800">{p.name}</div>
                          <div className="text-[11px] text-slate-400">
                            ĐVT: {p.unit} • {p.barcode}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600">{p.category}</td>
                        <td className="py-3 px-4 text-right font-semibold text-slate-800">
                          {formatVND(p.sellPrice)}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-500">
                          {formatVND(p.costPrice)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              isOut
                                ? 'bg-rose-100 text-rose-700'
                                : isLow
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {p.stock} {p.unit}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => adjustStock(p.id, 10, 'Nhập nhanh +10')}
                              className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-[#0070F4] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                              title="Nhập thêm 10"
                            >
                              <PackagePlus className="w-3 h-3" />
                              +10
                            </button>
                            <button
                              onClick={() => openEditModal(p)}
                              className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-[#0070F4] cursor-pointer"
                              title="Sửa"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm(`Xóa hàng hóa "${p.name}"?`)) {
                                  deleteProduct(p.id);
                                }
                              }}
                              className="p-1.5 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Xóa"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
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
      </div>

      {/* Add / Edit Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-sm">
                {editingProduct ? `Cập nhật hàng hóa ${editingProduct.sku}` : 'Thêm hàng hóa mới'}
              </h3>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Mã hàng (SKU)</label>
                <input
                  required
                  value={formState.sku}
                  onChange={(e) => setFormState({ ...formState, sku: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0070F4]"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Mã vạch</label>
                <input
                  value={formState.barcode}
                  onChange={(e) => setFormState({ ...formState, barcode: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0070F4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Tên hàng hóa *</label>
                <input
                  required
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="Nhập tên sản phẩm..."
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0070F4]"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Nhóm hàng</label>
                <select
                  value={formState.category}
                  onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0070F4]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Đơn vị tính</label>
                <input
                  required
                  value={formState.unit}
                  onChange={(e) => setFormState({ ...formState, unit: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0070F4]"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Giá vốn (VNĐ)</label>
                <input
                  type="number"
                  min={0}
                  value={formState.costPrice}
                  onChange={(e) =>
                    setFormState({ ...formState, costPrice: Number(e.target.value) || 0 })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0070F4]"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Giá bán (VNĐ)</label>
                <input
                  type="number"
                  min={0}
                  value={formState.sellPrice}
                  onChange={(e) =>
                    setFormState({ ...formState, sellPrice: Number(e.target.value) || 0 })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0070F4]"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Tồn kho hiện tại</label>
                <input
                  type="number"
                  min={0}
                  value={formState.stock}
                  onChange={(e) =>
                    setFormState({ ...formState, stock: Number(e.target.value) || 0 })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0070F4]"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Định mức tồn ít nhất</label>
                <input
                  type="number"
                  min={0}
                  value={formState.minStock}
                  onChange={(e) =>
                    setFormState({ ...formState, minStock: Number(e.target.value) || 0 })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0070F4]"
                />
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200/70 cursor-pointer"
              >
                Bỏ qua
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#00B14F] hover:bg-[#009944] text-white cursor-pointer"
              >
                Lưu hàng hóa
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
