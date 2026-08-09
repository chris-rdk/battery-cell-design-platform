'use client';

import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import type { TestReport } from '@/lib/types';
import { FileBarChart, Download, Search, Filter, Clock, CheckCircle2, AlertCircle, Beaker } from 'lucide-react';
import { useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart,
} from 'recharts';

const tooltipStyle = {
  backgroundColor: 'oklch(0.17 0.012 240)',
  border: '1px solid oklch(0.28 0.015 240)',
  borderRadius: '6px', fontSize: '11px', color: 'oklch(0.9 0.01 240)', padding: '6px 10px',
};

const testTypeLabels: Record<string, string> = {
  charge_discharge: '充放电测试',
  internal_resistance: '内阻测试',
  airtight: '气密测试',
  electrical_performance: '电性能测试',
};

const reportTypeLabels: Record<string, string> = {
  capacity_fade: '容量衰减分析',
  dq_dv: 'dQ/dV 分析',
  dcir_cycle: 'DCIR vs 循环',
  comprehensive: '综合分析报告',
};

export function ReportsPage() {
  const { testRecords, reports, designs, generateReport } = useStore();
  const [tab, setTab] = useState<'records' | 'reports'>('records');
  const [search, setSearch] = useState('');
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [genForm, setGenForm] = useState<{ schemeId: string; type: TestReport['type'] }>({
    schemeId: '',
    type: 'comprehensive',
  });

  const filteredRecords = testRecords.filter((r) =>
    r.cellCode.toLowerCase().includes(search.toLowerCase()) ||
    r.batchCode.toLowerCase().includes(search.toLowerCase())
  );

  const report = reports.find((r) => r.id === selectedReport);

  const handleGenerate = () => {
    if (!genForm.schemeId) return;
    const created = generateReport(genForm.schemeId, genForm.type);
    if (created) {
      setSelectedReport(created.id);
      setTab('reports');
    }
    setGenForm({ schemeId: '', type: 'comprehensive' });
  };

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col overflow-hidden">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-6">
        <div>
          <h1 className="text-lg font-bold text-foreground">检测报告</h1>
          <p className="text-[11px] text-muted-foreground">检测数据自动采集、处理与报告生成</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 px-6 pt-3 border-b border-border">
        <button onClick={() => setTab('records')}
          className={cn('px-4 py-2 text-sm font-medium border-b-2 transition-colors',
            tab === 'records' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground')}>
          检测数据 ({testRecords.length})
        </button>
        <button onClick={() => setTab('reports')}
          className={cn('px-4 py-2 text-sm font-medium border-b-2 transition-colors',
            tab === 'reports' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground')}>
          分析报告 ({reports.length})
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {tab === 'records' ? (
          <>
            {/* Records List */}
            <div className="flex-1 overflow-y-auto">
              <div className="p-4">
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                    placeholder="搜索电芯码/批次码..."
                    className="w-full h-9 pl-10 pr-4 rounded-lg glass-panel text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
                </div>

                {/* Stats */}
                <div className="grid grid-cols-4 gap-3 mb-4">
                  <div className="p-3 rounded-lg glass-panel text-center">
                    <div className="text-lg font-bold font-mono text-foreground">{testRecords.length}</div>
                    <div className="text-[10px] text-muted-foreground">总检测数</div>
                  </div>
                  <div className="p-3 rounded-lg glass-panel text-center">
                    <div className="text-lg font-bold font-mono text-green-400">{testRecords.filter((r) => r.status === 'pass').length}</div>
                    <div className="text-[10px] text-muted-foreground">合格</div>
                  </div>
                  <div className="p-3 rounded-lg glass-panel text-center">
                    <div className="text-lg font-bold font-mono text-red-400">{testRecords.filter((r) => r.status === 'fail').length}</div>
                    <div className="text-[10px] text-muted-foreground">不合格</div>
                  </div>
                  <div className="p-3 rounded-lg glass-panel text-center">
                    <div className="text-lg font-bold font-mono text-foreground">
                      {testRecords.length > 0 ? Math.round((testRecords.filter((r) => r.status === 'pass').length / testRecords.length) * 100) : 0}%
                    </div>
                    <div className="text-[10px] text-muted-foreground">良率</div>
                  </div>
                </div>

                {/* Table */}
                <div className="rounded-lg glass-panel overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border bg-secondary/30">
                        <th className="text-left px-4 py-2 text-muted-foreground font-medium">电芯码</th>
                        <th className="text-left px-4 py-2 text-muted-foreground font-medium">批次码</th>
                        <th className="text-left px-4 py-2 text-muted-foreground font-medium">测试类型</th>
                        <th className="text-left px-4 py-2 text-muted-foreground font-medium">测试日期</th>
                        <th className="text-center px-4 py-2 text-muted-foreground font-medium">状态</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredRecords.slice(0, 30).map((rec) => (
                        <tr key={rec.id} className="hover:bg-secondary/20">
                          <td className="px-4 py-2 font-mono text-foreground">{rec.cellCode}</td>
                          <td className="px-4 py-2 font-mono text-muted-foreground">{rec.batchCode}</td>
                          <td className="px-4 py-2 text-foreground">{testTypeLabels[rec.testType] || rec.testType}</td>
                          <td className="px-4 py-2 font-mono text-muted-foreground">{new Date(rec.testDate).toLocaleDateString('zh-CN')}</td>
                          <td className="px-4 py-2 text-center">
                            {rec.status === 'pass' ? <CheckCircle2 className="w-4 h-4 text-green-400 inline" /> :
                             rec.status === 'fail' ? <AlertCircle className="w-4 h-4 text-red-400 inline" /> :
                             <Clock className="w-4 h-4 text-muted-foreground inline" />}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Reports */}
            <div className="w-80 border-r border-border overflow-y-auto">
              <div className="p-3 space-y-2">
                {/* Generate */}
                <div className="p-3 rounded-lg bg-secondary/30 border border-border space-y-2">
                  <div className="text-xs font-semibold text-foreground">生成报告</div>
                  <select value={genForm.schemeId} onChange={(e) => setGenForm((f) => ({ ...f, schemeId: e.target.value }))}
                    className="w-full h-8 px-2 rounded glass-panel text-xs text-foreground focus:outline-none">
                    <option value="">选择方案...</option>
                    {designs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                  <select value={genForm.type} onChange={(e) => setGenForm((f) => ({ ...f, type: e.target.value as typeof genForm.type }))}
                    className="w-full h-8 px-2 rounded glass-panel text-xs text-foreground focus:outline-none">
                    {Object.entries(reportTypeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <button onClick={handleGenerate} disabled={!genForm.schemeId}
                    className="w-full py-1.5 rounded text-xs bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
                    生成报告
                  </button>
                </div>

                {reports.map((r) => (
                  <button key={r.id} onClick={() => setSelectedReport(r.id)}
                    className={cn('w-full text-left p-3 rounded-lg border transition-all',
                      selectedReport === r.id ? 'bg-primary/10 border-primary/30' : 'bg-card border-border hover:border-primary/20')}>
                    <div className="text-xs font-semibold text-foreground mb-1">{r.title}</div>
                    <div className="text-[10px] text-muted-foreground">{r.schemeName} · {new Date(r.generatedAt).toLocaleDateString('zh-CN')}</div>
                  </button>
                ))}
                {reports.length === 0 && (
                  <div className="py-8 text-center text-xs text-muted-foreground">暂无报告，请先选择方案生成</div>
                )}
              </div>
            </div>

            {/* Report Detail */}
            <div className="flex-1 overflow-y-auto p-6">
              {!report ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <div className="text-center">
                    <FileBarChart className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>选择或生成一份报告</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-5 max-w-4xl">
                  <div>
                    <h2 className="text-lg font-bold text-foreground">{report.title}</h2>
                    <p className="text-sm text-muted-foreground mt-1">{report.schemeName} · {report.projectName}</p>
                  </div>

                  {/* Summary */}
                  <div className="grid grid-cols-4 gap-3">
                    {Object.entries(report.summary).map(([k, v]) => (
                      <div key={k} className="p-3 rounded-lg glass-panel text-center">
                        <div className="text-[10px] text-muted-foreground mb-1">{k}</div>
                        <div className="text-sm font-bold font-mono text-foreground">{String(v)}</div>
                      </div>
                    ))}
                  </div>

                  {/* Capacity Chart */}
                  <div className="rounded-lg glass-panel p-4">
                    <h3 className="text-sm font-semibold text-foreground mb-3">容量保持率 vs 循环次数</h3>
                    <div className="h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={report.dataPoints} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                          <defs>
                            <linearGradient id="capGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.01 240)" />
                          <XAxis dataKey="cycle" tick={{ fontSize: 9, fill: 'oklch(0.55 0.02 240)' }} axisLine={{ stroke: 'oklch(0.25 0.01 240)' }} label={{ value: '循环次数', position: 'insideBottom', offset: -2, fontSize: 9, fill: 'oklch(0.5 0.02 240)' }} />
                          <YAxis domain={[75, 105]} tick={{ fontSize: 9, fill: 'oklch(0.55 0.02 240)' }} axisLine={{ stroke: 'oklch(0.25 0.01 240)' }} label={{ value: '%', position: 'insideLeft', fontSize: 9, fill: 'oklch(0.5 0.02 240)' }} />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Area type="monotone" dataKey="capacity" stroke="#22c55e" strokeWidth={2} fill="url(#capGrad)" name="容量保持率" dot={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* DCIR Chart */}
                  <div className="rounded-lg glass-panel p-4">
                    <h3 className="text-sm font-semibold text-foreground mb-3">DCIR vs 循环次数</h3>
                    <div className="h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={report.dataPoints} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.01 240)" />
                          <XAxis dataKey="cycle" tick={{ fontSize: 9, fill: 'oklch(0.55 0.02 240)' }} axisLine={{ stroke: 'oklch(0.25 0.01 240)' }} />
                          <YAxis tick={{ fontSize: 9, fill: 'oklch(0.55 0.02 240)' }} axisLine={{ stroke: 'oklch(0.25 0.01 240)' }} label={{ value: 'mΩ', position: 'insideLeft', fontSize: 9, fill: 'oklch(0.5 0.02 240)' }} />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Line type="monotone" dataKey="dcir" stroke="#f59e0b" strokeWidth={2} name="DCIR" dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ReportsPage;
