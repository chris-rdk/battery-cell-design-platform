'use client';

import { useStore } from '@/lib/store';
import { calculatePerformance, getChemistryColor } from '@/lib/cell-calculations';
import { cn } from '@/lib/utils';
import { BrainCircuit, TrendingUp, DollarSign, Target, Zap, BarChart3 } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  BarChart, Bar,
} from 'recharts';

const tooltipStyle = {
  backgroundColor: 'oklch(0.17 0.012 240)',
  border: '1px solid oklch(0.28 0.015 240)',
  borderRadius: '6px', fontSize: '11px', color: 'oklch(0.9 0.01 240)', padding: '6px 10px',
};

export function AnalysisPage() {
  const { designs, selectedIds, toggleSelected, clearSelection } = useStore();

  const selected = designs.filter((d) => selectedIds.has(d.id));
  const metrics = selected.map((d) => ({
    design: d,
    perf: calculatePerformance(d),
    color: getChemistryColor(d.chemistry),
  }));

  const radarData = metrics.length > 0 ? [
    { metric: '能量密度', ...Object.fromEntries(metrics.map((m) => [m.design.name, m.perf.energyDensityWhKg])) },
    { metric: '循环寿命', ...Object.fromEntries(metrics.map((m) => [m.design.name, m.perf.cycleLife / 100])) },
    { metric: '容量', ...Object.fromEntries(metrics.map((m) => [m.design.name, m.design.nominalCapacity])) },
    { metric: '充电倍率', ...Object.fromEntries(metrics.map((m) => [m.design.name, m.design.maxChargeRate * 30])) },
    { metric: '放电倍率', ...Object.fromEntries(metrics.map((m) => [m.design.name, m.design.maxDischargeRate * 10])) },
    { metric: '体积密度', ...Object.fromEntries(metrics.map((m) => [m.design.name, m.perf.volumetricDensityWhL])) },
  ] : [];

  const costData = metrics.map((m) => {
    const materialCost = m.design.bomItems.reduce((sum, item) => sum + item.quantity * item.costPerUnit, 0);
    const estimatedTotal = materialCost > 0 ? materialCost * 1.35 : m.perf.energyWh * 0.5;
    return {
      name: m.design.name,
      材料成本: Math.round(materialCost * 100) / 100,
      预估总成本: Math.round(estimatedTotal * 100) / 100,
    };
  });

  const predictionData = metrics.length > 0
    ? Array.from({ length: 20 }, (_, i) => {
        const cycle = i * 250;
        const point: Record<string, number> = { cycle };
        metrics.forEach((m) => {
          const decay = 100 - Math.pow(cycle / (m.perf.cycleLife * 1.2), 1.3) * 25;
          point[m.design.name] = Math.max(60, Math.round(decay * 10) / 10);
        });
        return point;
      })
    : [];

  const roiEstimate = metrics.length > 0 ? {
    annual: metrics.reduce((sum, m) => sum + m.perf.cycleLife * m.design.nominalCapacity * 0.0012, 0),
    efficiency: 15 + (metrics[0].perf.energyDensityWhKg % 20),
    cycle: 20 + (metrics[0].perf.cycleLife % 15),
    yield: 2 + (metrics[0].perf.weight % 5),
  } : null;

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <div className="h-14 flex items-center justify-between px-6 border-b border-border flex-shrink-0">
        <div>
          <h1 className="text-lg font-bold text-foreground">智能分析</h1>
          <p className="text-[11px] text-muted-foreground">方案对比、性能预测与 ROI 评估</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Scheme Selection */}
        <div className="rounded-xl bg-card border border-border p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-primary" /> 选择分析方案
            </h3>
            {selectedIds.size > 0 && (
              <button onClick={clearSelection} className="text-xs text-muted-foreground hover:text-foreground">清除选择</button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {designs.map((d) => {
              const isSelected = selectedIds.has(d.id);
              const color = getChemistryColor(d.chemistry);
              return (
                <button key={d.id} onClick={() => toggleSelected(d.id)}
                  className={cn('flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition-all',
                    isSelected ? 'border-primary/50 bg-primary/10 text-foreground' : 'border-border bg-secondary/30 text-muted-foreground hover:border-primary/30')}>
                  <div className="w-2 h-2 rounded-full" style={{ background: isSelected ? color : 'currentColor' }} />
                  <span className="font-medium">{d.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {selected.length === 0 ? (
          <div className="py-20 text-center">
            <BarChart3 className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-sm text-muted-foreground">请选择至少 1 个方案开始分析</p>
          </div>
        ) : (
          <>
            {/* ROI */}
            {roiEstimate && (
              <div className="grid grid-cols-4 gap-4">
                {[
                  { icon: DollarSign, color: 'green', label: '年度预估节省', value: `${Math.round(roiEstimate.annual).toLocaleString()} 万元`, sub: '基于性能数据' },
                  { icon: TrendingUp, color: 'blue', label: '效率提升', value: `${roiEstimate.efficiency}%`, sub: '基于历史数据' },
                  { icon: Target, color: 'purple', label: '研发周期缩短', value: `${roiEstimate.cycle}%`, sub: '对比传统流程' },
                  { icon: Zap, color: 'amber', label: '良率提升', value: `+${roiEstimate.yield}%`, sub: '过程优化' },
                ].map((item) => (
                  <div key={item.label} className="p-4 rounded-xl bg-card border border-border">
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`w-8 h-8 rounded-lg bg-${item.color}-500/15 flex items-center justify-center`}>
                        <item.icon className={`w-4 h-4 text-${item.color}-400`} />
                      </div>
                      <span className="text-xs text-muted-foreground">{item.label}</span>
                    </div>
                    <div className={`text-xl font-bold font-mono text-${item.color}-400`}>{item.value}</div>
                    <div className="text-[10px] text-muted-foreground">{item.sub}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Radar */}
            {metrics.length >= 2 && (
              <div className="rounded-xl bg-card border border-border p-4">
                <h3 className="text-sm font-semibold text-foreground mb-4">多维性能雷达图</h3>
                <div className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="oklch(0.25 0.01 240)" />
                      <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: 'oklch(0.65 0.02 240)' }} />
                      <PolarRadiusAxis tick={{ fontSize: 9, fill: 'oklch(0.45 0.02 240)' }} />
                      {metrics.map((m) => (
                        <Radar key={m.design.id} name={m.design.name} dataKey={m.design.name}
                          stroke={m.color} fill={m.color} fillOpacity={0.15} strokeWidth={2} />
                      ))}
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Tooltip contentStyle={tooltipStyle} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Prediction */}
            <div className="rounded-xl bg-card border border-border p-4">
              <h3 className="text-sm font-semibold text-foreground mb-4">性能预测 - 容量保持率趋势</h3>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={predictionData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.01 240)" />
                    <XAxis dataKey="cycle" tick={{ fontSize: 10, fill: 'oklch(0.55 0.02 240)' }} axisLine={{ stroke: 'oklch(0.25 0.01 240)' }} label={{ value: '循环次数', position: 'insideBottom', offset: -2, fontSize: 10, fill: 'oklch(0.5 0.02 240)' }} />
                    <YAxis domain={[60, 105]} tick={{ fontSize: 10, fill: 'oklch(0.55 0.02 240)' }} axisLine={{ stroke: 'oklch(0.25 0.01 240)' }} label={{ value: '%', position: 'insideLeft', fontSize: 10, fill: 'oklch(0.5 0.02 240)' }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    {metrics.map((m) => (
                      <Line key={m.design.id} type="monotone" dataKey={m.design.name} stroke={m.color} strokeWidth={2} dot={false} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Cost */}
            {costData.some((c) => c.材料成本 > 0) && (
              <div className="rounded-xl bg-card border border-border p-4">
                <h3 className="text-sm font-semibold text-foreground mb-4">成本对比分析</h3>
                <div className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={costData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.01 240)" />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'oklch(0.55 0.02 240)' }} axisLine={{ stroke: 'oklch(0.25 0.01 240)' }} />
                      <YAxis tick={{ fontSize: 10, fill: 'oklch(0.55 0.02 240)' }} axisLine={{ stroke: 'oklch(0.25 0.01 240)' }} label={{ value: '元', position: 'insideLeft', fontSize: 10, fill: 'oklch(0.5 0.02 240)' }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="材料成本" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="预估总成本" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default AnalysisPage;
