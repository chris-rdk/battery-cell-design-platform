export type ChemistryType = 'LFP' | 'NMC' | 'NCA' | 'LCO' | 'LTO' | 'NA';
export type FormFactorType = 'cylindrical' | 'prismatic' | 'pouch';

export interface CellDimensions {
  diameter: number;
  height: number;
  width: number;
  length: number;
  thickness: number;
}

/* ===== 方案层 ===== */
export interface CellDesign {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  chemistry: ChemistryType;
  formFactor: FormFactorType;
  dimensions: CellDimensions;
  nominalCapacity: number;
  nominalVoltage: number;
  cathodeMaterial: string;
  anodeMaterial: string;
  electrolyteType: string;
  separatorThickness: number;
  electrodeLayers: number;
  maxChargeRate: number;
  maxDischargeRate: number;
  operatingTempMin: number;
  operatingTempMax: number;
  version: string;
  groupId?: string;
  bomItems: BomItem[];
  processParams: ProcessParam[];
}

export interface BomItem {
  id: string;
  name: string;
  specification: string;
  quantity: number;
  unit: string;
  supplier: string;
  costPerUnit: number;
}

export interface ProcessParam {
  id: string;
  name: string;
  value: number;
  unit: string;
  minThreshold: number;
  maxThreshold: number;
  targetValue: number;
}

export interface CellPerformance {
  energyWh: number;
  energyDensityWhKg: number;
  volumetricDensityWhL: number;
  cycleLife: number;
  weight: number;
  volume: number;
  maxChargeRate: number;
  maxDischargeRate: number;
  minVoltage: number;
  maxVoltage: number;
}

/* ===== 项目层 ===== */
export interface Project {
  id: string;
  name: string;
  code: string;
  description: string;
  status: 'planning' | 'in_progress' | 'completed' | 'on_hold';
  target: string;
  startDate: string;
  endDate: string;
  budget: number;
  manager: string;
  teamMembers: string[];
  phases: Phase[];
  createdAt: string;
}

/* ===== 阶段层 ===== */
export interface Phase {
  id: string;
  name: string;
  type: PhaseType;
  status: 'pending' | 'active' | 'completed' | 'blocked';
  startDate: string;
  endDate: string;
  gateCriteria: string[];
}

export type PhaseType =
  | 'project_approval'
  | 'scheme_approval'
  | 'design_freeze'
  | 'process_freeze'
  | 'mass_production_approval';

export const PHASE_CONFIG: Record<PhaseType, { label: string; order: number; color: string }> = {
  project_approval: { label: '项目批准', order: 0, color: '#3b82f6' },
  scheme_approval: { label: '方案批准', order: 1, color: '#8b5cf6' },
  design_freeze: { label: '设计冻结', order: 2, color: '#f59e0b' },
  process_freeze: { label: '工艺冻结', order: 3, color: '#ef4444' },
  mass_production_approval: { label: '量产批准', order: 4, color: '#22c55e' },
};

/* ===== 组别层 ===== */
export interface CellGroup {
  id: string;
  name: string;
  chemistry: ChemistryType;
  description: string;
  projectId: string;
  phaseId: string;
  schemeIds: string[];
  leadEngineer: string;
  createdAt: string;
}

/* ===== 试制工单 ===== */
export interface TrialWorkOrder {
  id: string;
  orderNo: string;
  schemeId: string;
  schemeName: string;
  projectName: string;
  quantity: number;
  status: 'pending' | 'pushed' | 'in_production' | 'completed' | 'failed';
  targetSystem: 'PTO' | 'MES';
  pushedAt: string | null;
  completedAt: string | null;
  bomItems: BomItem[];
  processParams: ProcessParam[];
  testPlan: TestPlanItem[];
  notes: string;
}

export interface TestPlanItem {
  id: string;
  name: string;
  type: 'PCC' | 'TVC';
  required: boolean;
  completed: boolean;
  result?: string;
}

/* ===== 检测数据 ===== */
export interface TestRecord {
  id: string;
  cellCode: string;
  batchCode: string;
  schemeId: string;
  testType: 'charge_discharge' | 'internal_resistance' | 'airtight' | 'electrical_performance';
  testDate: string;
  data: Record<string, number>;
  status: 'pass' | 'fail' | 'pending';
  workOrderId?: string;
}

export interface TestReport {
  id: string;
  title: string;
  schemeId: string;
  schemeName: string;
  projectName: string;
  generatedAt: string;
  type: 'capacity_fade' | 'dq_dv' | 'dcir_cycle' | 'comprehensive';
  dataPoints: Record<string, number>[];
  summary: Record<string, string | number>;
  status: 'draft' | 'final';
}

/* ===== 化学体系配置 ===== */
export interface ChemistryInfo {
  name: string;
  fullName: string;
  nominalVoltage: number;
  minVoltage: number;
  maxVoltage: number;
  energyDensityRange: [number, number];
  cycleLifeRange: [number, number];
  cathode: string;
  anode: string;
  color: string;
}

