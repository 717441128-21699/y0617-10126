import { useState, useEffect } from 'react';
import { Plus, X, CheckCircle, Clock, Check } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import type { InboundRecord } from '@shared/types';

const CATEGORIES = [
  { id: 1, name: '医用外科口罩' },
  { id: 2, name: '一次性无菌注射器' },
  { id: 3, name: '医用纱布绷带' },
  { id: 4, name: '静脉留置针' },
  { id: 5, name: '可吸收缝合线' },
  { id: 6, name: '阿莫西林胶囊' },
  { id: 7, name: '头孢曲松钠' },
  { id: 8, name: '胰岛素注射液' },
  { id: 9, name: '破伤风抗毒素' },
  { id: 10, name: '氯化钠注射液' },
];

const SUPPLIERS = [
  { id: 1, name: '国药集团医药物流有限公司' },
  { id: 2, name: '上海医药分销有限公司' },
  { id: 3, name: '华润医药商业集团有限公司' },
  { id: 4, name: '迈瑞医疗国际有限公司' },
  { id: 5, name: '威高集团有限公司' },
];

interface FormData {
  item_id: string;
  supplier_id: string;
  batch_no: string;
  production_date: string;
  expiry_date: string;
  quantity: string;
  unit_price: string;
  location: string;
  is_cold_chain: boolean;
  temperature: string;
}

const emptyForm: FormData = {
  item_id: '', supplier_id: '', batch_no: '',
  production_date: '', expiry_date: '',
  quantity: '', unit_price: '', location: '',
  is_cold_chain: false, temperature: '',
};

