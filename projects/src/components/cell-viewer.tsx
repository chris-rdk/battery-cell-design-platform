'use client';

import { useState, useRef, useCallback } from 'react';
import { type CellDesign, type FormFactorType, CHEMISTRY_OPTIONS } from '@/lib/types';
import { calculatePerformance } from '@/lib/cell-calculations';
import { cn } from '@/lib/utils';
import { RotateCcw, ZoomIn, ZoomOut, Layers, Eye } from 'lucide-react';

interface CellViewerProps {
  design: CellDesign;
  isExploded?: boolean;
  onToggleExploded?: () => void;
}

export function CellViewer({ design, isExploded = false, onToggleExploded }: CellViewerProps) {
  const [rotX, setRotX] = useState(-20);
  const [rotY, setRotY] = useState(35);
  const [zoom, setZoom] = useState(1);
  const [autoRotate, setAutoRotate] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ x: number; y: number; rotX: number; rotY: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const chem = CHEMISTRY_OPTIONS[design.chemistry];
  const perf = calculatePerformance(design);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      setAutoRotate(false);
      setIsDragging(true);
      dragRef.current = { x: e.clientX, y: e.clientY, rotX, rotY };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    },
    [rotX, rotY]
  );

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setRotY(dragRef.current.rotY + dx * 0.5);
    setRotX(Math.max(-80, Math.min(80, dragRef.current.rotX - dy * 0.5)));
  }, []);

  const handlePointerUp = useCallback(() => {
    dragRef.current = null;
    setIsDragging(false);
  }, []);

  const getDims = () => {
    if (design.formFactor === 'cylindrical') {
      const d = Math.min(140, Math.max(60, design.dimensions.diameter * 4.5));
      const h = Math.min(200, Math.max(80, design.dimensions.height * 2.2));
      return { w: d, h };
    }
    if (design.formFactor === 'prismatic') {
      const w = Math.min(160, Math.max(60, design.dimensions.width * 0.7));
      const h = Math.min(200, Math.max(80, design.dimensions.height * 1.0));
      return { w, h };
    }
    const w = Math.min(180, Math.max(70, design.dimensions.width * 0.65));
    const h = Math.min(160, Math.max(60, design.dimensions.length * 0.55));
    return { w, h };
  };

  const dims = getDims();
  const depth = design.formFactor === 'pouch' ? 20 : Math.min(60, dims.w * 0.4);

  const renderCell = () => {
    switch (design.formFactor) {
      case 'cylindrical':
        return renderCylindrical();
      case 'prismatic':
        return renderPrismatic();
      case 'pouch':
        return renderPouch();
    }
  };

  const renderCylindrical = () => {
    const r = dims.w / 2;
    const h = dims.h;
    const explodeOffset = isExploded ? 30 : 0;

    return (
      <div className="relative preserve-3d" style={{ width: dims.w, height: h + 30 }}>
        {/* Top cap */}
        <div
          className="absolute left-0 right-0 mx-auto rounded-full transition-all duration-700"
          style={{
            width: dims.w,
            height: dims.w * 0.35,
            top: isExploded ? -explodeOffset * 1.5 : 0,
            background: `linear-gradient(135deg, ${chem.color}88, ${chem.color}44)`,
            border: `1.5px solid ${chem.color}66`,
            zIndex: 10,
            transform: `translateZ(${isExploded ? 20 : 0}px)`,
          }}
        >
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              width: dims.w * 0.25,
              height: dims.w * 0.12,
              background: `linear-gradient(135deg, #999, #666)`,
              border: '1px solid #888',
            }}
          />
        </div>

        {/* Main body */}
        <div
          className="absolute left-0 right-0 mx-auto transition-all duration-700"
          style={{
            width: dims.w,
            height: h,
            top: dims.w * 0.2 + (isExploded ? explodeOffset * 0.3 : 0),
            background: `linear-gradient(90deg, ${chem.color}22 0%, ${chem.color}44 30%, ${chem.color}66 50%, ${chem.color}44 70%, ${chem.color}22 100%)`,
            border: `1.5px solid ${chem.color}55`,
            borderRadius: `${r * 0.15}px`,
            zIndex: 5,
          }}
        >
          {/* Internal layers */}
          {isExploded && (
            <div className="absolute inset-2 overflow-hidden rounded-sm">
              <div className="h-full flex flex-col gap-[2px]">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-[1px] transition-all duration-500"
                    style={{
                      background:
                        i % 3 === 0
                          ? `linear-gradient(90deg, #c4442288, #c4442244)`
                          : i % 3 === 1
                          ? `linear-gradient(90deg, #33333388, #33333344)`
                          : `linear-gradient(90deg, #eeeeee22, #eeeeee11)`,
                      opacity: 0.8,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
          {/* Label */}
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{ transform: 'translateZ(1px)' }}
          >
            <span
              className="text-xs font-mono font-bold tracking-wider opacity-60"
              style={{ color: chem.color }}
            >
              {design.chemistry}
            </span>
          </div>
        </div>

        {/* Bottom */}
        <div
          className="absolute left-0 right-0 mx-auto rounded-full transition-all duration-700"
          style={{
            width: dims.w,
            height: dims.w * 0.3,
            bottom: 0,
            background: `linear-gradient(135deg, #55555588, #33333388)`,
            border: `1.5px solid ${chem.color}33`,
            zIndex: 4,
            transform: `translateZ(${isExploded ? -15 : 0}px)`,
          }}
        />
      </div>
    );
  };

  const renderPrismatic = () => {
    const w = dims.w;
    const h = dims.h;
    const d = depth;

    return (
      <div
        className="relative preserve-3d"
        style={{ width: w + d, height: h + d }}
      >
        {/* Front face */}
        <div
          className="absolute transition-all duration-700"
          style={{
            width: w,
            height: h,
            left: 0,
            top: d,
            background: `linear-gradient(180deg, ${chem.color}33 0%, ${chem.color}55 50%, ${chem.color}33 100%)`,
            border: `1.5px solid ${chem.color}55`,
            borderRadius: '4px',
            transform: `translateZ(${d / 2}px)`,
            zIndex: 10,
          }}
        >
          {isExploded && (
            <div className="absolute inset-2 flex flex-col gap-[2px]">
              {Array.from({ length: 16 }).map((_, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-[1px]"
                  style={{
                    background:
                      i % 3 === 0
                        ? 'linear-gradient(90deg, #c44422aa, #c4442266)'
                        : i % 3 === 1
                        ? 'linear-gradient(90deg, #44444488, #44444455)'
                        : 'linear-gradient(90deg, #ffffff15, #ffffff08)',
                  }}
                />
              ))}
            </div>
          )}
          {!isExploded && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xs font-mono font-bold tracking-wider opacity-50" style={{ color: chem.color }}>
                {design.chemistry}
              </span>
            </div>
          )}
        </div>

        {/* Top face */}
        <div
          className="absolute transition-all duration-700"
          style={{
            width: w,
            height: d,
            left: 0,
            top: 0,
            background: `linear-gradient(180deg, ${chem.color}44, ${chem.color}22)`,
            border: `1.5px solid ${chem.color}44`,
            borderRadius: '4px 4px 0 0',
            transform: `rotateX(60deg) translateZ(${d / 2}px)`,
            transformOrigin: 'bottom',
            zIndex: 8,
          }}
        />

        {/* Right face */}
        <div
          className="absolute transition-all duration-700"
          style={{
            width: d,
            height: h,
            right: 0,
            top: d,
            background: `linear-gradient(90deg, ${chem.color}22, ${chem.color}44)`,
            border: `1.5px solid ${chem.color}44`,
            borderRadius: '0 4px 4px 0',
            transform: `rotateY(60deg) translateZ(${d / 2}px)`,
            transformOrigin: 'left',
            zIndex: 6,
          }}
        />

        {/* Terminals */}
        <div
          className="absolute rounded-sm transition-all duration-700"
          style={{
            width: w * 0.12,
            height: 8,
            left: w * 0.25,
            top: d - 6,
            background: 'linear-gradient(180deg, #cc3333, #991111)',
            border: '1px solid #cc333388',
            zIndex: 20,
            transform: `translateZ(${d / 2 + 1}px)`,
          }}
        />
        <div
          className="absolute rounded-sm transition-all duration-700"
          style={{
            width: w * 0.12,
            height: 8,
            left: w * 0.6,
            top: d - 6,
            background: 'linear-gradient(180deg, #333, #111)',
            border: '1px solid #55555588',
            zIndex: 20,
            transform: `translateZ(${d / 2 + 1}px)`,
          }}
        />
      </div>
    );
  };

  const renderPouch = () => {
    const w = dims.w;
    const h = dims.h;

    return (
      <div className="relative preserve-3d" style={{ width: w + 20, height: h + 20 }}>
        {/* Main pouch body */}
        <div
          className="absolute transition-all duration-700"
          style={{
            width: w,
            height: h,
            left: 10,
            top: 10,
            background: `linear-gradient(160deg, ${chem.color}22 0%, ${chem.color}44 40%, ${chem.color}33 60%, ${chem.color}1a 100%)`,
            border: `1.5px solid ${chem.color}44`,
            borderRadius: '6px',
            transform: `translateZ(${isExploded ? 5 : 0}px)`,
            zIndex: 5,
          }}
        >
          {/* Crimped edges */}
          <div
            className="absolute top-0 left-0 right-0 h-3 rounded-t-md"
            style={{
              background: `repeating-linear-gradient(90deg, ${chem.color}33 0px, ${chem.color}22 2px, ${chem.color}33 4px)`,
              borderBottom: `1px dashed ${chem.color}33`,
            }}
          />
          <div
            className="absolute bottom-0 left-0 right-0 h-3 rounded-b-md"
            style={{
              background: `repeating-linear-gradient(90deg, ${chem.color}33 0px, ${chem.color}22 2px, ${chem.color}33 4px)`,
              borderTop: `1px dashed ${chem.color}33`,
            }}
          />

          {/* Internal layers (exploded) */}
          {isExploded && (
            <div className="absolute inset-4 flex flex-col gap-[1px]">
              {Array.from({ length: 10 }).map((_, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-[1px]"
                  style={{
                    background:
                      i % 3 === 0
                        ? 'linear-gradient(90deg, #c44422aa, #c4442266)'
                        : i % 3 === 1
                        ? 'linear-gradient(90deg, #44444488, #44444455)'
                        : 'linear-gradient(90deg, #ffffff15, #ffffff08)',
                  }}
                />
              ))}
            </div>
          )}

          {!isExploded && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xs font-mono font-bold tracking-wider opacity-40" style={{ color: chem.color }}>
                {design.chemistry}
              </span>
            </div>
          )}
        </div>

        {/* Positive tab */}
        <div
          className="absolute transition-all duration-700"
          style={{
            width: 14,
            height: 18,
            left: w * 0.3 + 10,
            top: -2,
            background: 'linear-gradient(180deg, #cc3333, #991111)',
            borderRadius: '2px 2px 0 0',
            border: '1px solid #cc333388',
            zIndex: 10,
            transform: `translateZ(${isExploded ? 10 : 0}px)`,
          }}
        />
        {/* Negative tab */}
        <div
          className="absolute transition-all duration-700"
          style={{
            width: 14,
            height: 18,
            left: w * 0.6 + 10,
            top: -2,
            background: 'linear-gradient(180deg, #555, #333)',
            borderRadius: '2px 2px 0 0',
            border: '1px solid #66666688',
            zIndex: 10,
            transform: `translateZ(${isExploded ? 10 : 0}px)`,
          }}
        />
      </div>
    );
  };

  const getDimensionLabels = () => {
    if (design.formFactor === 'cylindrical') {
      return [
        { label: `${design.dimensions.diameter}mm`, pos: 'bottom', offset: '45%' },
        { label: `${design.dimensions.height}mm`, pos: 'right', offset: '50%' },
      ];
    }
    if (design.formFactor === 'prismatic') {
      return [
        { label: `${design.dimensions.width}mm`, pos: 'bottom', offset: '35%' },
        { label: `${design.dimensions.height}mm`, pos: 'right', offset: '50%' },
        { label: `${design.dimensions.thickness}mm`, pos: 'top', offset: '20%' },
      ];
    }
    return [
      { label: `${design.dimensions.width}mm`, pos: 'bottom', offset: '40%' },
      { label: `${design.dimensions.length}mm`, pos: 'right', offset: '50%' },
      { label: `${design.dimensions.thickness}mm`, pos: 'top', offset: '20%' },
    ];
  };

  return (
    <div className="h-full flex flex-col bg-card rounded-lg border border-border overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setAutoRotate(!autoRotate)}
            className={cn(
              'p-1.5 rounded-md text-xs transition-colors',
              autoRotate ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:bg-muted'
            )}
            title="自动旋转"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.min(2, z + 0.15))}
            className="p-1.5 rounded-md text-muted-foreground hover:bg-muted transition-colors"
            title="放大"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))}
            className="p-1.5 rounded-md text-muted-foreground hover:bg-muted transition-colors"
            title="缩小"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 bg-border mx-1" />
          <button
            onClick={onToggleExploded}
            className={cn(
              'p-1.5 rounded-md text-xs transition-colors flex items-center gap-1',
              isExploded ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:bg-muted'
            )}
            title="分解视图"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="text-[10px]">分解</span>
          </button>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
          <Eye className="w-3 h-3" />
          <span>{Math.round(zoom * 100)}%</span>
        </div>
      </div>

      {/* Viewer */}
      <div
        ref={containerRef}
        className="flex-1 flex items-center justify-center cursor-grab active:cursor-grabbing relative overflow-hidden select-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        style={{ background: 'radial-gradient(ellipse at center, oklch(0.18 0.015 240), oklch(0.12 0.01 240))' }}
      >
        {/* Grid background */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `linear-gradient(oklch(0.5 0 0) 1px, transparent 1px), linear-gradient(90deg, oklch(0.5 0 0) 1px, transparent 1px)`,
            backgroundSize: '30px 30px',
          }}
        />

        {/* Cell model */}
        <div
          className="perspective-800"
          style={{ transform: `scale(${zoom})` }}
        >
          <div
            className={cn('preserve-3d transition-transform', autoRotate && !isDragging && 'animate-float')}
            style={{
              transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
              animation: autoRotate ? 'spin-slow 20s linear infinite' : 'none',
            }}
          >
            {renderCell()}
          </div>
        </div>

        {/* Dimension labels */}
        <div className="absolute bottom-3 left-3 right-3 flex justify-between pointer-events-none">
          {getDimensionLabels().map((dl, i) => (
            <div
              key={i}
              className="px-2 py-0.5 rounded bg-background/80 border border-border text-[10px] font-mono text-muted-foreground"
            >
              {dl.label}
            </div>
          ))}
        </div>

        {/* Chemistry badge */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2 py-1 rounded-md bg-background/80 border border-border">
          <div className="w-2 h-2 rounded-full" style={{ background: chem.color }} />
          <span className="text-[10px] font-mono font-medium" style={{ color: chem.color }}>
            {chem.name}
          </span>
          <span className="text-[10px] text-muted-foreground">{perf.energyWh}Wh</span>
        </div>
      </div>
    </div>
  );
}
