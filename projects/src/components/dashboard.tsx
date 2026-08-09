'use client';

import { useStore } from '@/lib/store';
import { calculatePerformance, getChemistryColor } from '@/lib/cell-calculations';
import { cn } from '@/lib/utils';
import {
  Plus,
  FlaskConical,
  Battery,
  Trash2,
  Copy,
  Calendar,
  ChevronRight,
  Search,
  Zap,
  Gauge,
  FolderKanban,
  Send,
  FileBarChart,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export function Dashboard() {
  const { designs, projects, workOrders, reports, setCurrentDesign, deleteDesign, duplicateDesign, resetToDefault } = useStore();
  const [search, setSearch] = useState('');

  const filtered = designs.filter(
    (d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.chemistry.toLowerCase().includes(search.toLowerCase()) ||
      d.description.toLowerCase().includes(search.toLowerCase())
  );

  const totalEnergy = designs.reduce((sum, d) => sum + calculatePerformance(d).energyWh, 0);
  const avgDensity =
    designs.length > 0
      ? Math.round(
          designs.reduce((sum, d) => sum + calculatePerformance(d).energyDensityWhKg, 0) /
            designs.length
        )
      : 0;

  const chemistryCounts = designs.reduce(
    (acc, d) => {
      acc[d.chemistry] = (acc[d.chemistry] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const activeProjects = projects.filter((p) => p.status === 'in_progress').length;
  const activeWorkOrders = workOrders.filter((wo) => wo.status === 'in_production' || wo.status === 'pushed').length;

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <div className="h-14 flex items-center justify-between px-6 border-b border-border flex-shrink-0">
        <div>
          <h1 className="text-lg font-bold text-foreground">工作台</h1>
          <p className="text-[11px] text-muted-foreground">电芯设计平台总览</p>
        </div>
        <Link href="/designer" onClick={() => resetToDefault()}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
          <Plus className="w-4 h-4" /> 新建电芯
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* Stats */}
        <div className="grid grid-cols-4 gap-4">
          <Link href="/projects" className="p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center">
                <FolderKanban className="w-4 h-4 text-blue-400" />
              </div>
              <span className="text-xs text-muted-foreground">研发项目</span>
            </div>
            <div className="text-2xl font-bold font-mono">{projects.length}</div>
            <div className="text-[10px] text-blue-400 mt-1">{activeProjects} 个进行中</div>
          </Link>

          <div className="p-4 rounded-xl bg-card border border-border">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                <Battery className="w-4 h-4 text-primary" />
              </div>
              <span className="text-xs text-muted-foreground">设计方案</span>
            </div>
            <div className="text-2xl font-bold font-mono">{designs.length}</div>
            <div className="text-[10px] text-muted-foreground mt-1">总能量 {Math.round(totalEnergy)} Wh</div>
          </div>

          <Link href="/trial" className="p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/15 flex items-center justify-center">
                <Send className="w-4 h-4 text-amber-400" />
              </div>
              <span className="text-xs text-muted-foreground">试制工单</span>
            </div>
            <div className="text-2xl font-bold font-mono">{workOrders.length}</div>
            <div className="text-[10px] text-amber-400 mt-1">{activeWorkOrders} 个进行中</div>
          </Link>

          <Link href="/reports" className="p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-green-500/15 flex items-center justify-center">
                <Gauge className="w-4 h-4 text-green-400" />
              </div>
              <span className="text-xs text-muted-foreground">平均能量密度</span>
            </div>
            <div className="text-2xl font-bold font-mono">{avgDensity}</div>
            <div className="text-[10px] text-muted-foreground mt-1">Wh/kg</div>
          </Link>
        </div>

      {/* Chemistry distribution */}
      <div className="p-4 rounded-xl bg-card border border-border">
        <h3 className="text-sm font-semibold text-foreground mb-3">化学体系分布</h3>
        <div className="flex gap-3">
          {Object.entries(chemistryCounts).map(([chem, count]) => (
            <div key={chem} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary/50">
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: getChemistryColor(chem as never) }} />
              <span className="text-xs font-mono font-semibold text-foreground">{chem}</span>
              <span className="text-[10px] text-muted-foreground">x{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Design List */}
      <div className="rounded-xl bg-card border border-border overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h3 className="text-sm font-semibold text-foreground">设计方案</h3>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索..."
              className="h-8 pl-8 pr-3 rounded-lg bg-secondary border border-border text-sm text-foreground
                placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 w-48"
            />
          </div>
        </div>

        <div className="divide-y divide-border">
          {filtered.map((design) => {
            const perf = calculatePerformance(design);
            const color = getChemistryColor(design.chemistry);
            return (
              <div
                key={design.id}
                className="flex items-center gap-4 px-4 py-3 hover:bg-secondary/30 transition-colors group"
              >
                <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${color}20` }}>
                  <Battery className="w-5 h-5" style={{ color }} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground truncate">{design.name}</span>
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold"
                      style={{ background: `${color}20`, color }}
                    >
                      {design.chemistry}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-[11px] text-muted-foreground">{perf.energyWh} Wh</span>
                    <span className="text-[11px] text-muted-foreground">{perf.energyDensityWhKg} Wh/kg</span>
                    <span className="text-[11px] text-muted-foreground">{perf.cycleLife} cycles</span>
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(design.updatedAt).toLocaleDateString('zh-CN')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Link
                    href="/designer"
                    onClick={() => setCurrentDesign(design)}
                    className="p-1.5 rounded-md hover:bg-primary/15 text-muted-foreground hover:text-primary transition-colors"
                    title="编辑"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                  <button
                    onClick={() => duplicateDesign(design.id)}
                    className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                    title="复制"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteDesign(design.id)}
                    className="p-1.5 rounded-md hover:bg-destructive/15 text-muted-foreground hover:text-destructive transition-colors"
                    title="删除"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {search ? '未找到匹配的设计方案' : '暂无设计方案'}
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
