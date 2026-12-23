import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, UserCheck, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Customer } from '../types';
import { formatVND } from '../utils/format';

const GROUPS: Customer['group'][] = [
  'Khách lẻ',
  'Khách thân thiết',
  'Khách VIP',
  'Đại lý',
];

export const CustomersPage: React.FC = () => {
  const { customers, addCustomer, updateCustomer } = useStore();
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('Tất cả');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);

  const [form, setForm] = useState<{
    name: string;
    phone: string;
    email: string;
    address: string;
    group: Customer['group'];
  }>({
    name: '',
    phone: '',
    email: '',
    address: '',
    group: 'Khách thân thiết',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (groupFilter !== 'Tất cả' && c.group !== groupFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.code.toLowerCase().includes(q)
      );
    });
  }, [customers, search, groupFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      phone: '',
      email: '',
      address: '',
      group: 'Khách thân thiết',
    });
    setShowModal(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm({
      name: c.name,
      phone: c.phone,
      email: c.email ?? '',
      address: c.address ?? '',
      group: c.group,
    });
    setShowModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    if (editing) {
      updateCustomer(editing.id, form);
    } else {
      addCustomer(form);
    }
    setShowModal(false);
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
              placeholder="Tìm mã KH, tên khách hàng, số điện thoại..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-slate-200 text-xs focus:outline-none focus:border-[#0070F4]"
            />
          </div>

          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none focus:border-[#0070F4]"
          >
            <option value="Tất cả">Tất cả nhóm khách</option>
            {GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={openCreate}
          className="flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#00B14F] hover:bg-[#009944] text-white text-xs font-semibold shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Khách hàng mới</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#EAF2FE] text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Mã KH</th>
                <th className="py-3 px-4">Tên khách hàng</th>
                <th className="py-3 px-4">Điện thoại</th>
                <th className="py-3 px-4">Nhóm khách</th>
                <th className="py-3 px-4 text-right">Tổng mua</th>
                <th className="py-3 px-4 text-center">Điểm tích lũy</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Không tìm thấy khách hàng nào
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-mono font-medium text-[#0070F4]">
                      {c.code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                        {c.name}
                      </div>
                      {c.address && (
                        <div className="text-[11px] text-slate-400 truncate max-w-xs">
                          {c.address}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{c.phone}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          c.group === 'Khách VIP'
                            ? 'bg-purple-100 text-purple-700'
                            : c.group === 'Đại lý'
                            ? 'bg-blue-100 text-[#0070F4]'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {c.group}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-800">
                      {formatVND(c.totalSpent)}
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-amber-600">
                      {c.points} điểm
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => openEdit(c)}
                        className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-[#0070F4] cursor-pointer"
                        title="Chỉnh sửa"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-sm">
                {editing ? `Cập nhật ${editing.code}` : 'Thêm khách hàng mới'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Tên khách hàng *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0070F4]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Số điện thoại *
                  </label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0070F4]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Nhóm khách hàng
                  </label>
                  <select
                    value={form.group}
                    onChange={(e) =>
                      setForm({ ...form, group: e.target.value as Customer['group'] })
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0070F4]"
                  >
                    {GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0070F4]"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Địa chỉ</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0070F4]"
                />
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200/70 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#00B14F] hover:bg-[#009944] text-white cursor-pointer"
              >
                Lưu khách hàng
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
