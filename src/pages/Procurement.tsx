import { useState, useEffect, useCallback } from 'react';
import { Plus, Check, X, ShoppingCart, Truck, PackageCheck } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import type { ProcurementRequest, ProcurementOrder } from '@shared/types';

type Tab = 'requests' | 'orders' | 'delivery';

const STATUS_STYLE: Record<string, string> = {
  '待审批': 'bg-warning-50 text-warning-600 border-warning-200',
  '已审批': 'bg-success-50 text-success-600 border-success-200',
  '已拒绝': 'bg-danger-50 text-danger-600 border-danger-200',
  '待发货': 'bg-warning-50 text-warning-600 border-warning-200',
  '已发货': 'bg-primary-50 text-primary-600 border-primary-200',
  '已到货': 'bg-success-50 text-success-600 border-success-200',
};

export default function Procurement() {
  const [tab, setTab] = useState<Tab>('requests');
  const [requests, setRequests] = useState<ProcurementRequest[]>([]);
  const [orders, setOrders] = useState<ProcurementOrder[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [approveId, setApproveId] = useState<number | null>(null);
  const [orderReqId, setOrderReqId] = useState<number | null>(null);
  const [form, setForm] = useState({ item_id: '', quantity: '', reason: '', applicant: '' });
  const [orderSupplierId, setOrderSupplierId] = useState('');

  const fetchRequests = useCallback(async () => {
    try {
      const res = await fetch('/api/procurement');
      const data = await res.json();
      setRequests(data.map((d: any) => ({
        ...d,
        category_name: d.item_name || d.category_name,
      })));
    } catch { /* ignore */ }
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/procurement/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data.map((d: any) => ({
          ...d,
          category_name: d.item_name || d.category_name,
        })));
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { fetchRequests(); fetchOrders(); }, [fetchRequests, fetchOrders]);

  const handleCreate = async () => {
    if (!form.item_id || !form.quantity || !form.applicant) return;
    await fetch('/api/procurement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        item_id: parseInt(form.item_id),
        quantity: parseInt(form.quantity),
        reason: form.reason,
        applicant: form.applicant,
      }),
    });
    setForm({ item_id: '', quantity: '', reason: '', applicant: '' });
    setShowCreate(false);
    fetchRequests();
  };

  const handleApprove = async (id: number, status: '已审批' | '已拒绝') => {
    await fetch(`/api/procurement/${id}/approve`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    setApproveId(null);
    fetchRequests();
  };

  const handleCreateOrder = async () => {
    if (!orderReqId || !orderSupplierId) return;
    await fetch(`/api/procurement/${orderReqId}/order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ supplier_id: parseInt(orderSupplierId) }),
    });
    setOrderReqId(null);
    setOrderSupplierId('');
    fetchRequests();
    fetchOrders();
  };

  const handleDeliver = async (id: number) => {
    await fetch(`/api/procurement/${id}/deliver`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
    });
    fetchOrders();
    fetchRequests();
  };

  const deliveredOrders = orders.filter(o => o.status === '已到货');

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-800">采购管理</h1>
        {tab === 'requests' && (
          <button onClick={() => setShowCreate(true)} className="btn-primary"><Plus className="w-4 h-4" /> 新建申请</button>
        )}
      </div>

      <div className="flex gap-2">
        {([
          { key: 'requests' as Tab, label: '采购申请', icon: ShoppingCart },
          { key: 'orders' as Tab, label: '采购订单', icon: Truck },
          { key: 'delivery' as Tab, label: '到货核对', icon: PackageCheck },
        ]).map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors inline-flex items-center gap-2 ${tab === t.key ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            <t.icon className="w-4 h-4" />{t.label}
          </button>
        ))}
      </div>

      {tab === 'requests' && (
        <div className="table-container">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left">申请日期</th>
                <th className="px-4 py-3 text-left">品名</th>
                <th className="px-4 py-3 text-left">数量</th>
                <th className="px-4 py-3 text-left">原因</th>
                <th className="px-4 py-3 text-left">申请人</th>
                <th className="px-4 py-3 text-left">状态</th>
                <th className="px-4 py-3 text-left">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {requests.map(r => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">{format(parseISO(r.created_at), 'yyyy-MM-dd')}</td>
                  <td className="px-4 py-3">{r.category_name || '-'}</td>
                  <td className="px-4 py-3">{r.quantity}</td>
                  <td className="px-4 py-3 text-gray-500">{r.reason || '-'}</td>
                  <td className="px-4 py-3">{r.applicant}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${STATUS_STYLE[r.status] || ''}`}>{r.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    {r.status === '待审批' && (
                      <button onClick={() => setApproveId(r.id)} className="text-primary-500 hover:underline text-xs">审批</button>
                    )}
                    {r.status === '已审批' && (
                      <button onClick={() => setOrderReqId(r.id)} className="text-primary-500 hover:underline text-xs">创建订单</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'orders' && (
        <div className="table-container">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left">订单日期</th>
                <th className="px-4 py-3 text-left">品名</th>
                <th className="px-4 py-3 text-left">供应商</th>
                <th className="px-4 py-3 text-left">数量</th>
                <th className="px-4 py-3 text-left">金额</th>
                <th className="px-4 py-3 text-left">状态</th>
                <th className="px-4 py-3 text-left">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map(o => (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">{format(parseISO(o.order_date || o.created_at), 'yyyy-MM-dd')}</td>
                  <td className="px-4 py-3">{o.category_name || '-'}</td>
                  <td className="px-4 py-3">{o.supplier_name || '-'}</td>
                  <td className="px-4 py-3">{o.quantity}</td>
                  <td className="px-4 py-3">¥{o.total_amount.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${STATUS_STYLE[o.status] || ''}`}>{o.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    {(o.status === '已发货' || o.status === '待发货') && (
                      <button onClick={() => handleDeliver(o.id)} className="text-primary-500 hover:underline text-xs">确认到货</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'delivery' && (
        <div className="space-y-3">
          {deliveredOrders.length === 0 ? (
            <div className="card p-8 text-center text-gray-400">暂无已到货待核对记录</div>
          ) : (
            deliveredOrders.map(o => (
              <div key={o.id} className="card p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium">{o.category_name || `订单 #${o.id}`}</div>
                  <div className="text-sm text-gray-500">{o.supplier_name || '-'} · {o.quantity}件 · ¥{o.total_amount.toFixed(2)}</div>
                  <div className="text-xs text-gray-400 mt-1">{format(parseISO(o.order_date || o.created_at), 'yyyy-MM-dd')}</div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium border ${STATUS_STYLE[o.status]}`}>{o.status}</span>
              </div>
            ))
          )}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setShowCreate(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4">新建采购申请</h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm text-gray-600">品名（物品ID）</label>
                <input value={form.item_id} onChange={e => setForm(f => ({ ...f, item_id: e.target.value }))} className="input-field" placeholder="输入物品ID" />
              </div>
              <div>
                <label className="text-sm text-gray-600">数量</label>
                <input type="number" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} className="input-field" placeholder="采购数量" />
              </div>
              <div>
                <label className="text-sm text-gray-600">原因</label>
                <textarea value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} className="input-field" rows={2} placeholder="采购原因" />
              </div>
              <div>
                <label className="text-sm text-gray-600">申请人</label>
                <input value={form.applicant} onChange={e => setForm(f => ({ ...f, applicant: e.target.value }))} className="input-field" placeholder="申请人姓名" />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowCreate(false)} className="btn-secondary">取消</button>
              <button onClick={handleCreate} className="btn-primary">提交申请</button>
            </div>
          </div>
        </div>
      )}

      {approveId !== null && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setApproveId(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-sm" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4">审批采购申请</h3>
            <p className="text-sm text-gray-500 mb-6">请选择审批结果</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => handleApprove(approveId, '已拒绝')} className="btn-danger"><X className="w-4 h-4" /> 拒绝</button>
              <button onClick={() => handleApprove(approveId, '已审批')} className="btn-primary"><Check className="w-4 h-4" /> 通过</button>
            </div>
          </div>
        </div>
      )}

      {orderReqId !== null && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setOrderReqId(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4">创建采购订单</h3>
            <div>
              <label className="text-sm text-gray-600">供应商ID</label>
              <input value={orderSupplierId} onChange={e => setOrderSupplierId(e.target.value)} className="input-field" placeholder="输入供应商ID" />
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setOrderReqId(null)} className="btn-secondary">取消</button>
              <button onClick={handleCreateOrder} className="btn-primary">创建订单</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
