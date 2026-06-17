import { useState, useEffect } from 'react';
import { Search, Package } from 'lucide-react';
import { format, parseISO, differenceInDays } from 'date-fns';
import type { InventoryBatch, ExpiringBatch, ExpiryWarningLevel } from '@shared/types';

interface InventoryRow extends InventoryBatch {
  item_name: string;
  category: string;
  specification: string;
  unit: string;
  safety_stock: number;
}

interface ExpiringRow extends InventoryRow {
  days_to_expiry: number;
  warningLevel: string;
}

export default function Inventory() {
  const [tab, setTab] = useState(0);
  const [batches, setBatches] = useState<InventoryRow[]>([]);
  const [expiring, setExpiring] = useState<ExpiringRow[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('全部');
  const [statusFilter, setStatusFilter] = useState('全部');

  useEffect(() => {
    fetchBatches();
    fetchExpiring();
  }, []);

  const fetchBatches = async () => {
    const res = await fetch('/api/inventory');
    setBatches(await res.json());
  };

  const fetchExpiring = async () => {
    const res = await fetch('/api/inventory/expiring');
    setExpiring(await res.json());
  };

  const filtered = batches.filter(b => {
    const q = search.toLowerCase();
    const matchSearch = !q ||
      b.batch_no?.toLowerCase().includes(q) ||
      b.item_name?.toLowerCase().includes(q) ||
      b.supplier_name?.toLowerCase().includes(q);
    const matchCategory = categoryFilter === '全部' || b.category === categoryFilter;
    const matchStatus = statusFilter === '全部' || b.status === statusFilter;
    return matchSearch && matchCategory && matchStatus;
  });

  const statusBadge = (status: string) => {
    const m: Record<string, string> = {
      '正常': 'bg-success-50 text-success-700',
      '预警': 'bg-warning-50 text-warning-700',
      '过期': 'bg-danger-50 text-danger-700',
    };
    return m[status] || 'bg-gray-50 text-gray-600';
  };

  const warningBadge = (level: string) => {
    const m: Record<string, { cls: string; label: string }> = {
      'expired': { cls: 'bg-danger-100 text-danger-700', label: '已过期' },
      'danger': { cls: 'bg-danger-100 text-danger-700', label: '紧急' },
      'warning': { cls: 'bg-warning-100 text-warning-700', label: '预警' },
      'normal': { cls: 'bg-success-100 text-success-700', label: '正常' },
    };
    return m[level] || { cls: 'bg-gray-100 text-gray-600', label: level };
  };

  const expiryIndicator = (date: string) => {
    const days = differenceInDays(parseISO(date), new Date());
    if (days <= 0) return 'bg-danger-500';
    if (days <= 30) return 'bg-danger-400';
    if (days <= 90) return 'bg-warning-400';
    return 'bg-success-400';
  };

  const tabs = ['库存列表', '效期预警'];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {tabs.map((t, i) => (
            <button key={i} onClick={() => setTab(i)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${tab === i ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
              {t}
            </button>
          ))}
        </div>
        {tab === 0 && (
          <>
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input className="input-field pl-9" placeholder="搜索批号/品名..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select className="select-field w-28" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
              <option>全部</option>
              <option>耗材</option>
              <option>药品</option>
            </select>
            <select className="select-field w-28" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option>全部</option>
              <option>正常</option>
              <option>预警</option>
              <option>过期</option>
            </select>
          </>
        )}
      </div>

      {tab === 0 && (
        <div className="table-container">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-3 text-left">批号</th>
                  <th className="px-4 py-3 text-left">品名</th>
                  <th className="px-4 py-3 text-left">分类</th>
                  <th className="px-4 py-3 text-left">规格</th>
                  <th className="px-4 py-3 text-left">供应商</th>
                  <th className="px-4 py-3 text-right">数量</th>
                  <th className="px-4 py-3 text-right">单价</th>
                  <th className="px-4 py-3 text-left">有效期</th>
                  <th className="px-4 py-3 text-center">状态</th>
                  <th className="px-4 py-3 text-left">库位</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((b) => (
                  <tr key={b.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="px-4 py-3 font-mono text-xs">{b.batch_no}</td>
                    <td className="px-4 py-3 font-medium">{b.item_name}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-1.5 py-0.5 rounded text-xs font-medium ${b.category === '耗材' ? 'bg-primary-50 text-primary-600' : 'bg-purple-50 text-purple-600'}`}>
                        {b.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{b.specification}</td>
                    <td className="px-4 py-3">{b.supplier_name}</td>
                    <td className="px-4 py-3 text-right font-semibold">{b.quantity}<span className="text-gray-400 font-normal ml-0.5">{b.unit}</span></td>
                    <td className="px-4 py-3 text-right">¥{b.unit_price.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${expiryIndicator(b.expiry_date)}`} />
                        <span>{format(parseISO(b.expiry_date), 'yyyy-MM-dd')}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusBadge(b.status)}`}>{b.status}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{b.location}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="p-12 text-center text-gray-400 flex flex-col items-center gap-2">
              <Package size={36} className="text-gray-300" />
              <span>暂无匹配数据</span>
            </div>
          )}
        </div>
      )}

      {tab === 1 && (
        <div className="table-container">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-3 text-left">批号</th>
                  <th className="px-4 py-3 text-left">品名</th>
                  <th className="px-4 py-3 text-left">分类</th>
                  <th className="px-4 py-3 text-left">供应商</th>
                  <th className="px-4 py-3 text-right">数量</th>
                  <th className="px-4 py-3 text-left">有效期</th>
                  <th className="px-4 py-3 text-right">剩余天数</th>
                  <th className="px-4 py-3 text-center">预警等级</th>
                  <th className="px-4 py-3 text-left">库位</th>
                </tr>
              </thead>
              <tbody>
                {expiring.map((b) => {
                  const badge = warningBadge(b.warningLevel);
                  const days = b.days_to_expiry;
                  return (
                    <tr key={b.id} className={`border-b border-gray-50 hover:bg-gray-50/50 ${days <= 30 ? 'bg-danger-50/30' : days <= 60 ? 'bg-warning-50/30' : ''}`}>
                      <td className="px-4 py-3 font-mono text-xs">{b.batch_no}</td>
                      <td className="px-4 py-3 font-medium">{b.item_name}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-1.5 py-0.5 rounded text-xs font-medium ${b.category === '耗材' ? 'bg-primary-50 text-primary-600' : 'bg-purple-50 text-purple-600'}`}>
                          {b.category}
                        </span>
                      </td>
                      <td className="px-4 py-3">{b.supplier_name}</td>
                      <td className="px-4 py-3 text-right">{b.quantity}</td>
                      <td className="px-4 py-3">{format(parseISO(b.expiry_date), 'yyyy-MM-dd')}</td>
                      <td className={`px-4 py-3 text-right font-semibold ${days <= 0 ? 'text-danger-600' : days <= 30 ? 'text-danger-600' : days <= 60 ? 'text-warning-600' : 'text-gray-700'}`}>
                        {days}天
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${badge.cls}`}>{badge.label}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{b.location}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {expiring.length === 0 && (
            <div className="p-12 text-center text-gray-400 flex flex-col items-center gap-2">
              <Package size={36} className="text-gray-300" />
              <span>暂无效期预警</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
