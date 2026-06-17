import { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart, Line, Cell } from 'recharts';
import { TrendingUp, Building2, ShoppingCart, type LucideIcon } from 'lucide-react';
import type { DepartmentRankData, ProcurementPlanItem } from '@shared/types';

type TabKey = 'trend' | 'rank' | 'plan';
type TimeRange = 7 | 30 | 90;

interface TrendData { period: string; total_quantity: number; record_count: number; }
interface PlanRow extends ProcurementPlanItem { item_name?: string; category?: string; unit?: string; need_procurement?: boolean; }

const TABS: { key: TabKey; label: string; icon: LucideIcon }[] = [
  { key: 'trend', label: '用量趋势分析', icon: TrendingUp },
  { key: 'rank', label: '科室消耗排名', icon: Building2 },
  { key: 'plan', label: '采购计划辅助', icon: ShoppingCart },
];

const URGENCY_STYLES: Record<string, string> = {
  '高': 'bg-danger-100 text-danger-700',
  '中': 'bg-warning-100 text-warning-700',
  '低': 'bg-success-100 text-success-700',
};

export default function Analytics() {
  const [activeTab, setActiveTab] = useState<TabKey>('trend');
  const [timeRange, setTimeRange] = useState<TimeRange>(30);
  const [trendData, setTrendData] = useState<TrendData[]>([]);
  const [rankData, setRankData] = useState<DepartmentRankData[]>([]);
  const [planData, setPlanData] = useState<PlanRow[]>([]);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());

  const fetchTrend = useCallback(async () => {
    const res = await fetch('/api/analytics/usage-trend?period=daily');
    const data: TrendData[] = await res.json();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - timeRange);
    setTrendData(data.filter(d => new Date(d.period) >= cutoff));
  }, [timeRange]);

  const fetchRank = useCallback(async () => {
    const res = await fetch('/api/analytics/department-rank');
    const raw: any[] = await res.json();
    setRankData(raw.map(d => ({ department_name: d.department_name, total_quantity: d.total_quantity, total_records: d.usage_count ?? d.total_records ?? 0 })));
  }, []);

  const fetchPlan = useCallback(async () => {
    const res = await fetch('/api/analytics/procurement-plan');
    const raw: any[] = await res.json();
    const mapped: PlanRow[] = raw.map(d => ({
      item_id: d.item_id,
      category_name: d.item_name || d.category_name,
      current_stock: d.current_stock,
      safety_stock: d.safety_stock,
      avg_daily_usage: d.daily_usage ?? d.avg_daily_usage,
      suggested_quantity: d.suggested_quantity,
      urgency: d.urgency || (d.need_procurement ? (d.days_of_stock < 7 ? '高' : d.days_of_stock < 14 ? '中' : '低') : '低') as ProcurementPlanItem['urgency'],
      item_name: d.item_name,
      category: d.category,
      unit: d.unit,
      need_procurement: d.need_procurement,
    }));
    mapped.sort((a, b) => {
      const order: Record<string, number> = { '高': 0, '中': 1, '低': 2 };
      return (order[a.urgency] ?? 3) - (order[b.urgency] ?? 3);
    });
    setPlanData(mapped);
  }, []);

  useEffect(() => {
    if (activeTab === 'trend') fetchTrend();
    else if (activeTab === 'rank') fetchRank();
    else fetchPlan();
  }, [activeTab, fetchTrend, fetchRank, fetchPlan]);

  const toggleSelect = (id: number) => {
    setSelectedItems(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleProcurement = async () => {
    const items = planData.filter(p => selectedItems.has(p.item_id));
    if (!confirm(`确认生成 ${items.length} 项采购申请？`)) return;
    for (const item of items) {
      await fetch('/api/procurement', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item_id: item.item_id, quantity: item.suggested_quantity, reason: '库存低于安全线', applicant: '管理员' }),
      });
    }
    alert('采购申请已提交');
    setSelectedItems(new Set());
    fetchPlan();
  };

  return (
    <div className="p-6">
      <div className="flex gap-2 mb-6">
        {TABS.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab.key ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            <tab.icon size={16} /> {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'trend' && <TrendSection data={trendData} timeRange={timeRange} onTimeRangeChange={setTimeRange} />}
      {activeTab === 'rank' && <RankSection data={rankData} />}
      {activeTab === 'plan' && <PlanSection data={planData} selectedItems={selectedItems} onToggle={toggleSelect} onProcurement={handleProcurement} />}
    </div>
  );
}

