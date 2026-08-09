'use client';

import { type CellDesign, CHEMISTRY_OPTIONS } from '@/lib/types';
import { calculatePerformance, generateDischargeCurve, generateCycleLifeData, generateRateCapabilityData } from '@/lib/cell-calculations';
import { cn } from '@/lib/utils';
import { Battery, Gauge, RotateCw, Zap, TrendingDown, Activity } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';

interface PerformancePanelProps {
  design: CellDesign;
}

function StatCard({
  icon: Icon,
  label,
  value,
  unit,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  unit: string;
  color: string;
}) {
  return (
    <div className="p-3 rounded-lg bg-secondary/50 border border-border/50">
      <div className="flex items-center gap-1.5 mb-1.5">
        <Icon className="w-3 h-3" style={{ color }} />
        <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-lg font-bold font-mono text-foreground">{value}</span>
        <span className="text-[10px] text-muted-foreground">{unit}</span>
      </div>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="p-3 rounded-lg bg-secondary/30 border border-border/50">
      <h4 className="text-[11px] font-semibold text-muted-foreground mb-2 uppercase tracking-wider">{title}</h4>
      <div className="h-[140px]">{children}</div>
    </div>
  );
}

const customTooltipStyle = {
  backgroundColor: 'oklch(0.17 0.012 240)',
  border: '1px solid oklch(0.28 0.015 240)',
  borderRadius: '6px',
  fontSize: '11px',
  color: 'oklch(0.9 0.01 240)',
  padding: '6px 10px',
};

