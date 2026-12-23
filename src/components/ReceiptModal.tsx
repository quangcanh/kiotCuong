import React from 'react';
import { Printer, X } from 'lucide-react';
import type { Invoice } from '../types';
import { formatDateTime, formatVND } from '../utils/format';

interface ReceiptModalProps {
  invoice: Invoice | null;
  onClose: () => void;
}

const PAYMENT_LABELS: Record<Invoice['paymentMethod'], string> = {
  cash: 'Tiền mặt',
  transfer: 'Chuyển khoản',
  card: 'Thẻ ngân hàng',
  ewallet: 'Ví điện tử',
};

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ invoice, onClose }) => {
  if (!invoice) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800 text-sm">
            Hóa đơn bán hàng • {invoice.code}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div id="print-receipt" className="p-6 overflow-y-auto text-slate-800 text-xs space-y-4">
          <div className="text-center space-y-1 border-b border-dashed border-slate-300 pb-4">
            <h2 className="text-base font-bold uppercase tracking-wide">CỬA HÀNG KIOTCƯỜNG</h2>
            <p className="text-slate-500">{invoice.branch}</p>
            <p className="text-slate-500">Hotline: 1900 6522 • kiotcuong.vn</p>
            <div className="pt-2">
              <p className="font-bold text-sm">HÓA ĐƠN BÁN HÀNG</p>
              <p className="text-slate-600">Số: {invoice.code}</p>
              <p className="text-slate-500">{formatDateTime(invoice.createdAt)}</p>
            </div>
          </div>

          <div className="space-y-1 text-slate-600">
            <div className="flex justify-between">
              <span>Khách hàng:</span>
              <span className="font-medium text-slate-800">{invoice.customerName}</span>
            </div>
            {invoice.customerPhone && (
              <div className="flex justify-between">
                <span>Điện thoại:</span>
                <span>{invoice.customerPhone}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Thu ngân:</span>
              <span>{invoice.cashier}</span>
            </div>
          </div>

          <table className="w-full border-t border-b border-dashed border-slate-300 py-2">
            <thead>
              <tr className="text-slate-500 border-b border-slate-200">
                <th className="text-left py-1.5 font-medium">Tên hàng</th>
                <th className="text-center py-1.5 font-medium">SL</th>
                <th className="text-right py-1.5 font-medium">Đơn giá</th>
                <th className="text-right py-1.5 font-medium">T.Tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoice.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-1.5 pr-2">
                    <div className="font-medium text-slate-800">{item.name}</div>
                    {item.discount > 0 && (
                      <div className="text-[10px] text-amber-600">
                        Giảm {formatVND(item.discount)}/sp
                      </div>
                    )}
                  </td>
                  <td className="py-1.5 text-center">{item.quantity}</td>
                  <td className="py-1.5 text-right">{formatVND(item.unitPrice)}</td>
                  <td className="py-1.5 text-right font-medium">{formatVND(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="space-y-1.5">
            <div className="flex justify-between text-slate-600">
              <span>Tổng tiền hàng:</span>
              <span>{formatVND(invoice.subtotal)}</span>
            </div>
            {invoice.discount > 0 && (
              <div className="flex justify-between text-amber-600">
                <span>Giảm giá hóa đơn:</span>
                <span>-{formatVND(invoice.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-200">
              <span>Khách cần trả:</span>
              <span>{formatVND(invoice.total)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Thanh toán ({PAYMENT_LABELS[invoice.paymentMethod]}):</span>
              <span>{formatVND(invoice.paid)}</span>
            </div>
            {invoice.change > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Tiền thừa trả khách:</span>
                <span>{formatVND(invoice.change)}</span>
              </div>
            )}
          </div>

          {invoice.note && (
            <div className="bg-slate-50 rounded p-2 text-slate-600 italic">
              Ghi chú: {invoice.note}
            </div>
          )}

          <div className="text-center text-slate-500 pt-2 border-t border-dashed border-slate-300">
            <p className="font-medium text-slate-700">Cảm ơn quý khách và hẹn gặp lại!</p>
            <p className="text-[10px] mt-0.5">Powered by KiotCường POS</p>
          </div>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200/70 transition cursor-pointer"
          >
            Đóng
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0070F4] hover:bg-[#0056C1] text-white transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            In hóa đơn
          </button>
        </div>
      </div>
    </div>
  );
};