function TrendSection({ data, timeRange, onTimeRangeChange }: {
  data: TrendData[]; timeRange: TimeRange; onTimeRangeChange: (r: TimeRange) => void;
}) {
  const ranges: { value: TimeRange; label: string }[] = [
    { value: 7, label: '近7天' }, { value: 30, label: '近30天' }, { value: 90, label: '近90天' },
  ];
  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-800">用量趋势分析</h3>
        <div className="flex bg-gray-100 rounded-lg p-1">
          {ranges.map(r => (
            <button key={r.value} onClick={() => onTimeRangeChange(r.value)}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${timeRange === r.value ? 'bg-white text-primary-500 shadow-sm font-medium' : 'text-gray-500'}`}>
              {r.label}
            </button>
          ))}
        </div>
      </div>
      <ResponsiveContainer width="100%" height={400}>
        <ComposedChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="period" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
          <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" />
          <Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }} />
          <Legend />
          <Bar dataKey="total_quantity" name="出库数量" fill="#0F4C5C" radius={[4, 4, 0, 0]} />
          <Line type="monotone" dataKey="total_quantity" name="趋势" stroke="#2EC4B6" strokeWidth={2} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function RankSection({ data }: { data: DepartmentRankData[] }) {
  return (
    <div>
      <div className="card p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-6">科室消耗排名</h3>
        <ResponsiveContainer width="100%" height={Math.max(300, data.length * 50)}>
          <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis type="number" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
            <YAxis type="category" dataKey="department_name" tick={{ fontSize: 12 }} stroke="#9CA3AF" width={100} />
            <Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }}
              formatter={(value: number, name: string) => [value, name === 'total_quantity' ? '消耗数量' : '使用次数']} />
            <Bar dataKey="total_quantity" name="消耗数量" fill="#0F4C5C" radius={[0, 4, 4, 0]}>
              {data.map((_, i) => (
                <Cell key={i} fill={`rgba(15,76,92,${1 - i * 0.08})`} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="table-container">
        <table className="w-full text-sm">
          <thead>
            <tr className="table-header">
              <th className="px-4 py-3 text-left">科室</th>
              <th className="px-4 py-3 text-right">消耗数量</th>
              <th className="px-4 py-3 text-right">使用次数</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {data.map((dept, idx) => (
              <tr key={idx} className="hover:bg-gray-50/50">
                <td className="px-4 py-3 font-medium">{dept.department_name}</td>
                <td className="px-4 py-3 text-right">{dept.total_quantity}</td>
                <td className="px-4 py-3 text-right">{dept.total_records}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PlanSection({ data, selectedItems, onToggle, onProcurement }: {
  data: PlanRow[]; selectedItems: Set<number>; onToggle: (id: number) => void; onProcurement: () => void;
}) {
  const highItems = data.filter(d => d.urgency === '高');
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800">采购计划辅助</h3>
        {selectedItems.size > 0 && (
          <button className="btn-warning text-sm" onClick={onProcurement}>
            <ShoppingCart size={16} /> 一键生成采购申请 ({selectedItems.size})
          </button>
        )}
      </div>
      <div className="table-container">
        <table className="w-full text-sm">
          <thead>
            <tr className="table-header">
              <th className="px-4 py-3 text-center">选择</th>
              <th className="px-4 py-3 text-left">品名</th>
              <th className="px-4 py-3 text-right">当前库存</th>
              <th className="px-4 py-3 text-right">安全库存</th>
              <th className="px-4 py-3 text-right">日均用量</th>
              <th className="px-4 py-3 text-right">建议采购量</th>
              <th className="px-4 py-3 text-center">紧急程度</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {data.map(item => (
              <tr key={item.item_id} className="hover:bg-gray-50/50">
                <td className="px-4 py-3 text-center">
                  <input type="checkbox" checked={selectedItems.has(item.item_id)}
                    onChange={() => onToggle(item.item_id)}
                    className="w-4 h-4 rounded border-gray-300 text-primary-500 focus:ring-primary-500" />
                </td>
                <td className="px-4 py-3 font-medium">{item.category_name}</td>
                <td className="px-4 py-3 text-right">
                  <span className={item.current_stock < item.safety_stock ? 'text-danger-500 font-medium' : ''}>{item.current_stock}</span>
                </td>
                <td className="px-4 py-3 text-right text-gray-500">{item.safety_stock}</td>
                <td className="px-4 py-3 text-right">{item.avg_daily_usage}</td>
                <td className="px-4 py-3 text-right font-medium">{item.suggested_quantity}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${URGENCY_STYLES[item.urgency]}`}>
                    {item.urgency}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {highItems.length > 0 && selectedItems.size === 0 && (
        <div className="mt-4 flex items-center gap-2 text-sm text-warning-600">
          <ShoppingCart size={16} />
          <span>有 {highItems.length} 项高紧急度物资需要采购，请勾选后点击"一键生成采购申请"</span>
        </div>
      )}
    </div>
  );
}
