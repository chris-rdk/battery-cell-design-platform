'use client';

import { type CellDesign, type ChemistryType, type FormFactorType, CHEMISTRY_OPTIONS, FORM_FACTOR_OPTIONS } from '@/lib/types';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { Beaker, Box, Ruler, Zap, Thermometer, Settings2 } from 'lucide-react';

interface ParameterPanelProps {
  design: CellDesign;
  onChange: (updates: Partial<CellDesign>) => void;
}

function SectionTitle({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <Icon className="w-3.5 h-3.5 text-primary" />
      <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">{title}</h3>
    </div>
  );
}

function Field({ label, unit, children }: { label: string; unit?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-[11px] text-muted-foreground flex items-center justify-between">
        <span>{label}</span>
        {unit && <span className="text-[10px] opacity-60">{unit}</span>}
      </label>
      {children}
    </div>
  );
}

function NumberInput({
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <input
      type="number"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      min={min}
      max={max}
      step={step}
      className="w-full h-8 px-2.5 rounded-md bg-secondary border border-border text-sm text-foreground font-mono
        focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50 transition-colors"
    />
  );
}

function SliderInput({
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        type="range"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        min={min}
        max={max}
        step={step}
        className="flex-1 h-1.5 rounded-full appearance-none bg-secondary cursor-pointer
          [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3
          [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:cursor-pointer
          [&::-webkit-slider-thumb]:shadow-[0_0_6px_oklch(0.65_0.18_250/0.5)]"
      />
      <span className="text-[11px] font-mono text-muted-foreground w-10 text-right">{value}</span>
    </div>
  );
}

export function ParameterPanel({ design, onChange }: ParameterPanelProps) {
  return (
    <div className="h-full overflow-y-auto bg-card rounded-lg border border-border">
      <div className="p-4 space-y-5">
        {/* Chemistry */}
        <section>
          <SectionTitle icon={Beaker} title="化学体系" />
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.entries(CHEMISTRY_OPTIONS) as [ChemistryType, typeof CHEMISTRY_OPTIONS[ChemistryType]][]).map(
              ([key, chem]) => (
                <button
                  key={key}
                  onClick={() => onChange({ chemistry: key })}
                  className={cn(
                    'px-2.5 py-2 rounded-md text-left transition-all border',
                    design.chemistry === key
                      ? 'bg-primary/15 border-primary/40 text-foreground'
                      : 'bg-secondary/50 border-transparent text-muted-foreground hover:bg-secondary hover:text-foreground'
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full" style={{ background: chem.color }} />
                    <span className="text-xs font-semibold">{chem.name}</span>
                  </div>
                  <div className="text-[10px] mt-0.5 opacity-70">{chem.fullName}</div>
                </button>
              )
            )}
          </div>
        </section>

        {/* Form Factor */}
        <section>
          <SectionTitle icon={Box} title="结构形式" />
          <div className="grid grid-cols-3 gap-1.5">
            {(Object.entries(FORM_FACTOR_OPTIONS) as [FormFactorType, typeof FORM_FACTOR_OPTIONS[FormFactorType]][]).map(
              ([key, info]) => (
                <button
                  key={key}
                  onClick={() => onChange({ formFactor: key })}
                  className={cn(
                    'px-2 py-2 rounded-md text-center transition-all border',
                    design.formFactor === key
                      ? 'bg-primary/15 border-primary/40 text-foreground'
                      : 'bg-secondary/50 border-transparent text-muted-foreground hover:bg-secondary hover:text-foreground'
                  )}
                >
                  <div className="text-xs font-semibold">{info.name}</div>
                  <div className="text-[9px] mt-0.5 opacity-60 leading-tight">{info.desc}</div>
                </button>
              )
            )}
          </div>
        </section>

        {/* Dimensions */}
        <section>
          <SectionTitle icon={Ruler} title="尺寸参数" />
          <div className="space-y-2.5">
            {design.formFactor === 'cylindrical' && (
              <>
                <Field label="直径" unit="mm">
                  <NumberInput value={design.dimensions.diameter} onChange={(v) => onChange({ dimensions: { ...design.dimensions, diameter: v } })} min={10} max={50} />
                </Field>
                <Field label="高度" unit="mm">
                  <NumberInput value={design.dimensions.height} onChange={(v) => onChange({ dimensions: { ...design.dimensions, height: v } })} min={30} max={120} />
                </Field>
              </>
            )}
            {design.formFactor === 'prismatic' && (
              <>
                <Field label="宽度" unit="mm">
                  <NumberInput value={design.dimensions.width} onChange={(v) => onChange({ dimensions: { ...design.dimensions, width: v } })} min={30} max={300} />
                </Field>
                <Field label="长度" unit="mm">
                  <NumberInput value={design.dimensions.length} onChange={(v) => onChange({ dimensions: { ...design.dimensions, length: v } })} min={30} max={300} />
                </Field>
                <Field label="厚度" unit="mm">
                  <NumberInput value={design.dimensions.thickness} onChange={(v) => onChange({ dimensions: { ...design.dimensions, thickness: v } })} min={5} max={80} />
                </Field>
                <Field label="高度" unit="mm">
                  <NumberInput value={design.dimensions.height} onChange={(v) => onChange({ dimensions: { ...design.dimensions, height: v } })} min={50} max={300} />
                </Field>
              </>
            )}
            {design.formFactor === 'pouch' && (
              <>
                <Field label="宽度" unit="mm">
                  <NumberInput value={design.dimensions.width} onChange={(v) => onChange({ dimensions: { ...design.dimensions, width: v } })} min={30} max={300} />
                </Field>
                <Field label="长度" unit="mm">
                  <NumberInput value={design.dimensions.length} onChange={(v) => onChange({ dimensions: { ...design.dimensions, length: v } })} min={30} max={400} />
                </Field>
                <Field label="厚度" unit="mm">
                  <NumberInput value={design.dimensions.thickness} onChange={(v) => onChange({ dimensions: { ...design.dimensions, thickness: v } })} min={3} max={30} />
                </Field>
              </>
            )}
          </div>
        </section>

        {/* Electrical */}
        <section>
          <SectionTitle icon={Zap} title="电气参数" />
          <div className="space-y-2.5">
            <Field label="标称容量" unit="Ah">
              <NumberInput value={design.nominalCapacity} onChange={(v) => onChange({ nominalCapacity: v })} min={0.1} max={500} step={0.1} />
            </Field>
            <Field label="标称电压" unit="V">
              <NumberInput value={design.nominalVoltage} onChange={(v) => onChange({ nominalVoltage: v })} min={1.0} max={5.0} step={0.1} />
            </Field>
            <Field label="最大充电倍率" unit="C">
              <SliderInput value={design.maxChargeRate} onChange={(v) => onChange({ maxChargeRate: v })} min={0.5} max={10} step={0.5} />
            </Field>
            <Field label="最大放电倍率" unit="C">
              <SliderInput value={design.maxDischargeRate} onChange={(v) => onChange({ maxDischargeRate: v })} min={0.5} max={15} step={0.5} />
            </Field>
          </div>
        </section>

        {/* Materials */}
        <section>
          <SectionTitle icon={Settings2} title="材料参数" />
          <div className="space-y-2.5">
            <Field label="正极材料">
              <input
                type="text"
                value={design.cathodeMaterial}
                onChange={(e) => onChange({ cathodeMaterial: e.target.value })}
                className="w-full h-8 px-2.5 rounded-md bg-secondary border border-border text-sm text-foreground
                  focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50 transition-colors"
              />
            </Field>
            <Field label="负极材料">
              <input
                type="text"
                value={design.anodeMaterial}
                onChange={(e) => onChange({ anodeMaterial: e.target.value })}
                className="w-full h-8 px-2.5 rounded-md bg-secondary border border-border text-sm text-foreground
                  focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50 transition-colors"
              />
            </Field>
            <Field label="隔膜厚度" unit="μm">
              <NumberInput value={design.separatorThickness} onChange={(v) => onChange({ separatorThickness: v })} min={9} max={50} />
            </Field>
            <Field label="极片层数">
              <NumberInput value={design.electrodeLayers} onChange={(v) => onChange({ electrodeLayers: v })} min={4} max={100} />
            </Field>
          </div>
        </section>

        {/* Temperature */}
        <section>
          <SectionTitle icon={Thermometer} title="工作温度" />
          <div className="space-y-2.5">
            <Field label="最低工作温度" unit="°C">
              <NumberInput value={design.operatingTempMin} onChange={(v) => onChange({ operatingTempMin: v })} min={-40} max={0} />
            </Field>
            <Field label="最高工作温度" unit="°C">
              <NumberInput value={design.operatingTempMax} onChange={(v) => onChange({ operatingTempMax: v })} min={20} max={80} />
            </Field>
          </div>
        </section>
      </div>
    </div>
  );
}
