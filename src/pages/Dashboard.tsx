import { useState, useEffect } from 'react';
import { Warehouse, AlertTriangle, TrendingDown, Thermometer } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, differenceInDays, parseISO } from 'date-fns';
import type { DashboardSummary, UsageTrendData } from '@shared/types';

interface ExpiringItem {
  id: number;
  batch_no: string;
  item_name: string;
  expiry_date: string;
  quantity: number;
}

interface LowStockItem {
  id: number;
  name: string;
  category: string;
  total_quantity: number;
  safety_stock: number;
}

interface ColdChainAlert {
  batch_id: number;
  batch_no: string;
  item_name: string;
  temperature: number;
  cold_temp_min: number;
  cold_temp_max: number;
  is_alert: boolean;
  recorded_at: string;
}

function StatCard({ icon: Icon, label, value, color, bgColor }: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  color: string;
  bgColor: string;
}) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl ${bgColor} flex items-center justify-center`}>
        <Icon size={24} className={color} />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-800">{value}</p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [expiring, setExpiring] = useState<ExpiringItem[]>([]);
  const [lowStock, setLowStock] = useState<LowStockItem[]>([]);
  const [coldAlerts, setColdAlerts] = useState<ColdChainAlert[]>([]);
  const [trend, setTrend] = useState<UsageTrendData[]>([]);

  useEffect(() => {
    fetch('/api/dashboard/summary').then(r => r.json()).then(setSummary);
    fetch('/api/dashboard/expiring').then(r => r.json()).then(setExpiring);
    fetch('/api/dashboard/low-stock').then(r => r.json()).then(setLowStock);
    fetch('/api/dashboard/cold-chain-alerts').then(r => r.json()).then(setColdAlerts);
    fetch('/api/dashboard/usage-trend').then(r => r.json()).then(setTrend);
  }, []);

  const fmtCurrency = (v: number) => `¥${v.toLocaleString()}`;
  const daysLeft = (d: string) => differenceInDays(parseISO(d), new Date());

  const rowColor = (days: number) => {
    if (days <= 30) return 'bg-danger-50/60';
    if (days <= 90) return 'bg-warning-50/60';
    return '';
  };

  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Warehouse} label="总库存品类" value={summary?.totalItems ?? '-'} color="text-primary-500" bgColor="bg-primary-50" />
        <StatCard
          icon={AlertTriangle} label="效期预警"
          value={summary?.expiringSoon ?? '-'}
          color={(summary?.expiringSoon ?? 0) > 0 ? 'text-warning-500' : 'text-gray-400'}
          bgColor={(summary?.expiringSoon ?? 0) > 0 ? 'bg-warning-50' : 'bg-gray-50'}
        />
        <StatCard
          icon={TrendingDown} label="低库存"
          value={summary?.lowStock ?? '-'}
          color={(summary?.lowStock ?? 0) > 0 ? 'text-danger-500' : 'text-gray-400'}
          bgColor={(summary?.lowStock ?? 0) > 0 ? 'bg-danger-50' : 'bg-gray-50'}
        />
        <StatCard
          icon={Thermometer} label="冷链异常"
          value={summary?.coldChainAlerts ?? '-'}
          color={(summary?.coldChainAlerts ?? 0) > 0 ? 'text-danger-500' : 'text-gray-400'}
          bgColor={(summary?.coldChainAlerts ?? 0) > 0 ? 'bg-danger-50' : 'bg-gray-50'}
        />
      </div>

      {summary && (
        <p className="text-sm text-gray-400">
          库存总价值：<span className="text-primary-600 font-semibold text-base ml-1">{fmtCurrency(summary.totalValue)}</span>
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-600 mb-4">近30日使用趋势</h3>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={trend}>
              <defs>
                <linearGradient id="usageGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0F4C5C" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#0F4C5C" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} tickFormatter={(v) => format(parseISO(v), 'MM/dd')} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip labelFormatter={(v) => format(parseISO(v), 'yyyy-MM-dd')} />
              <Area type="monotone" dataKey="total_quantity" stroke="#0F4C5C" strokeWidth={2} fill="url(#usageGrad)" name="使用量" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-600">效期预警</h3>
          </div>
          <div className="overflow-auto max-h-[300px]">
            <table className="w-full text-sm">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-2.5 text-left">批号</th>
                  <th className="px-4 py-2.5 text-left">品名</th>
                  <th className="px-4 py-2.5 text-left">有效期</th>
                  <th className="px-4 py-2.5 text-right">剩余天数</th>
                </tr>
              </thead>
              <tbody>
                {expiring.map((item) => {
                  const days = daysLeft(item.expiry_date);
                  return (
                    <tr key={item.id} className={`border-b border-gray-50 ${rowColor(days)}`}>
                      <td className="px-4 py-2.5 font-mono text-xs">{item.batch_no}</td>
                      <td className="px-4 py-2.5">{item.item_name}</td>
                      <td className="px-4 py-2.5">{format(parseISO(item.expiry_date), 'yyyy-MM-dd')}</td>
                      <td className={`px-4 py-2.5 text-right font-semibold ${days <= 30 ? 'text-danger-600' : days <= 90 ? 'text-warning-600' : 'text-gray-700'}`}>
                        {days}天
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-600">低库存预警</h3>
          </div>
          <div className="overflow-auto max-h-[260px]">
            <table className="w-full text-sm">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-2.5 text-left">品名</th>
                  <th className="px-4 py-2.5 text-right">当前库存</th>
                  <th className="px-4 py-2.5 text-right">安全库存</th>
                  <th className="px-4 py-2.5 text-right">缺口</th>
                </tr>
              </thead>
              <tbody>
                {lowStock.map((item) => (
                  <tr key={item.id} className="border-b border-gray-50">
                    <td className="px-4 py-2.5">{item.name}</td>
                    <td className="px-4 py-2.5 text-right text-danger-600 font-semibold">{item.total_quantity}</td>
                    <td className="px-4 py-2.5 text-right text-gray-500">{item.safety_stock}</td>
                    <td className="px-4 py-2.5 text-right text-danger-500 font-semibold">{item.total_quantity - item.safety_stock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-600">冷链异常警报</h3>
          </div>
          <div className="overflow-auto max-h-[260px]">
            <table className="w-full text-sm">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-2.5 text-left">批号</th>
                  <th className="px-4 py-2.5 text-left">品名</th>
                  <th className="px-4 py-2.5 text-right">温度</th>
                  <th className="px-4 py-2.5 text-right">标准范围</th>
                  <th className="px-4 py-2.5 text-center">状态</th>
                </tr>
              </thead>
              <tbody>
                {coldAlerts.map((item, idx) => (
                  <tr key={idx} className="border-b border-gray-50 bg-danger-50/40">
                    <td className="px-4 py-2.5 font-mono text-xs">{item.batch_no}</td>
                    <td className="px-4 py-2.5">{item.item_name}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-danger-600">{item.temperature}°C</td>
                    <td className="px-4 py-2.5 text-right text-gray-500">{item.cold_temp_min}~{item.cold_temp_max}°C</td>
                    <td className="px-4 py-2.5 text-center">
                      <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-danger-100 text-danger-700 animate-pulse-alert">异常</span>
                    </td>
                  </tr>
                ))}
                {coldAlerts.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-400">暂无异常</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
