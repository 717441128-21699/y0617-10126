import { useState } from 'react';
import { Search } from 'lucide-react';
import { format } from 'date-fns';
import type { TraceRecord } from '@shared/types';

type SearchMode = 'batch' | 'patient';

const EVENT_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  '入库': { bg: 'bg-green-100', text: 'text-green-700', label: '入库' },
  '储存': { bg: 'bg-blue-100', text: 'text-blue-700', label: '储存' },
  '出库': { bg: 'bg-orange-100', text: 'text-orange-700', label: '出库' },
  '患者': { bg: 'bg-red-100', text: 'text-red-700', label: '患者' },
};

export default function Trace() {
  const [mode, setMode] = useState<SearchMode>('batch');
  const [keyword, setKeyword] = useState('');
  const [events, setEvents] = useState<TraceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [batchInfo, setBatchInfo] = useState<Record<string, any> | null>(null);
  const [patientInfo, setPatientInfo] = useState<Record<string, any> | null>(null);

  const handleSearch = async () => {
    if (!keyword.trim()) return;
    setLoading(true);
    setSearched(true);
    setBatchInfo(null);
    setPatientInfo(null);

    try {
      if (mode === 'batch') {
        const res = await fetch(`/api/trace/batch/${keyword.trim()}`);
        if (!res.ok) { setEvents([]); return; }
        const data = await res.json();
        setBatchInfo(data.batch);
        const allEvents: TraceRecord[] = [];
        (data.inbound || []).forEach((r: any) => {
          allEvents.push({ event_type: '入库', event_date: r.inbound_date, details: { 批号: data.batch?.batch_no, 品名: data.batch?.item_name, 入库数量: r.verified_quantity, 验证人: r.verifier } });
        });
        (data.temperature || []).forEach((r: any) => {
          allEvents.push({ event_type: '储存', event_date: r.recorded_at, details: { 温度: `${r.temperature}℃`, 设备: r.device_id, 状态: r.is_alert ? '异常' : '正常' } });
        });
        (data.outbound || []).forEach((r: any) => {
          allEvents.push({ event_type: '出库', event_date: r.outbound_date, details: { 科室: r.department_name, 患者: r.patient_name, 数量: r.quantity, 用途: r.purpose } });
        });
        allEvents.sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
        setEvents(allEvents);
      } else {
        const res = await fetch(`/api/trace/patient/${keyword.trim()}`);
        if (!res.ok) { setEvents([]); return; }
        const data = await res.json();
        setPatientInfo(data.patient);
        const allEvents: TraceRecord[] = (data.records || []).map((r: any) => ({
          event_type: '患者', event_date: r.outbound_date,
          details: { 品名: r.item_name, 批号: r.batch_no, 数量: r.quantity, 科室: r.department_name, 用途: r.purpose },
        }));
        allEvents.sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
        setEvents(allEvents);
      }
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <div className="p-6">
      <div className="card p-6 mb-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button onClick={() => { setMode('batch'); setSearched(false); }}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${mode === 'batch' ? 'bg-white text-primary-500 shadow-sm' : 'text-gray-500'}`}>
              按批号追溯
            </button>
            <button onClick={() => { setMode('patient'); setSearched(false); }}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${mode === 'patient' ? 'bg-white text-primary-500 shadow-sm' : 'text-gray-500'}`}>
              按患者追溯
            </button>
          </div>
        </div>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              className="input-field pl-10"
              placeholder={mode === 'batch' ? '请输入批号' : '请输入患者ID'}
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>
          <button className="btn-primary" onClick={handleSearch} disabled={loading}>
            <Search size={16} /> {loading ? '查询中...' : '查询'}
          </button>
        </div>
      </div>

      {batchInfo && (
        <div className="card p-4 mb-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-2">批次信息</h3>
          <div className="grid grid-cols-4 gap-3 text-sm">
            <div><span className="text-gray-400">批号：</span>{batchInfo.batch_no}</div>
            <div><span className="text-gray-400">品名：</span>{batchInfo.item_name}</div>
            <div><span className="text-gray-400">供应商：</span>{batchInfo.supplier_name}</div>
            <div><span className="text-gray-400">当前库存：</span>{batchInfo.quantity}</div>
          </div>
        </div>
      )}

      {patientInfo && (
        <div className="card p-4 mb-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-2">患者信息</h3>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div><span className="text-gray-400">患者ID：</span>{patientInfo.patient_id}</div>
            <div><span className="text-gray-400">姓名：</span>{patientInfo.patient_name}</div>
            <div><span className="text-gray-400">使用次数：</span>{patientInfo.usage_count}</div>
          </div>
        </div>
      )}

      {searched && events.length === 0 && !loading && (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400">
          <Search size={48} className="mb-3 opacity-30" />
          <p className="text-lg">未找到相关记录</p>
          <p className="text-sm mt-1">请检查输入的{mode === 'batch' ? '批号' : '患者ID'}是否正确</p>
        </div>
      )}

      {events.length > 0 && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-6">追溯时间线</h3>
          <div className="relative">
            <div className="absolute left-5 top-2 bottom-2 w-0.5 bg-gray-200" />
            <div className="space-y-6">
              {events.map((event, idx) => {
                const style = EVENT_STYLES[event.event_type] || EVENT_STYLES['储存'];
                return (
                  <div key={idx} className="relative flex gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 z-10 ${style.bg}`}>
                      <span className={`text-xs font-bold ${style.text}`}>{style.label.charAt(0)}</span>
                    </div>
                    <div className="flex-1 bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className={`${style.bg} ${style.text} text-xs font-medium px-2 py-0.5 rounded-full`}>
                          {style.label}
                        </span>
                        <span className="text-xs text-gray-400">
                          {format(new Date(event.event_date), 'yyyy-MM-dd HH:mm')}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {Object.entries(event.details).map(([key, value]) => (
                          <div key={key} className="text-sm">
                            <span className="text-gray-400">{key}：</span>
                            <span className="text-gray-700">{String(value)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