export default function Inbound() {
  const [tab, setTab] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [records, setRecords] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { fetchRecords(); }, []);

  const fetchRecords = async () => {
    const res = await fetch('/api/inbound');
    setRecords(await res.json());
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    await fetch('/api/inbound', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        item_id: Number(form.item_id),
        supplier_id: Number(form.supplier_id),
        batch_no: form.batch_no,
        production_date: form.production_date,
        expiry_date: form.expiry_date,
        quantity: Number(form.quantity),
        unit_price: Number(form.unit_price),
        location: form.location,
      }),
    });
    setForm(emptyForm);
    setShowModal(false);
    setSubmitting(false);
    fetchRecords();
  };

  const handleVerify = async (id: number) => {
    await fetch(`/api/inbound/${id}/verify`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verifier: '管理员' }),
    });
    fetchRecords();
  };

  const updateField = (key: keyof FormData, value: string | boolean) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const unverified = records.filter(r => !r.is_verified);
  const tabs = ['入库登记', '入库记录', '到货核对'];

  const fmtDate = (d: string) => {
    if (!d) return '-';
    const slice = d.slice(0, 10);
    return format(parseISO(slice), 'yyyy-MM-dd');
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {tabs.map((t, i) => (
            <button key={i} onClick={() => setTab(i)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${tab === i ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
              {t}
            </button>
          ))}
        </div>
        {tab === 0 && (
          <button onClick={() => setShowModal(true)} className="btn-primary">
            <Plus size={16} />新建入库
          </button>
        )}
      </div>

      {tab === 0 && !showModal && (
        <div className="card p-12 text-center text-gray-400">
          点击「新建入库」按钮创建入库登记
        </div>
      )}

      {tab === 0 && showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-800">新建入库登记</h2>
              <button onClick={() => setShowModal(false)} className="p-1 text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">耗材品类</label>
                <select className="select-field" value={form.item_id} onChange={e => updateField('item_id', e.target.value)}>
                  <option value="">请选择</option>
                  {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">供应商</label>
                <select className="select-field" value={form.supplier_id} onChange={e => updateField('supplier_id', e.target.value)}>
                  <option value="">请选择</option>
                  {SUPPLIERS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">批号</label>
                <input className="input-field" placeholder="请输入批号" value={form.batch_no} onChange={e => updateField('batch_no', e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">生产日期</label>
                  <input type="date" className="input-field" value={form.production_date} onChange={e => updateField('production_date', e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">有效期</label>
                  <input type="date" className="input-field" value={form.expiry_date} onChange={e => updateField('expiry_date', e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">数量</label>
                  <input type="number" className="input-field" placeholder="0" value={form.quantity} onChange={e => updateField('quantity', e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">单价（元）</label>
                  <input type="number" step="0.01" className="input-field" placeholder="0.00" value={form.unit_price} onChange={e => updateField('unit_price', e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">库位</label>
                <input className="input-field" placeholder="如 A区-01-01" value={form.location} onChange={e => updateField('location', e.target.value)} />
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.is_cold_chain} onChange={e => updateField('is_cold_chain', e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 text-primary-500 focus:ring-primary-500" />
                  <span className="text-sm font-medium text-gray-700">是否冷链</span>
                </label>
                {form.is_cold_chain && (
                  <input type="number" step="0.1" placeholder="温度°C" className="input-field w-32"
                    value={form.temperature} onChange={e => updateField('temperature', e.target.value)} />
                )}
              </div>
            </div>
            <div className="flex justify-end gap-3 p-5 border-t border-gray-100">
              <button onClick={() => setShowModal(false)} className="btn-secondary">取消</button>
              <button onClick={handleSubmit} disabled={submitting} className="btn-primary">
                {submitting ? '提交中...' : '确认入库'}
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 1 && (
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="table-header">
              <tr>
                <th className="px-4 py-3 text-left">批号</th>
                <th className="px-4 py-3 text-left">品名</th>
                <th className="px-4 py-3 text-left">供应商</th>
                <th className="px-4 py-3 text-right">数量</th>
                <th className="px-4 py-3 text-right">单价</th>
                <th className="px-4 py-3 text-left">入库日期</th>
                <th className="px-4 py-3 text-center">状态</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="px-4 py-3 font-mono text-xs">{r.batch_no}</td>
                  <td className="px-4 py-3">{r.item_name}</td>
                  <td className="px-4 py-3">{r.supplier_name}</td>
                  <td className="px-4 py-3 text-right">{r.verified_quantity ?? r.batch_quantity}</td>
                  <td className="px-4 py-3 text-right">¥{(r.unit_price ?? 0).toFixed(2)}</td>
                  <td className="px-4 py-3">{fmtDate(r.inbound_date)}</td>
                  <td className="px-4 py-3 text-center">
                    {r.is_verified ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-success-50 text-success-700">
                        <CheckCircle size={12} />已核对
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-warning-50 text-warning-700">
                        <Clock size={12} />待核对
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {records.length === 0 && <div className="p-8 text-center text-gray-400">暂无入库记录</div>}
        </div>
      )}

      {tab === 2 && (
        <div className="table-container">
          {unverified.length === 0 ? (
            <div className="p-8 text-center text-gray-400">暂无待核对记录</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-3 text-left">批号</th>
                  <th className="px-4 py-3 text-left">品名</th>
                  <th className="px-4 py-3 text-left">供应商</th>
                  <th className="px-4 py-3 text-right">数量</th>
                  <th className="px-4 py-3 text-left">入库日期</th>
                  <th className="px-4 py-3 text-center">操作</th>
                </tr>
              </thead>
              <tbody>
                {unverified.map((r) => (
                  <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="px-4 py-3 font-mono text-xs">{r.batch_no}</td>
                    <td className="px-4 py-3">{r.item_name}</td>
                    <td className="px-4 py-3">{r.supplier_name}</td>
                    <td className="px-4 py-3 text-right">{r.verified_quantity ?? r.batch_quantity}</td>
                    <td className="px-4 py-3">{fmtDate(r.inbound_date)}</td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => handleVerify(r.id)} className="btn-primary text-xs px-3 py-1.5">
                        <Check size={14} />核对确认
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
