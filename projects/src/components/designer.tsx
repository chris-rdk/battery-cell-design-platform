'use client';

import { useStore } from '@/lib/store';
import { CellViewer } from '@/components/cell-viewer';
import { ParameterPanel } from '@/components/parameter-panel';
import { PerformancePanel } from '@/components/performance-panel';
import { Save, RotateCcw, Download, FileJson } from 'lucide-react';
import { useState } from 'react';

export function Designer() {
  const {
    currentDesign,
    updateCurrentDesign,
    saveDesign,
    resetToDefault,
    isExplodedView,
    toggleExplodedView,
  } = useStore();
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    saveDesign();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleExport = () => {
    const data = JSON.stringify(currentDesign, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentDesign.name.replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col overflow-hidden">
      {/* Header */}
      <div className="h-12 flex items-center justify-between px-4 border-b border-white/10 flex-shrink-0">
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={currentDesign.name}
            onChange={(e) => updateCurrentDesign({ name: e.target.value })}
            className="h-8 px-2.5 rounded-md bg-transparent border border-transparent hover:border-border
              focus:border-primary/50 focus:outline-none text-sm font-semibold text-foreground
              transition-colors w-64"
          />
          <span className="text-[10px] px-2 py-0.5 rounded bg-secondary text-muted-foreground font-mono">
            {currentDesign.chemistry} / {currentDesign.formFactor === 'cylindrical' ? '圆柱' : currentDesign.formFactor === 'prismatic' ? '方形' : '软包'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={resetToDefault}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs text-muted-foreground
              hover:bg-secondary hover:text-foreground transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            重置
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs text-muted-foreground
              hover:bg-secondary hover:text-foreground transition-colors"
          >
            <FileJson className="w-3.5 h-3.5" />
            导出
          </button>
          <button
            onClick={handleSave}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-medium transition-all
              ${saved
                ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                : 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20'
              }`}
          >
            <Save className="w-3.5 h-3.5" />
            {saved ? '已保存' : '保存'}
          </button>
        </div>
      </div>

      {/* Main Content - 3 Column Layout */}
      <div className="flex-1 flex overflow-hidden p-3 gap-3">
        {/* Left: Parameters */}
        <div className="w-[300px] flex-shrink-0 overflow-hidden">
          <ParameterPanel design={currentDesign} onChange={updateCurrentDesign} />
        </div>

        {/* Center: 3D Viewer */}
        <div className="flex-1 min-w-0">
          <CellViewer
            design={currentDesign}
            isExploded={isExplodedView}
            onToggleExploded={toggleExplodedView}
          />
        </div>

        {/* Right: Performance */}
        <div className="w-[320px] flex-shrink-0 overflow-hidden">
          <PerformancePanel design={currentDesign} />
        </div>
      </div>
    </div>
  );
}
