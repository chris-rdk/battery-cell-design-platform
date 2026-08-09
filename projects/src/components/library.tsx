'use client';

import { useStore } from '@/lib/store';
import { calculatePerformance, getChemistryColor } from '@/lib/cell-calculations';
import { cn } from '@/lib/utils';
import { Battery, Trash2, Copy, ChevronRight, Search, Grid3X3, List } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export function Library() {
  const { designs, setCurrentDesign, deleteDesign, duplicateDesign } = useStore();
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filterChem, setFilterChem] = useState<string>('all');

  const filtered = designs.filter((d) => {
    const matchSearch =
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.chemistry.toLowerCase().includes(search.toLowerCase()) ||
      d.description.toLowerCase().includes(search.toLowerCase());
    const matchChem = filterChem === 'all' || d.chemistry === filterChem;
    return matchSearch && matchChem;
  });

  const chemistries = [...new Set(designs.map((d) => d.chemistry))];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">设计库</h1>
          <p className="text-sm text-muted-foreground mt-1">浏览和管理所有电芯设计方案</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索设计方案..."
            className="w-full h-10 pl-10 pr-4 rounded-lg bg-card border border-border text-sm text-foreground
              placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
          />
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-card border border-border">
          <select
            value={filterChem}
            onChange={(e) => setFilterChem(e.target.value)}
            className="h-8 px-2 rounded-md bg-transparent text-xs text-foreground focus:outline-none cursor-pointer"
          >
            <option value="all">全部体系</option>
            {chemistries.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-card border border-border">
          <button
            onClick={() => setViewMode('grid')}
            className={cn('p-1.5 rounded-md transition-colors', viewMode === 'grid' ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:text-foreground')}
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={cn('p-1.5 rounded-md transition-colors', viewMode === 'list' ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:text-foreground')}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grid View */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-3 gap-4">
          {filtered.map((design) => {
            const perf = calculatePerformance(design);
            const color = getChemistryColor(design.chemistry);
            return (
              <div
                key={design.id}
                className="group p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-all hover:shadow-lg hover:shadow-primary/5"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: `${color}20` }}>
                    <Battery className="w-5 h-5" style={{ color }} />
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => duplicateDesign(design.id)}
                      className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteDesign(design.id)}
                      className="p-1 rounded hover:bg-destructive/15 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="text-sm font-semibold text-foreground mb-1 truncate">{design.name}</h3>
                <p className="text-[11px] text-muted-foreground line-clamp-2 mb-3">{design.description || '暂无描述'}</p>

                <div className="flex flex-wrap gap-1.5 mb-3">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold" style={{ background: `${color}20`, color }}>
                    {design.chemistry}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] bg-secondary text-muted-foreground">
                    {design.formFactor === 'cylindrical' ? '圆柱' : design.formFactor === 'prismatic' ? '方形' : '软包'}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] bg-secondary text-muted-foreground">
                    {design.nominalCapacity}Ah
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="text-center p-1.5 rounded bg-secondary/30">
                    <div className="text-xs font-mono font-bold text-foreground">{perf.energyWh}</div>
                    <div className="text-[9px] text-muted-foreground">Wh</div>
                  </div>
                  <div className="text-center p-1.5 rounded bg-secondary/30">
                    <div className="text-xs font-mono font-bold text-foreground">{perf.energyDensityWhKg}</div>
                    <div className="text-[9px] text-muted-foreground">Wh/kg</div>
                  </div>
                </div>

                <Link
                  href="/designer"
                  onClick={() => setCurrentDesign(design)}
                  className="flex items-center justify-center gap-1 w-full py-2 rounded-lg bg-secondary/50 text-xs text-foreground
                    hover:bg-primary/15 hover:text-primary transition-colors"
                >
                  编辑设计
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="rounded-xl bg-card border border-border overflow-hidden">
          <div className="divide-y divide-border">
            {filtered.map((design) => {
              const perf = calculatePerformance(design);
              const color = getChemistryColor(design.chemistry);
              return (
                <div key={design.id} className="flex items-center gap-4 px-4 py-3 hover:bg-secondary/30 transition-colors group">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${color}20` }}>
                    <Battery className="w-5 h-5" style={{ color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">{design.name}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold" style={{ background: `${color}20`, color }}>
                        {design.chemistry}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-[11px] text-muted-foreground">{perf.energyWh} Wh</span>
                      <span className="text-[11px] text-muted-foreground">{perf.energyDensityWhKg} Wh/kg</span>
                      <span className="text-[11px] text-muted-foreground">{perf.cycleLife} cycles</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link href="/designer" onClick={() => setCurrentDesign(design)}
                      className="p-1.5 rounded-md hover:bg-primary/15 text-muted-foreground hover:text-primary">
                      <ChevronRight className="w-4 h-4" />
                    </Link>
                    <button onClick={() => duplicateDesign(design.id)}
                      className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground">
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => deleteDesign(design.id)}
                      className="p-1.5 rounded-md hover:bg-destructive/15 text-muted-foreground hover:text-destructive">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {filtered.length === 0 && (
        <div className="py-16 text-center text-sm text-muted-foreground">
          {search ? '未找到匹配的设计方案' : '暂无设计方案'}
        </div>
      )}
    </div>
  );
}
