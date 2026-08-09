'use client';

import { useStore } from '@/lib/store';
import { calculatePerformance, getChemistryColor, generateDischargeCurve } from '@/lib/cell-calculations';
import { cn } from '@/lib/utils';
import { Battery, Plus, X, BarChart3 } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

const tooltipStyle = {
  backgroundColor: 'oklch(0.17 0.012 240)',
  border: '1px solid oklch(0.28 0.015 240)',
  borderRadius: '6px',
  fontSize: '11px',
  color: 'oklch(0.9 0.01 240)',
  padding: '6px 10px',
};

export function CompareView() {
  const { designs, selectedIds, toggleSelected, clearSelection } = useStore();

  const selectedDesigns = designs.filter((d) => selectedIds.has(d.id));

  const comparisonMetrics = selectedDesigns.length > 0
    ? selectedDesigns.map((d) => ({
        design: d,
        perf: calculatePerformance(d),
        color: getChemistryColor(d.chemistry),
      }))
    : [];

  const dischargeCurves = selectedDesigns.map((d) => {
    const curve = generateDischargeCurve(d);
    return curve.map((p) => ({ dod: p.dod, [`${d.chemistry}-${d.name}`]: p.voltage }));
  });

  const mergedCurveData = dischargeCurves.length > 0
    ? dischargeCurves[0].map((point, idx) => {
        const merged: Record<string, number> = { dod: point.dod };
        dischargeCurves.forEach((curve) => {
          Object.assign(merged, curve[idx]);
        });
        return merged;
      })
    : [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">对比分析</h1>
        <p className="text-sm text-muted-foreground mt-1">选择多个设计方案进行性能对比</p>
      </div>

      {/* Selection */}
      <div className="rounded-xl bg-card border border-border p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-foreground">选择方案</h3>
          {selectedIds.size > 0 && (
            <button onClick={clearSelection} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
              <X className="w-3 h-3" /> 清除选择
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {designs.map((d) => {
            const isSelected = selectedIds.has(d.id);
            const color = getChemistryColor(d.chemistry);
            return (
              <button
                key={d.id}
                onClick={() => toggleSelected(d.id)}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition-all',
                  isSelected
                    ? 'border-primary/50 bg-primary/10 text-foreground'
                    : 'border-border bg-secondary/30 text-muted-foreground hover:border-primary/30 hover:text-foreground'
                )}
              >
                <div className="w-2 h-2 rounded-full" style={{ background: isSelected ? color : 'currentColor' }} />
                <span className="font-medium">{d.name}</span>
                <span className="font-mono opacity-60">{d.chemistry}</span>
              </button>
            );
          })}
        </div>
      </div>

      {selectedDesigns.length === 0 ? (
        <div className="py-20 text-center">
          <BarChart3 className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-sm text-muted-foreground">请从上方选择至少 2 个设计方案进行对比</p>
        </div>
      ) : (
        <>
          {/* Metrics Comparison Table */}
          <div className="rounded-xl bg-card border border-border overflow-hidden">
            <div className="p-4 border-b border-border">
              <h3 className="text-sm font-semibold text-foreground">核心指标对比</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">指标</th>
                    {comparisonMetrics.map((m) => (
                      <th key={m.design.id} className="text-center px-4 py-2.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <div className="w-2 h-2 rounded-full" style={{ background: m.color }} />
                          <span className="text-xs font-semibold text-foreground">{m.design.name}</span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[
                    { label: '化学体系', key: 'chemistry', format: (m: typeof comparisonMetrics[0]) => m.design.chemistry },
                    { label: '结构形式', key: 'formFactor', format: (m: typeof comparisonMetrics[0]) => m.design.formFactor === 'cylindrical' ? '圆柱' : m.design.formFactor === 'prismatic' ? '方形' : '软包' },
                    { label: '标称容量', key: 'capacity', format: (m: typeof comparisonMetrics[0]) => `${m.design.nominalCapacity} Ah` },
                    { label: '标称电压', key: 'voltage', format: (m: typeof comparisonMetrics[0]) => `${m.design.nominalVoltage} V` },
                    { label: '能量', key: 'energy', format: (m: typeof comparisonMetrics[0]) => `${m.perf.energyWh} Wh` },
                    { label: '能量密度', key: 'ed', format: (m: typeof comparisonMetrics[0]) => `${m.perf.energyDensityWhKg} Wh/kg` },
                    { label: '体积能量密度', key: 'ved', format: (m: typeof comparisonMetrics[0]) => `${m.perf.volumetricDensityWhL} Wh/L` },
                    { label: '循环寿命', key: 'cycle', format: (m: typeof comparisonMetrics[0]) => `${m.perf.cycleLife} 次` },
                    { label: '重量', key: 'weight', format: (m: typeof comparisonMetrics[0]) => `${m.perf.weight} g` },
                    { label: '最大充电倍率', key: 'charge', format: (m: typeof comparisonMetrics[0]) => `${m.design.maxChargeRate}C` },
                    { label: '最大放电倍率', key: 'discharge', format: (m: typeof comparisonMetrics[0]) => `${m.design.maxDischargeRate}C` },
                  ].map((row) => {
                    const values = comparisonMetrics.map((m) => row.format(m));
                    const bestIdx = findBest(comparisonMetrics, row.key);
                    return (
                      <tr key={row.key} className="hover:bg-secondary/20">
                        <td className="px-4 py-2 text-xs text-muted-foreground">{row.label}</td>
                        {comparisonMetrics.map((m, i) => (
                          <td key={m.design.id} className="text-center px-4 py-2">
                            <span className={cn('text-xs font-mono', i === bestIdx ? 'text-primary font-bold' : 'text-foreground')}>
                              {values[i]}
                            </span>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Discharge Curve Comparison */}
          {selectedDesigns.length >= 2 && (
            <div className="rounded-xl bg-card border border-border p-4">
              <h3 className="text-sm font-semibold text-foreground mb-4">放电曲线对比</h3>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={mergedCurveData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.01 240)" />
                    <XAxis
                      dataKey="dod"
                      tick={{ fontSize: 10, fill: 'oklch(0.55 0.02 240)' }}
                      axisLine={{ stroke: 'oklch(0.25 0.01 240)' }}
                      label={{ value: 'DOD %', position: 'insideBottom', offset: -2, fontSize: 10, fill: 'oklch(0.5 0.02 240)' }}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: 'oklch(0.55 0.02 240)' }}
                      axisLine={{ stroke: 'oklch(0.25 0.01 240)' }}
                      label={{ value: 'V', position: 'insideLeft', fontSize: 10, fill: 'oklch(0.5 0.02 240)' }}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    {comparisonMetrics.map((m) => (
                      <Line
                        key={m.design.id}
                        type="monotone"
                        dataKey={`${m.design.chemistry}-${m.design.name}`}
                        stroke={m.color}
                        strokeWidth={2}
                        name={m.design.name}
                        dot={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Bar Comparison */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-card border border-border p-4">
              <h3 className="text-sm font-semibold text-foreground mb-4">能量密度对比 (Wh/kg)</h3>
              <div className="space-y-2">
                {comparisonMetrics.map((m) => (
                  <div key={m.design.id}>
                    <div className="flex justify-between text-[10px] mb-1">
                      <span className="text-muted-foreground">{m.design.name}</span>
                      <span className="font-mono text-foreground">{m.perf.energyDensityWhKg}</span>
                    </div>
                    <div className="h-3 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${(m.perf.energyDensityWhKg / Math.max(...comparisonMetrics.map((c) => c.perf.energyDensityWhKg))) * 100}%`,
                          background: `linear-gradient(90deg, ${m.color}, ${m.color}aa)`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl bg-card border border-border p-4">
              <h3 className="text-sm font-semibold text-foreground mb-4">循环寿命对比</h3>
              <div className="space-y-2">
                {comparisonMetrics.map((m) => (
                  <div key={m.design.id}>
                    <div className="flex justify-between text-[10px] mb-1">
                      <span className="text-muted-foreground">{m.design.name}</span>
                      <span className="font-mono text-foreground">{m.perf.cycleLife}</span>
                    </div>
                    <div className="h-3 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${(m.perf.cycleLife / Math.max(...comparisonMetrics.map((c) => c.perf.cycleLife))) * 100}%`,
                          background: `linear-gradient(90deg, ${m.color}, ${m.color}aa)`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function findBest(metrics: { perf: ReturnType<typeof calculatePerformance>; design: { chemistry: string } }[], key: string): number {
  const higherIsBetter = ['energy', 'ed', 'ved', 'cycle'];
  const isHigher = higherIsBetter.includes(key);
  if (!isHigher) return -1;

  let bestIdx = 0;
  let bestVal = 0;
  metrics.forEach((m, i) => {
    let val = 0;
    switch (key) {
      case 'energy': val = m.perf.energyWh; break;
      case 'ed': val = m.perf.energyDensityWhKg; break;
      case 'ved': val = m.perf.volumetricDensityWhL; break;
      case 'cycle': val = m.perf.cycleLife; break;
    }
    if (val > bestVal) { bestVal = val; bestIdx = i; }
  });
  return bestIdx;
}
