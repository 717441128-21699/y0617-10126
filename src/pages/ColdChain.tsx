import { useState, useEffect, useCallback } from 'react';
import { Thermometer, AlertTriangle, Clock, Plus, X } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceArea, ResponsiveContainer } from 'recharts';
import { format, parseISO } from 'date-fns';
import type { ColdChainItem, TemperatureRecord } from '@shared/types';

function TempGauge({ current, min, max }: { current: number; min: number; max: number }) {
  const range = max - min || 1;
  const pct = Math.max(0, Math.min(100, ((current - min) / range) * 100));
  const inRange = current >= min && current <= max;
  return (
    <div className="relative h-2 bg-gray-200 rounded-full mt-2">
      <div className="absolute inset-y-0 left-0 bg-success-200 rounded-full" style={{ width: `${pct}%` }} />
      <div
        className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-white shadow-sm -ml-1.5"
        style={{ left: `${pct}%`, backgroundColor: inRange ? '#2EC4B6' : '#EF4444' }}
      />
    </div>
  );
}

export default function ColdChain() {
  const [items, setItems] = useState<ColdChainItem[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [records, setRecords] = useState<TemperatureRecord[]>([]);
  const [newTemp, setNewTemp] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchItems = useCallback(async () => {
    try {
      const res = await fetch('/api/cold-chain');
      const data = await res.json();
      setItems(data.map((d: any) => ({
        batch_id: d.id,
        batch_no: d.batch_no,
        category_name: d.item_name,
        current_temp: d.latest_temp ?? 0,
        temp_min: d.cold_temp_min ?? 0,
        temp_max: d.cold_temp_max ?? 0,
        is_alert: !!d.latest_is_alert,
        last_recorded: d.latest_temp_time ?? '',
      })));
    } catch { /* ignore */ }
  }, []);

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await fetch('/api/cold-chain/alerts');
      setAlerts(await res.json());
    } catch { /* ignore */ }
  }, []);

  const fetchRecords = useCallback(async (batchId: number) => {
    try {
      const res = await fetch(`/api/cold-chain/${batchId}/temp`);
      setRecords(await res.json());
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    Promise.all([fetchItems(), fetchAlerts()]).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedId) fetchRecords(selectedId);
  }, [selectedId, fetchRecords]);

  const handleAddTemp = async () => {
    if (!selectedId || !newTemp) return;
    await fetch(`/api/cold-chain/${selectedId}/temp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ temperature: parseFloat(newTemp) }),
    });
    setNewTemp('');
    fetchRecords(selectedId);
    fetchItems();
    fetchAlerts();
  };

  const selectedItem = items.find(i => i.batch_id === selectedId);
  const inRange = (item: ColdChainItem) => item.current_temp >= item.temp_min && item.current_temp <= item.temp_max;

  const chartData = records.slice(0, 50).reverse().map(r => ({
    time: format(parseISO(r.recorded_at), 'HH:mm'),
    temp: r.temperature,
    is_alert: r.is_alert,
  }));

  if (loading) return <div className="p-6 text-gray-400">加载中...</div>;

  return (
    <div className="p-6 space-y-6">
      {alerts.length > 0 && (
        <div className="bg-danger-500 text-white px-4 py-3 rounded-lg flex items-center gap-2">
          <AlertTriangle className="w-5 h-5" />
          <span className="font-medium">冷链预警：当前有 {alerts.length} 条温度异常记录</span>
        </div>
      )}

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-800">冷链监控中心</h1>
        <button onClick={() => { fetchItems(); fetchAlerts(); }} className="btn-secondary text-sm">刷新数据</button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {items.map(item => (
          <div
            key={item.batch_id}
            onClick={() => setSelectedId(selectedId === item.batch_id ? null : item.batch_id)}
            className={`card-hover p-4 cursor-pointer ${selectedId === item.batch_id ? 'ring-2 ring-primary-500' : ''}`}
          >
            <div className="flex justify-between items-start mb-2">
              <span className="font-medium text-gray-800">{item.category_name}</span>
              {item.is_alert && <span className="animate-pulse-alert bg-danger-500 text-white text-xs px-2 py-0.5 rounded-full">预警</span>}
            </div>
            <div className="text-xs text-gray-500 mb-3">批号：{item.batch_no}</div>
            <div className={`text-3xl font-bold ${inRange(item) ? 'text-success-500' : 'text-danger-500 animate-pulse-alert'}`}>
              {item.current_temp}°C
            </div>
            <div className="text-xs text-gray-400 mt-1">范围：{item.temp_min}°C ~ {item.temp_max}°C</div>
            <TempGauge current={item.current_temp} min={item.temp_min} max={item.temp_max} />
            <div className="flex items-center gap-1 text-xs text-gray-400 mt-2">
              <Clock className="w-3 h-3" />
              {item.last_recorded ? format(parseISO(item.last_recorded), 'MM-dd HH:mm') : '无记录'}
            </div>
          </div>
        ))}
      </div>

      {selectedItem && (
        <div className="card p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">{selectedItem.category_name} - {selectedItem.batch_no} 温度记录</h2>
            <button onClick={() => setSelectedId(null)}><X className="w-5 h-5 text-gray-400" /></button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" tick={{ fontSize: 12 }} />
                <YAxis domain={['dataMin - 2', 'dataMax + 2']} tick={{ fontSize: 12 }} />
                <Tooltip />
                <ReferenceArea y1={selectedItem.temp_min} y2={selectedItem.temp_max} fill="#2EC4B6" fillOpacity={0.1} />
                <Line
                  type="monotone"
                  dataKey="temp"
                  stroke="#0F4C5C"
                  strokeWidth={2}
                  dot={(props: any) => {
                    const { cx, cy, payload } = props;
                    return payload?.is_alert
                      ? <circle key={props.key} cx={cx} cy={cy} r={5} fill="#EF4444" stroke="#fff" strokeWidth={1} />
                      : <circle key={props.key} cx={cx} cy={cy} r={2} fill="#0F4C5C" />;
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-3 mt-4 items-end">
            <div className="flex-1">
              <label className="text-sm text-gray-600">记录温度</label>
              <input type="number" step="0.1" value={newTemp} onChange={e => setNewTemp(e.target.value)} className="input-field" placeholder="输入温度值" />
            </div>
            <button onClick={handleAddTemp} className="btn-primary"><Plus className="w-4 h-4" /> 添加记录</button>
          </div>
        </div>
      )}

      {alerts.length > 0 && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-danger-500" /> 最近预警记录
          </h2>
          <div className="space-y-2">
            {alerts.slice(0, 10).map((a: any) => (
              <div key={a.id} className="flex items-center justify-between p-3 bg-danger-50 rounded-lg">
                <div>
                  <span className="font-medium">{a.batch_no}</span>
                  <span className="text-sm text-gray-500 ml-2">{a.item_name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-danger-500 font-medium">{a.temperature}°C</span>
                  <span className="text-xs text-gray-400">{format(parseISO(a.recorded_at), 'MM-dd HH:mm:ss')}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