export function PerformancePanel({ design }: PerformancePanelProps) {
  const perf = calculatePerformance(design);
  const chem = CHEMISTRY_OPTIONS[design.chemistry];
  const dischargeData = generateDischargeCurve(design);
  const cycleData = generateCycleLifeData(design);
  const rateData = generateRateCapabilityData(design);

  const edPercent = Math.min(100, (perf.energyDensityWhKg / chem.energyDensityRange[1]) * 100);
  const cyclePercent = Math.min(100, (perf.cycleLife / chem.cycleLifeRange[1]) * 100);

  return (
    <div className="h-full overflow-y-auto bg-card rounded-lg border border-border p-4 space-y-4">
      {/* Key Metrics */}
      <div>
        <h3 className="text-xs font-semibold text-foreground mb-3 flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-primary" />
          核心指标
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <StatCard icon={Battery} label="能量" value={perf.energyWh} unit="Wh" color={chem.color} />
          <StatCard icon={Gauge} label="能量密度" value={perf.energyDensityWhKg} unit="Wh/kg" color="#3b82f6" />
          <StatCard icon={Zap} label="体积能量密度" value={perf.volumetricDensityWhL} unit="Wh/L" color="#8b5cf6" />
          <StatCard icon={RotateCw} label="循环寿命" value={perf.cycleLife} unit="次" color="#22c55e" />
          <StatCard icon={TrendingDown} label="重量" value={perf.weight} unit="g" color="#f59e0b" />
          <StatCard icon={Battery} label="体积" value={perf.volume} unit="mL" color="#06b6d4" />
        </div>
      </div>

      {/* Performance Bars */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold text-foreground flex items-center gap-2">
          <Gauge className="w-3.5 h-3.5 text-primary" />
          性能评级
        </h3>
        <div className="space-y-2">
          <div>
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-muted-foreground">能量密度</span>
              <span className="font-mono text-foreground">{Math.round(edPercent)}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${edPercent}%`, background: `linear-gradient(90deg, ${chem.color}, ${chem.color}aa)` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-muted-foreground">循环寿命</span>
              <span className="font-mono text-foreground">{Math.round(cyclePercent)}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${cyclePercent}%`, background: 'linear-gradient(90deg, #22c55e, #22c55eaa)' }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-muted-foreground">充放电能力</span>
              <span className="font-mono text-foreground">
                {design.maxChargeRate}C / {design.maxDischargeRate}C
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.min(100, ((design.maxChargeRate + design.maxDischargeRate) / 20) * 100)}%`,
                  background: 'linear-gradient(90deg, #f59e0b, #f59e0baa)',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Voltage Range */}
      <div className="p-3 rounded-lg bg-secondary/30 border border-border/50">
        <h4 className="text-[11px] font-semibold text-muted-foreground mb-2 uppercase tracking-wider">电压范围</h4>
        <div className="relative h-6 rounded-full bg-secondary overflow-hidden">
          <div
            className="absolute h-full rounded-full transition-all duration-700"
            style={{
              left: `${((perf.minVoltage - 1.0) / 4.0) * 100}%`,
              width: `${((perf.maxVoltage - perf.minVoltage) / 4.0) * 100}%`,
              background: `linear-gradient(90deg, ${chem.color}66, ${chem.color})`,
            }}
          />
          <div
            className="absolute top-0 h-full w-0.5 bg-foreground/60"
            style={{ left: `${((design.nominalVoltage - 1.0) / 4.0) * 100}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] font-mono text-muted-foreground mt-1">
          <span>{perf.minVoltage}V</span>
          <span className="text-foreground">{design.nominalVoltage}V</span>
          <span>{perf.maxVoltage}V</span>
        </div>
      </div>

      {/* Charts */}
      <ChartCard title="放电曲线">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={dischargeData} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
            <defs>
              <linearGradient id="dischargeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={chem.color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={chem.color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.01 240)" />
            <XAxis
              dataKey="dod"
              tick={{ fontSize: 9, fill: 'oklch(0.55 0.02 240)' }}
              axisLine={{ stroke: 'oklch(0.25 0.01 240)' }}
              label={{ value: 'DOD %', position: 'insideBottom', offset: -2, fontSize: 9, fill: 'oklch(0.5 0.02 240)' }}
            />
            <YAxis
              domain={[chem.minVoltage - 0.1, chem.maxVoltage + 0.1]}
              tick={{ fontSize: 9, fill: 'oklch(0.55 0.02 240)' }}
              axisLine={{ stroke: 'oklch(0.25 0.01 240)' }}
              label={{ value: 'V', position: 'insideLeft', fontSize: 9, fill: 'oklch(0.5 0.02 240)' }}
            />
            <Tooltip contentStyle={customTooltipStyle} labelFormatter={(v) => `DOD: ${v}%`} />
            <Area
              type="monotone"
              dataKey="voltage"
              stroke={chem.color}
              strokeWidth={2}
              fill="url(#dischargeGrad)"
              name="电压"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="循环衰减">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={cycleData} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.01 240)" />
            <XAxis
              dataKey="cycles"
              tick={{ fontSize: 9, fill: 'oklch(0.55 0.02 240)' }}
              axisLine={{ stroke: 'oklch(0.25 0.01 240)' }}
              label={{ value: '循环次数', position: 'insideBottom', offset: -2, fontSize: 9, fill: 'oklch(0.5 0.02 240)' }}
            />
            <YAxis
              domain={[70, 105]}
              tick={{ fontSize: 9, fill: 'oklch(0.55 0.02 240)' }}
              axisLine={{ stroke: 'oklch(0.25 0.01 240)' }}
              label={{ value: '%', position: 'insideLeft', fontSize: 9, fill: 'oklch(0.5 0.02 240)' }}
            />
            <Tooltip contentStyle={customTooltipStyle} />
            <Line
              type="monotone"
              dataKey="capacity"
              stroke="#22c55e"
              strokeWidth={2}
              name="容量保持率"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="倍率性能">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rateData} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
            <defs>
              <linearGradient id="rateGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.01 240)" />
            <XAxis
              dataKey="rate"
              tick={{ fontSize: 9, fill: 'oklch(0.55 0.02 240)' }}
              axisLine={{ stroke: 'oklch(0.25 0.01 240)' }}
            />
            <YAxis
              domain={[40, 105]}
              tick={{ fontSize: 9, fill: 'oklch(0.55 0.02 240)' }}
              axisLine={{ stroke: 'oklch(0.25 0.01 240)' }}
              label={{ value: '%', position: 'insideLeft', fontSize: 9, fill: 'oklch(0.5 0.02 240)' }}
            />
            <Tooltip contentStyle={customTooltipStyle} />
            <Area
              type="monotone"
              dataKey="capacity"
              stroke="#f59e0b"
              strokeWidth={2}
              fill="url(#rateGrad)"
              name="容量保持率"
              dot={{ r: 2, fill: '#f59e0b' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
