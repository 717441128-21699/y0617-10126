import { useState, useEffect, useCallback } from 'react';
import { Plus, ClipboardCheck, CheckCircle, Save } from 'lucide-react';
import { format } from 'date-fns';
import type { StocktakeTask, StocktakeItem } from '@shared/types';

interface TaskListItem extends StocktakeTask { total_items: number; completed_items: number; }
interface TaskDetail extends StocktakeTask { items: StocktakeItem[]; }
interface ReportSummary { total_items: number; difference_count: number; surplus_count: number; shortage_count: number; total_shortage: number; }
interface ReportData { task: StocktakeTask; differences: StocktakeItem[]; summary: ReportSummary; }

type EditMap = Record<number, { actual_quantity: string; reason: string }>;

export default function Stocktake() {
  const [tasks, setTasks] = useState<TaskListItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<TaskDetail | null>(null);
  const [report, setReport] = useState<ReportData | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [scope, setScope] = useState('全库');
  const [editItems, setEditItems] = useState<EditMap>({});

  const fetchTasks = useCallback(async () => {
    const res = await fetch('/api/stocktake');
    setTasks(await res.json());
  }, []);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  useEffect(() => {
    if (!selectedId) return;
    const task = tasks.find(t => t.id === selectedId);
    if (task?.status === '已完成') {
      fetch(`/api/stocktake/${selectedId}/report`).then(r => r.json()).then(setReport);
      setDetail(null);
    } else {
      fetch(`/api/stocktake/${selectedId}`).then(r => r.json()).then(d => {
        setDetail(d);
        setReport(null);
        const edits: EditMap = {};
        d.items?.forEach((item: StocktakeItem) => {
          edits[item.id] = { actual_quantity: item.actual_quantity?.toString() ?? '', reason: item.reason ?? '' };
        });
        setEditItems(edits);
      });
    }
  }, [selectedId, tasks]);

  const handleCreate = async () => {
    await fetch('/api/stocktake', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scope }),
    });
    setShowModal(false); setScope('全库'); fetchTasks();
  };

  const handleSubmitItem = async (taskId: number, itemId: number) => {
    const edit = editItems[itemId];
    if (!edit || edit.actual_quantity === '') return;
    await fetch(`/api/stocktake/${taskId}/item`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stocktake_item_id: itemId, actual_quantity: Number(edit.actual_quantity), reason: edit.reason || undefined }),
    });
    setDetail(await (await fetch(`/api/stocktake/${taskId}`)).json());
  };

  const handleComplete = async (taskId: number) => {
    if (!confirm('确认完成盘点？完成后将无法修改。')) return;
    await fetch(`/api/stocktake/${taskId}/complete`, { method: 'PUT' });
    setSelectedId(null); setDetail(null); setReport(null); fetchTasks();
  };

  return (
    <div className="p-6 h-full flex gap-6">
      <div className="w-72 shrink-0">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">盘点任务</h2>
          <button className="btn-primary text-sm" onClick={() => setShowModal(true)}>
            <Plus size={16} /> 新建盘点
          </button>
        </div>
        <div className="space-y-2">
          {tasks.map(task => (
            <div key={task.id} onClick={() => setSelectedId(task.id)}
              className={`card-hover p-3 cursor-pointer ${selectedId === task.id ? 'ring-2 ring-primary-500' : ''}`}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">盘点 #{task.id}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${task.status === '进行中' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                  {task.status}
                </span>
              </div>
              <div className="text-xs text-gray-500 mt-1">{task.scope} · {format(new Date(task.created_at), 'MM-dd HH:mm')}</div>
              <div className="text-xs text-gray-400 mt-1">已盘 {task.completed_items}/{task.total_items} 项</div>
            </div>
          ))}
          {tasks.length === 0 && <div className="text-center text-gray-400 py-8 text-sm">暂无盘点任务</div>}
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {!selectedId ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            <div className="text-center">
              <ClipboardCheck size={48} className="mx-auto mb-3 opacity-30" />
              <p>请选择左侧盘点任务查看详情</p>
            </div>
          </div>
        ) : detail ? (
          <ActiveTaskDetail detail={detail} editItems={editItems} setEditItems={setEditItems}
            onSubmitItem={handleSubmitItem} onComplete={handleComplete} />
        ) : report ? (
          <CompletedReport report={report} />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400">加载中...</div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="card p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">新建盘点任务</h3>
            <label className="block text-sm text-gray-600 mb-2">盘点范围</label>
            <select className="select-field mb-4" value={scope} onChange={e => setScope(e.target.value)}>
              <option value="全库">全库</option>
              <option value="耗材">耗材</option>
              <option value="药品">药品</option>
            </select>
            <div className="flex justify-end gap-2">
              <button className="btn-secondary text-sm" onClick={() => setShowModal(false)}>取消</button>
              <button className="btn-primary text-sm" onClick={handleCreate}>确认创建</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ActiveTaskDetail({ detail, editItems, setEditItems, onSubmitItem, onComplete }: {
  detail: TaskDetail; editItems: EditMap;
  setEditItems: React.Dispatch<React.SetStateAction<EditMap>>;
  onSubmitItem: (taskId: number, itemId: number) => void;
  onComplete: (taskId: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">盘点 #{detail.id} · {detail.scope}</h2>
        <button className="btn-primary text-sm" onClick={() => onComplete(detail.id)}>
          <CheckCircle size={16} /> 完成盘点
        </button>
      </div>
      <div className="table-container">
        <table className="w-full text-sm">
          <thead>
            <tr className="table-header">
              <th className="px-4 py-3 text-left">批号</th>
              <th className="px-4 py-3 text-left">品名</th>
              <th className="px-4 py-3 text-left">库位</th>
              <th className="px-4 py-3 text-right">系统数量</th>
              <th className="px-4 py-3 text-right">实际数量</th>
              <th className="px-4 py-3 text-right">差异</th>
              <th className="px-4 py-3 text-left">差异原因</th>
              <th className="px-4 py-3 text-center">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {detail.items.map(item => {
              const edit = editItems[item.id] || { actual_quantity: '', reason: '' };
              const diff = edit.actual_quantity !== '' ? Number(edit.actual_quantity) - item.system_quantity : null;
              return (
                <tr key={item.id} className="hover:bg-gray-50/50">
                  <td className="px-4 py-3 font-mono text-xs">{item.batch_no}</td>
                  <td className="px-4 py-3">{item.category_name}</td>
                  <td className="px-4 py-3 text-gray-500">{item.location}</td>
                  <td className="px-4 py-3 text-right">{item.system_quantity}</td>
                  <td className="px-4 py-3">
                    <input type="number" className="input-field w-20 text-right" value={edit.actual_quantity}
                      onChange={e => setEditItems(prev => ({ ...prev, [item.id]: { ...prev[item.id], actual_quantity: e.target.value } }))} />
                  </td>
                  <td className={`px-4 py-3 text-right font-medium ${diff !== null && diff !== 0 ? 'text-danger-500' : 'text-gray-400'}`}>
                    {diff !== null ? (diff > 0 ? `+${diff}` : diff) : '-'}
                  </td>
                  <td className="px-4 py-3">
                    <input type="text" className="input-field w-28" value={edit.reason}
                      onChange={e => setEditItems(prev => ({ ...prev, [item.id]: { ...prev[item.id], reason: e.target.value } }))} />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button className="btn-secondary text-xs px-2 py-1" onClick={() => onSubmitItem(detail.id, item.id)}>
                      <Save size={12} /> 提交
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CompletedReport({ report }: { report: ReportData }) {
  const { summary, differences } = report;
  return (
    <div>
      <h2 className="text-lg font-semibold mb-4">盘点 #{report.task.id} 差异报告</h2>
      <div className="grid grid-cols-4 gap-4 mb-6">
        <SummaryCard label="盘点总数" value={summary.total_items} color="text-primary-500" />
        <SummaryCard label="差异数" value={summary.difference_count} color="text-warning-500" />
        <SummaryCard label="盘盈" value={summary.surplus_count} color="text-success-500" />
        <SummaryCard label="盘亏" value={summary.shortage_count} color="text-danger-500" />
      </div>
      <div className="table-container">
        <table className="w-full text-sm">
          <thead>
            <tr className="table-header">
              <th className="px-4 py-3 text-left">批号</th>
              <th className="px-4 py-3 text-left">品名</th>
              <th className="px-4 py-3 text-right">系统数量</th>
              <th className="px-4 py-3 text-right">实际数量</th>
              <th className="px-4 py-3 text-right">差异</th>
              <th className="px-4 py-3 text-left">原因</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {differences.map(item => (
              <tr key={item.id} className="hover:bg-gray-50/50">
                <td className="px-4 py-3 font-mono text-xs">{item.batch_no}</td>
                <td className="px-4 py-3">{item.category_name}</td>
                <td className="px-4 py-3 text-right">{item.system_quantity}</td>
                <td className="px-4 py-3 text-right">{item.actual_quantity}</td>
                <td className={`px-4 py-3 text-right font-medium ${item.difference && item.difference < 0 ? 'text-danger-500' : 'text-success-500'}`}>
                  {item.difference && item.difference > 0 ? `+${item.difference}` : item.difference}
                </td>
                <td className="px-4 py-3 text-gray-500">{item.reason || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="card p-4">
      <div className="text-sm text-gray-500">{label}</div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}
