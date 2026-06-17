import { useState, useEffect, useCallback } from 'react';
import { ScanLine, Search, ArrowRight, Plus } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import type { OutboundRecord, InventoryBatch } from '@shared/types';

const DEPARTMENTS = [
  { id: 1, name: '内科' },
  { id: 2, name: '外科' },
  { id: 3, name: '儿科' },
  { id: 4, name: '急诊科' },
  { id: 5, name: '手术室' },
];

type Tab = 'scan' | 'records';

export default function Outbound() {
  const [tab, setTab] = useState<Tab>('scan');
  const [searchValue, setSearchValue] = useState('');
  const [fifoBatches, setFifoBatches] = useState<InventoryBatch[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<InventoryBatch | null>(null);
  const [records, setRecords] = useState<OutboundRecord[]>([]);
  const [filterPatient, setFilterPatient] = useState('');
  const [filterBatchNo, setFilterBatchNo] = useState('');
  const [form, setForm] = useState({
    department_id: '',
    operator: '',
    patient_id: '',
    patient_name: '',
    purpose: '',
    quantity: 1,
  });

  const fetchFifo = useCallback(async (itemId: string) => {
    try {
      const res = await fetch(`/api/outbound/fifo/${itemId}`);
      const data = await res.json();
      const mapped: InventoryBatch[] = data.map((d: any) => ({
        ...d,
        category_name: d.item_name || d.category_name,
        unit_name: d.unit || d.unit_name,
      }));
      setFifoBatches(mapped);
      if (mapped.length > 0) setSelectedBatch(mapped[0]);
    } catch { /* ignore */ }
  }, []);

  const fetchRecords = useCallback(async () => {
    try {
      const res = await fetch('/api/outbound');
      const data = await res.json();
      setRecords(data.map((d: any) => ({
        ...d,
        category_name: d.item_name || d.category_name,
      })));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  const handleSearch = () => {
    if (searchValue) fetchFifo(searchValue);
  };

  const handleSubmit = async () => {
    if (!selectedBatch || !form.department_id || !form.operator) return;
    await fetch('/api/outbound', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        batch_id: selectedBatch.id,
        department_id: parseInt(form.department_id),
        operator: form.operator,
        patient_id: form.patient_id || undefined,
        patient_name: form.patient_name || undefined,
        purpose: form.purpose || undefined,
        quantity: form.quantity,
      }),
    });
    setForm({ department_id: '', operator: '', patient_id: '', patient_name: '', purpose: '', quantity: 1 });
    setSelectedBatch(null);
    setFifoBatches([]);
    setSearchValue('');
    fetchRecords();
  };

  const filtered = records.filter(r => {
    if (filterPatient && !(r.patient_id?.includes(filterPatient) || r.patient_name?.includes(filterPatient))) return false;
    if (filterBatchNo && !r.batch_no?.includes(filterBatchNo)) return false;
    return true;
  });

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-semibold text-gray-800">出库管理</h1>

      <div className="flex gap-2">
        {(['scan', 'records'] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${tab === t ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            {t === 'scan' ? '扫码出库' : '出库记录'}
          </button>
        ))}
      </div>

      {tab === 'scan' && (
        <div className="space-y-4">
          <div className="card p-4">
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <ScanLine className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  value={searchValue}
                  onChange={e => setSearchValue(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                  className="input-field pl-10 text-lg"
                  placeholder="扫描或输入物品编号"
                />
              </div>
              <button onClick={handleSearch} className="btn-primary"><Search className="w-4 h-4" /> 搜索</button>
            </div>
          </div>

          {fifoBatches.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-600 mb-2">先进先出推荐批次</h3>
              <div className="grid gap-3">
                {fifoBatches.map((batch, i) => (
                  <div
                    key={batch.id}
                    onClick={() => setSelectedBatch(batch)}
                    className={`card-hover p-4 cursor-pointer flex items-center gap-4 ${selectedBatch?.id === batch.id ? 'ring-2 ring-primary-500' : ''} ${i === 0 ? 'border-success-300 bg-success-50/50' : ''}`}
                  >
                    {i === 0 && <span className="bg-success-500 text-white text-xs px-2 py-0.5 rounded-full shrink-0">推荐</span>}
                    <div className="flex-1 min-w-0">
                      <div className="font-medium">{batch.batch_no}</div>
                      <div className="text-sm text-gray-500 truncate">{batch.category_name || ''} · {batch.supplier_name || ''}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div>库存：{batch.quantity} {batch.unit_name || ''}</div>
                      <div className="text-sm text-gray-500">有效期至：{batch.expiry_date ? format(parseISO(batch.expiry_date), 'yyyy-MM-dd') : '-'}</div>
                    </div>
                    <ArrowRight className={`w-4 h-4 shrink-0 ${selectedBatch?.id === batch.id ? 'text-primary-500' : 'text-gray-300'}`} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedBatch && (
            <div className="card p-6">
              <h3 className="font-semibold mb-4">出库信息填写</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-600">选择科室</label>
                  <select value={form.department_id} onChange={e => setForm(f => ({ ...f, department_id: e.target.value }))} className="select-field">
                    <option value="">请选择科室</option>
                    {DEPARTMENTS.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm text-gray-600">领用人</label>
                  <input value={form.operator} onChange={e => setForm(f => ({ ...f, operator: e.target.value }))} className="input-field" placeholder="领用人姓名" />
                </div>
                <div>
                  <label className="text-sm text-gray-600">患者ID</label>
                  <input value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))} className="input-field" placeholder="患者ID" />
                </div>
                <div>
                  <label className="text-sm text-gray-600">患者姓名</label>
                  <input value={form.patient_name} onChange={e => setForm(f => ({ ...f, patient_name: e.target.value }))} className="input-field" placeholder="患者姓名" />
                </div>
                <div>
                  <label className="text-sm text-gray-600">数量</label>
                  <input type="number" min={1} max={selectedBatch.quantity} value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: parseInt(e.target.value) || 1 }))} className="input-field" />
                </div>
                <div>
                  <label className="text-sm text-gray-600">用途</label>
                  <input value={form.purpose} onChange={e => setForm(f => ({ ...f, purpose: e.target.value }))} className="input-field" placeholder="用途说明" />
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button onClick={handleSubmit} className="btn-primary"><Plus className="w-4 h-4" /> 确认出库</button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'records' && (
        <div className="space-y-4">
          <div className="flex gap-3">
            <input value={filterPatient} onChange={e => setFilterPatient(e.target.value)} className="input-field max-w-xs" placeholder="搜索患者ID/姓名" />
            <input value={filterBatchNo} onChange={e => setFilterBatchNo(e.target.value)} className="input-field max-w-xs" placeholder="搜索批号" />
          </div>
          <div className="table-container">
            <table className="w-full text-sm">
              <thead>
                <tr className="table-header">
                  <th className="px-4 py-3 text-left">出库日期</th>
                  <th className="px-4 py-3 text-left">批号</th>
                  <th className="px-4 py-3 text-left">品名</th>
                  <th className="px-4 py-3 text-left">科室</th>
                  <th className="px-4 py-3 text-left">领用人</th>
                  <th className="px-4 py-3 text-left">患者</th>
                  <th className="px-4 py-3 text-left">数量</th>
                  <th className="px-4 py-3 text-left">用途</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">{format(parseISO(r.outbound_date || r.created_at), 'yyyy-MM-dd')}</td>
                    <td className="px-4 py-3 font-mono text-xs">{r.batch_no}</td>
                    <td className="px-4 py-3">{r.category_name || '-'}</td>
                    <td className="px-4 py-3">{r.department_name || '-'}</td>
                    <td className="px-4 py-3">{r.operator}</td>
                    <td className="px-4 py-3">{r.patient_name || r.patient_id || '-'}</td>
                    <td className="px-4 py-3">{r.quantity}</td>
                    <td className="px-4 py-3 text-gray-500">{r.purpose || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
