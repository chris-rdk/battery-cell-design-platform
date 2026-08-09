'use client';

import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import {
  Send, Package, Clock, CheckCircle2, AlertCircle, XCircle,
  Plus, ChevronRight, Factory, ClipboardList,
} from 'lucide-react';
import { useState } from 'react';

const statusConfig = {
  pending: { label: '待推送', color: '#94a3b8', icon: Clock },
  pushed: { label: '已推送', color: '#3b82f6', icon: Send },
  in_production: { label: '试制中', color: '#f59e0b', icon: Factory },
  completed: { label: '已完成', color: '#22c55e', icon: CheckCircle2 },
  failed: { label: '失败', color: '#ef4444', icon: XCircle },
};

export function TrialPage() {
  const { designs, workOrders, pushToTrial, updateWorkOrderStatus } = useStore();
  const [showPushDialog, setShowPushDialog] = useState(false);
  const [pushForm, setPushForm] = useState({
    schemeId: '', quantity: 50, targetSystem: 'MES' as 'PTO' | 'MES', notes: '',
  });
  const [selectedWO, setSelectedWO] = useState<string | null>(null);

  const selectedWorkOrder = workOrders.find((wo) => wo.id === selectedWO);

  const handlePush = () => {
    if (!pushForm.schemeId) return;
    pushToTrial(pushForm.schemeId, pushForm.quantity, pushForm.targetSystem, pushForm.notes);
    setShowPushDialog(false);
    setPushForm({ schemeId: '', quantity: 50, targetSystem: 'MES', notes: '' });
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <div className="h-14 flex items-center justify-between px-6 border-b border-border flex-shrink-0">
        <div>
          <h1 className="text-lg font-bold text-foreground">推送试制</h1>
          <p className="text-[11px] text-muted-foreground">设计方案推送至 PTO/MES 系统，实现设计端→试制端闭环</p>
        </div>
        <button
          onClick={() => setShowPushDialog(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90"
        >
          <Send className="w-4 h-4" /> 推送新方案
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Work Order List */}
        <div className="w-96 border-r border-border overflow-y-auto">
          <div className="p-3 space-y-2">
            {workOrders.map((wo) => {
              const conf = statusConfig[wo.status];
              const Icon = conf.icon;
              return (
                <button
                  key={wo.id}
                  onClick={() => setSelectedWO(wo.id)}
                  className={cn(
                    'w-full text-left p-3 rounded-lg border transition-all',
                    selectedWO === wo.id ? 'bg-primary/10 border-primary/30' : 'bg-card border-border hover:border-primary/20'
                  )}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-mono font-bold text-foreground">{wo.orderNo}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1" style={{ background: `${conf.color}20`, color: conf.color }}>
                      <Icon className="w-3 h-3" /> {conf.label}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-foreground mb-1">{wo.schemeName}</div>
                  <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                    <span>{wo.projectName}</span>
                    <span>数量: {wo.quantity}</span>
                    <span>→ {wo.targetSystem}</span>
                  </div>
                </button>
              );
            })}
            {workOrders.length === 0 && (
              <div className="py-12 text-center text-sm text-muted-foreground">暂无试制工单</div>
            )}
          </div>
        </div>

        {/* Work Order Detail */}
        <div className="flex-1 overflow-y-auto p-6">
          {!selectedWorkOrder ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <div className="text-center">
                <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>选择一个工单查看详情</p>
              </div>
            </div>
          ) : (
            <div className="space-y-5 max-w-4xl">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-foreground">{selectedWorkOrder.orderNo}</h2>
                    <span className="text-xs px-2 py-0.5 rounded" style={{
                      background: `${statusConfig[selectedWorkOrder.status].color}20`,
                      color: statusConfig[selectedWorkOrder.status].color,
                    }}>
                      {statusConfig[selectedWorkOrder.status].label}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{selectedWorkOrder.schemeName} - {selectedWorkOrder.projectName}</p>
                </div>
                <div className="flex gap-2">
                  {selectedWorkOrder.status === 'pushed' && (
                    <button onClick={() => updateWorkOrderStatus(selectedWorkOrder.id, 'in_production')}
                      className="px-3 py-1.5 rounded-md text-xs bg-primary/15 text-primary hover:bg-primary/25 transition-colors">
                      开始试制
                    </button>
                  )}
                  {selectedWorkOrder.status === 'in_production' && (
                    <button onClick={() => updateWorkOrderStatus(selectedWorkOrder.id, 'completed')}
                      className="px-3 py-1.5 rounded-md text-xs bg-green-500/15 text-green-400 hover:bg-green-500/25 transition-colors">
                      标记完成
                    </button>
                  )}
                </div>
              </div>

              {/* Info Grid */}
              <div className="grid grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-card border border-border">
                  <div className="text-[10px] text-muted-foreground mb-1">试制数量</div>
                  <div className="text-lg font-bold font-mono text-foreground">{selectedWorkOrder.quantity}</div>
                </div>
                <div className="p-3 rounded-lg bg-card border border-border">
                  <div className="text-[10px] text-muted-foreground mb-1">目标系统</div>
                  <div className="text-lg font-bold font-mono text-foreground">{selectedWorkOrder.targetSystem}</div>
                </div>
                <div className="p-3 rounded-lg bg-card border border-border">
                  <div className="text-[10px] text-muted-foreground mb-1">推送时间</div>
                  <div className="text-xs font-mono text-foreground">{selectedWorkOrder.pushedAt ? new Date(selectedWorkOrder.pushedAt).toLocaleString('zh-CN') : '-'}</div>
                </div>
                <div className="p-3 rounded-lg bg-card border border-border">
                  <div className="text-[10px] text-muted-foreground mb-1">完成时间</div>
                  <div className="text-xs font-mono text-foreground">{selectedWorkOrder.completedAt ? new Date(selectedWorkOrder.completedAt).toLocaleString('zh-CN') : '-'}</div>
                </div>
              </div>

              {/* BOM */}
              {selectedWorkOrder.bomItems.length > 0 && (
                <div className="rounded-lg bg-card border border-border overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-border flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-primary" />
                    <h3 className="text-sm font-semibold text-foreground">物料清单 (BOM)</h3>
                  </div>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border bg-secondary/30">
                        <th className="text-left px-4 py-2 text-muted-foreground font-medium">物料名称</th>
                        <th className="text-left px-4 py-2 text-muted-foreground font-medium">规格</th>
                        <th className="text-right px-4 py-2 text-muted-foreground font-medium">数量</th>
                        <th className="text-left px-4 py-2 text-muted-foreground font-medium">供应商</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {selectedWorkOrder.bomItems.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-2 text-foreground">{item.name}</td>
                          <td className="px-4 py-2 text-muted-foreground font-mono">{item.specification}</td>
                          <td className="px-4 py-2 text-right font-mono text-foreground">{item.quantity} {item.unit}</td>
                          <td className="px-4 py-2 text-muted-foreground">{item.supplier}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Process Params */}
              {selectedWorkOrder.processParams.length > 0 && (
                <div className="rounded-lg bg-card border border-border overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-border flex items-center gap-2">
                    <Factory className="w-4 h-4 text-primary" />
                    <h3 className="text-sm font-semibold text-foreground">关键工艺参数</h3>
                  </div>
                  <div className="p-4 space-y-3">
                    {selectedWorkOrder.processParams.map((pp) => (
                      <div key={pp.id}>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-foreground">{pp.name}</span>
                          <span className="font-mono text-foreground">{pp.targetValue} {pp.unit}</span>
                        </div>
                        <div className="relative h-2 rounded-full bg-secondary overflow-hidden">
                          <div className="absolute h-full rounded-full bg-primary/20"
                            style={{ left: `${(pp.minThreshold / (pp.maxThreshold * 1.2)) * 100}%`, width: `${((pp.maxThreshold - pp.minThreshold) / (pp.maxThreshold * 1.2)) * 100}%` }} />
                          <div className="absolute top-0 h-full w-0.5 bg-primary"
                            style={{ left: `${(pp.targetValue / (pp.maxThreshold * 1.2)) * 100}%` }} />
                        </div>
                        <div className="flex justify-between text-[9px] text-muted-foreground mt-0.5 font-mono">
                          <span>min: {pp.minThreshold}</span>
                          <span>max: {pp.maxThreshold}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Test Plan */}
              <div className="rounded-lg bg-card border border-border overflow-hidden">
                <div className="px-4 py-2.5 border-b border-border flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">检测计划</h3>
                </div>
                <div className="divide-y divide-border">
                  {selectedWorkOrder.testPlan.map((tp) => (
                    <div key={tp.id} className="flex items-center justify-between px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className={cn('text-[10px] px-1.5 py-0.5 rounded font-mono font-bold',
                          tp.type === 'PCC' ? 'bg-blue-500/15 text-blue-400' : 'bg-purple-500/15 text-purple-400'
                        )}>
                          {tp.type}
                        </span>
                        <span className="text-xs text-foreground">{tp.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {tp.result && <span className="text-[10px] text-muted-foreground font-mono">{tp.result}</span>}
                        {tp.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-green-400" />
                        ) : (
                          <Clock className="w-4 h-4 text-muted-foreground" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Notes */}
              {selectedWorkOrder.notes && (
                <div className="p-3 rounded-lg bg-secondary/30 border border-border/50">
                  <div className="text-[10px] text-muted-foreground mb-1">备注</div>
                  <div className="text-xs text-foreground">{selectedWorkOrder.notes}</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Push Dialog */}
      {showPushDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-[480px] rounded-xl bg-card border border-border p-6 space-y-4">
            <h3 className="text-lg font-bold text-foreground">推送方案至试制</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">选择设计方案</label>
                <select
                  value={pushForm.schemeId}
                  onChange={(e) => setPushForm((f) => ({ ...f, schemeId: e.target.value }))}
                  className="w-full h-9 px-3 rounded-md bg-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                >
                  <option value="">请选择...</option>
                  {designs.map((d) => (
                    <option key={d.id} value={d.id}>{d.name} ({d.chemistry})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">试制数量</label>
                  <input type="number" value={pushForm.quantity} onChange={(e) => setPushForm((f) => ({ ...f, quantity: Number(e.target.value) }))}
                    className="w-full h-9 px-3 rounded-md bg-secondary border border-border text-sm text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary/50" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">目标系统</label>
                  <select value={pushForm.targetSystem} onChange={(e) => setPushForm((f) => ({ ...f, targetSystem: e.target.value as 'PTO' | 'MES' }))}
                    className="w-full h-9 px-3 rounded-md bg-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50">
                    <option value="MES">MES 系统</option>
                    <option value="PTO">PTO 试制工段</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">备注</label>
                <textarea value={pushForm.notes} onChange={(e) => setPushForm((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full h-20 px-3 py-2 rounded-md bg-secondary border border-border text-sm text-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
                  placeholder="试制注意事项..." />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowPushDialog(false)}
                className="px-4 py-2 rounded-md text-sm text-muted-foreground hover:bg-secondary transition-colors">取消</button>
              <button onClick={handlePush} disabled={!pushForm.schemeId}
                className="px-4 py-2 rounded-md text-sm bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed">
                确认推送
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TrialPage;