export const CHEMISTRY_OPTIONS: Record<ChemistryType, ChemistryInfo> = {
  LFP: {
    name: 'LFP', fullName: '磷酸铁锂', nominalVoltage: 3.2, minVoltage: 2.5, maxVoltage: 3.65,
    energyDensityRange: [90, 160], cycleLifeRange: [2000, 5000],
    cathode: 'LiFePO4', anode: '石墨', color: '#22c55e',
  },
  NMC: {
    name: 'NMC', fullName: '三元锂 (镍锰钴)', nominalVoltage: 3.7, minVoltage: 2.7, maxVoltage: 4.2,
    energyDensityRange: [150, 250], cycleLifeRange: [1000, 2000],
    cathode: 'LiNiMnCoO2', anode: '石墨/硅碳', color: '#3b82f6',
  },
  NCA: {
    name: 'NCA', fullName: '镍钴铝酸锂', nominalVoltage: 3.6, minVoltage: 2.5, maxVoltage: 4.2,
    energyDensityRange: [180, 260], cycleLifeRange: [500, 1500],
    cathode: 'LiNiCoAlO2', anode: '石墨', color: '#8b5cf6',
  },
  LCO: {
    name: 'LCO', fullName: '钴酸锂', nominalVoltage: 3.7, minVoltage: 3.0, maxVoltage: 4.2,
    energyDensityRange: [150, 200], cycleLifeRange: [500, 1000],
    cathode: 'LiCoO2', anode: '石墨', color: '#f43f5e',
  },
  LTO: {
    name: 'LTO', fullName: '钛酸锂', nominalVoltage: 2.4, minVoltage: 1.5, maxVoltage: 2.85,
    energyDensityRange: [50, 80], cycleLifeRange: [5000, 10000],
    cathode: 'LMO/LFP', anode: 'Li4Ti5O12', color: '#f59e0b',
  },
  NA: {
    name: 'Na-ion', fullName: '钠离子电池', nominalVoltage: 3.1, minVoltage: 2.0, maxVoltage: 3.9,
    energyDensityRange: [100, 160], cycleLifeRange: [2000, 4000],
    cathode: '层状氧化物/普鲁士蓝', anode: '硬碳', color: '#06b6d4',
  },
};

export const FORM_FACTOR_OPTIONS: Record<FormFactorType, { name: string; desc: string }> = {
  cylindrical: { name: '圆柱形', desc: '18650/21700/4680 等标准圆柱规格' },
  prismatic: { name: '方形', desc: '铝壳方形电芯，高空间利用率' },
  pouch: { name: '软包', desc: '铝塑膜封装，轻薄灵活' },
};

export const PROJECT_STATUS_CONFIG: Record<Project['status'], { label: string; color: string }> = {
  planning: { label: '规划中', color: '#94a3b8' },
  in_progress: { label: '进行中', color: '#3b82f6' },
  completed: { label: '已完成', color: '#22c55e' },
  on_hold: { label: '已暂停', color: '#f59e0b' },
};

export function createDefaultCellDesign(): CellDesign {
  return {
    id: crypto.randomUUID(), name: '新电芯设计', description: '',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    chemistry: 'NMC', formFactor: 'cylindrical',
    dimensions: { diameter: 21, height: 70, width: 50, length: 100, thickness: 7 },
    nominalCapacity: 5, nominalVoltage: 3.7,
    cathodeMaterial: 'LiNiMnCoO2', anodeMaterial: '石墨/硅碳',
    electrolyteType: '液态电解液', separatorThickness: 25, electrodeLayers: 20,
    maxChargeRate: 1, maxDischargeRate: 3,
    operatingTempMin: -20, operatingTempMax: 60,
    version: 'v1.0', groupId: undefined, bomItems: [], processParams: [],
  };
}

export function createDefaultProject(): Project {
  return {
    id: crypto.randomUUID(), name: '新研发项目', code: `PRJ-${Date.now().toString(36).toUpperCase()}`,
    description: '', status: 'planning', target: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 180 * 86400000).toISOString().split('T')[0],
    budget: 0, manager: '', teamMembers: [],
    phases: [
      { id: crypto.randomUUID(), name: '项目批准', type: 'project_approval', status: 'pending', startDate: '', endDate: '', gateCriteria: ['项目可行性报告', '预算审批'] },
      { id: crypto.randomUUID(), name: '方案批准', type: 'scheme_approval', status: 'pending', startDate: '', endDate: '', gateCriteria: ['方案设计报告', '仿真验证结果'] },
      { id: crypto.randomUUID(), name: '设计冻结', type: 'design_freeze', status: 'pending', startDate: '', endDate: '', gateCriteria: ['设计评审通过', 'BOM 确认'] },
      { id: crypto.randomUUID(), name: '工艺冻结', type: 'process_freeze', status: 'pending', startDate: '', endDate: '', gateCriteria: ['工艺验证报告', 'SPC 分析'] },
      { id: crypto.randomUUID(), name: '量产批准', type: 'mass_production_approval', status: 'pending', startDate: '', endDate: '', gateCriteria: ['试制总结报告', '客户确认'] },
    ],
    createdAt: new Date().toISOString(),
  };
}
