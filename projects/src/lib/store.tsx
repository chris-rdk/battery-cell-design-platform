'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  type CellDesign, type Project, type Phase, type CellGroup, type TrialWorkOrder,
  type TestRecord, type TestReport, type BomItem, type ProcessParam,
  createDefaultCellDesign, createDefaultProject, CHEMISTRY_OPTIONS,
} from './types';

/* ===== Preset Data ===== */
type PhaseStatus = Project['phases'][0]['status'];

/** Build 5 standard gate phases; `activeIndex` 0–4 marks current stage (others completed before / pending after). */
function makePhases(prefix: string, activeIndex: number, startYear = 2025): Phase[] {
  const defs: Array<{ name: string; type: Phase['type']; criteria: string[] }> = [
    { name: '项目批准', type: 'project_approval', criteria: ['项目可行性报告', '预算审批'] },
    { name: '方案批准', type: 'scheme_approval', criteria: ['方案设计报告', '仿真验证结果'] },
    { name: '设计冻结', type: 'design_freeze', criteria: ['设计评审通过', 'BOM 确认'] },
    { name: '工艺冻结', type: 'process_freeze', criteria: ['工艺验证报告', 'SPC 分析'] },
    { name: '量产批准', type: 'mass_production_approval', criteria: ['试制总结报告', '客户确认'] },
  ];
  return defs.map((d, i) => {
    let status: PhaseStatus = 'pending';
    if (i < activeIndex) status = 'completed';
    else if (i === activeIndex) status = 'active';
    const m = String((i % 12) + 1).padStart(2, '0');
    const m2 = String(((i + 2) % 12) + 1).padStart(2, '0');
    const y = startYear + Math.floor(i / 6);
    return {
      id: `${prefix}-${i + 1}`,
      name: d.name,
      type: d.type,
      status,
      startDate: `${y}-${m}-01`,
      endDate: `${y}-${m2}-28`,
      gateCriteria: d.criteria,
    };
  });
}

export const PRESET_PROJECTS: Project[] = [
  {
    id: 'proj-1', name: '乘用车 314Ah 方形电芯', code: 'PRJ-PV-314',
    description: '乘用车主流量产平台，LFP 314Ah 方形铝壳电芯，兼顾能量密度与成本',
    status: 'in_progress', target: '标称 314Ah，循环 ≥4000 次，通过整车标定',
    startDate: '2025-01-15', endDate: '2025-12-31', budget: 3200000, manager: '张工',
    teamMembers: ['张工', '李工', '王工', '陈工'],
    phases: makePhases('ph-1', 2, 2025),
    createdAt: '2025-01-15T00:00:00Z',
  },
  {
    id: 'proj-2', name: '储能 280Ah 长循环电芯', code: 'PRJ-ESS-280',
    description: '大型储能电站用 LFP 长循环方形电芯，强调日历寿命与系统成本',
    status: 'in_progress', target: '循环寿命 ≥6000 次，成本 ≤0.4 元/Wh',
    startDate: '2025-03-01', endDate: '2026-03-31', budget: 3500000, manager: '李工',
    teamMembers: ['李工', '赵工', '刘工'],
    phases: makePhases('ph-2', 1, 2025),
    createdAt: '2025-03-01T00:00:00Z',
  },
  {
    id: 'proj-3', name: '钠离子储能预研', code: 'PRJ-NA-ESS',
    description: '钠离子电芯储能场景预研，层状氧化物 / 普鲁士蓝正极路线并行',
    status: 'planning', target: '能量密度 ≥120Wh/kg，完成 A 样验证',
    startDate: '2025-06-01', endDate: '2026-06-30', budget: 1500000, manager: '王工',
    teamMembers: ['王工', '孙工'],
    phases: makePhases('ph-3', 0, 2025),
    createdAt: '2025-05-01T00:00:00Z',
  },
  {
    id: 'proj-4', name: '乘用车 4680 大圆柱', code: 'PRJ-PV-4680',
    description: '乘用车 4680 大圆柱平台，干电极与高速卷绕工艺验证',
    status: 'in_progress', target: '单体能量 ≥100Wh，卷绕良率 ≥98%',
    startDate: '2025-02-01', endDate: '2026-01-31', budget: 4200000, manager: '陈工',
    teamMembers: ['陈工', '周工', '吴工'],
    phases: makePhases('ph-4', 3, 2025),
    createdAt: '2025-02-01T00:00:00Z',
  },
  {
    id: 'proj-5', name: '商用车 324Ah 方形电芯', code: 'PRJ-CV-324',
    description: '商用车（重卡/客车）用 324Ah 大容量方形电芯，强调循环与快充兼顾',
    status: 'in_progress', target: '标称 324Ah，1C 充电，循环 ≥5000 次',
    startDate: '2025-01-20', endDate: '2025-11-30', budget: 3000000, manager: '赵工',
    teamMembers: ['赵工', '孙工', '钱工'],
    phases: makePhases('ph-5', 2, 2025),
    createdAt: '2025-01-20T00:00:00Z',
  },
  {
    id: 'proj-6', name: '乘用车 21700 圆柱动力', code: 'PRJ-PV-21700',
    description: '乘用车 / 高性能车型 21700 圆柱电芯，三元高镍体系',
    status: 'in_progress', target: '能量密度 ≥250Wh/kg，放电 ≥3C',
    startDate: '2025-04-01', endDate: '2026-02-28', budget: 2600000, manager: '刘工',
    teamMembers: ['刘工', '张工'],
    phases: makePhases('ph-6', 1, 2025),
    createdAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'proj-7', name: '储能 588Ah 超大方形', code: 'PRJ-ESS-588',
    description: '下一代储能超大容量 588Ah 方形电芯，降低系统集成成本',
    status: 'planning', target: '标称 588Ah，完成中试线验证',
    startDate: '2025-08-01', endDate: '2026-12-31', budget: 4800000, manager: '周工',
    teamMembers: ['周工', '郑工', '王工'],
    phases: makePhases('ph-7', 0, 2025),
    createdAt: '2025-07-15T00:00:00Z',
  },
  {
    id: 'proj-8', name: '商用车 314Ah 快充版', code: 'PRJ-CV-314FC',
    description: '商用车场景 314Ah 快充型号，优化极耳与电解液配方',
    status: 'completed', target: '2C 快充，温升可控，国标安全通过',
    startDate: '2024-06-01', endDate: '2025-05-31', budget: 2400000, manager: '孙工',
    teamMembers: ['孙工', '李工'],
    phases: makePhases('ph-8', 5, 2024).map((p) => ({ ...p, status: 'completed' as const })),
    createdAt: '2024-06-01T00:00:00Z',
  },
  {
    id: 'proj-9', name: '圆柱 18650/21700 消费动力', code: 'PRJ-CYL-CONS',
    description: '消费电子与轻动力圆柱平台，覆盖 18650 / 21700 规格族',
    status: 'on_hold', target: '统一工艺窗口，良率 ≥97%',
    startDate: '2025-03-15', endDate: '2026-09-30', budget: 1800000, manager: '钱工',
    teamMembers: ['钱工', '陈工', '吴工'],
    phases: makePhases('ph-9', 1, 2025),
    createdAt: '2025-03-10T00:00:00Z',
  },
  {
    id: 'proj-10', name: '钠离子乘用车试用', code: 'PRJ-NA-PV',
    description: '钠离子电芯乘用车试用项目，评估低温与成本优势',
    status: 'planning', target: '-20°C 容量保持率 ≥80%，完成整车路试',
    startDate: '2025-09-01', endDate: '2026-08-31', budget: 2100000, manager: '吴工',
    teamMembers: ['吴工', '郑工'],
    phases: makePhases('ph-10', 0, 2025),
    createdAt: '2025-08-20T00:00:00Z',
  },
];

const GROUP_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;
const GROUP_ENGINEERS = ['张工', '李工', '王工', '赵工', '陈工', '刘工', '周工', '孙工', '钱工', '吴工'];

/** Deterministic 1–5 so presets stay stable across reloads. */
function groupCountFor(projectIndex: number): number {
  return ((projectIndex * 3 + 2) % 5) + 1;
}

function primaryChemistry(project: Project): CellGroup['chemistry'] {
  if (project.code.includes('NA')) return 'NA';
  if (project.code.includes('4680') || project.code.includes('21700') || project.code.includes('CYL')) return 'NMC';
  if (project.code.includes('314FC')) return 'LFP';
  return 'LFP';
}

function buildPresetGroups(projects: Project[]): CellGroup[] {
  const chemCycle: CellGroup['chemistry'][] = ['LFP', 'NMC', 'NCA', 'LTO', 'NA'];
  const out: CellGroup[] = [];
  projects.forEach((proj, pi) => {
    const n = groupCountFor(pi);
    const phase =
      proj.phases.find((p) => p.status === 'active') ||
      proj.phases.find((p) => p.status === 'completed') ||
      proj.phases[0];
    for (let i = 0; i < n; i++) {
      const letter = GROUP_LETTERS[i];
      out.push({
        id: `grp-${proj.id}-${letter}`,
        name: `${letter}组`,
        chemistry: i === 0 ? primaryChemistry(proj) : chemCycle[(pi + i) % chemCycle.length],
        description: `${proj.name} · ${letter}组`,
        projectId: proj.id,
        phaseId: phase.id,
        schemeIds: [],
        leadEngineer: GROUP_ENGINEERS[(pi + i) % GROUP_ENGINEERS.length],
        createdAt: proj.createdAt,
      });
    }
  });
  return out;
}

const PRESET_GROUPS_BASE = buildPresetGroups(PRESET_PROJECTS);

export const PRESET_DESIGNS: CellDesign[] = [
  {
    id: 'preset-18650', name: '18650 标准圆柱', description: '经典 18650 圆柱电芯，NMC 三元体系',
    createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-15T00:00:00Z',
    chemistry: 'NMC', formFactor: 'cylindrical',
    dimensions: { diameter: 18, height: 65, width: 18, length: 65, thickness: 18 },
    nominalCapacity: 3.4, nominalVoltage: 3.7, cathodeMaterial: 'LiNiMnCoO2', anodeMaterial: '石墨',
    electrolyteType: '液态电解液', separatorThickness: 25, electrodeLayers: 16,
    maxChargeRate: 1, maxDischargeRate: 2, operatingTempMin: -20, operatingTempMax: 60,
    version: 'v2.1', groupId: 'grp-proj-1-A',
    bomItems: [
      { id: 'bom-1', name: 'NMC532 正极粉', specification: 'D50=12μm', quantity: 45.2, unit: 'g', supplier: '当升科技', costPerUnit: 0.18 },
      { id: 'bom-2', name: '石墨负极粉', specification: '人造石墨', quantity: 22.5, unit: 'g', supplier: '璞泰来', costPerUnit: 0.06 },
      { id: 'bom-3', name: 'PE隔膜', specification: '25μm 湿法', quantity: 0.8, unit: 'm²', supplier: '恩捷股份', costPerUnit: 1.2 },
      { id: 'bom-4', name: '电解液', specification: 'LiPF6/EC+DMC', quantity: 4.5, unit: 'mL', supplier: '天赐材料', costPerUnit: 0.35 },
    ],
    processParams: [
      { id: 'pp-1', name: '涂布面密度', value: 18.5, unit: 'mg/cm²', minThreshold: 17.5, maxThreshold: 19.5, targetValue: 18.5 },
      { id: 'pp-2', name: '辊压压实密度', value: 3.4, unit: 'g/cm³', minThreshold: 3.2, maxThreshold: 3.6, targetValue: 3.4 },
      { id: 'pp-3', name: '注液量', value: 4.5, unit: 'mL', minThreshold: 4.2, maxThreshold: 4.8, targetValue: 4.5 },
    ],
  },
  {
    id: 'preset-21700', name: '21700 高容量圆柱', description: '大容量 21700 圆柱电芯，高能量密度',
    createdAt: '2025-06-15T00:00:00Z', updatedAt: '2025-07-20T00:00:00Z',
    chemistry: 'NMC', formFactor: 'cylindrical',
    dimensions: { diameter: 21, height: 70, width: 21, length: 70, thickness: 21 },
    nominalCapacity: 5.0, nominalVoltage: 3.6, cathodeMaterial: 'LiNi0.8Mn0.1Co0.1O2', anodeMaterial: '硅碳复合',
    electrolyteType: '液态电解液', separatorThickness: 20, electrodeLayers: 22,
    maxChargeRate: 1, maxDischargeRate: 3, operatingTempMin: -20, operatingTempMax: 60,
    version: 'v1.3', groupId: 'grp-proj-1-B',
    bomItems: [
      { id: 'bom-5', name: 'NMC811 正极粉', specification: 'D50=10μm', quantity: 68.5, unit: 'g', supplier: '容百科技', costPerUnit: 0.22 },
      { id: 'bom-6', name: '硅碳负极', specification: 'Si-C 复合', quantity: 28.0, unit: 'g', supplier: '贝特瑞', costPerUnit: 0.15 },
    ],
    processParams: [
      { id: 'pp-4', name: '涂布面密度', value: 20.2, unit: 'mg/cm²', minThreshold: 19.0, maxThreshold: 21.0, targetValue: 20.2 },
      { id: 'pp-5', name: '辊压压实密度', value: 3.5, unit: 'g/cm³', minThreshold: 3.3, maxThreshold: 3.7, targetValue: 3.5 },
    ],
  },
  {
    id: 'preset-lfp280', name: '储能 280Ah 方形', description: '储能用大容量磷酸铁锂方形电芯，长循环寿命',
    createdAt: '2025-05-10T00:00:00Z', updatedAt: '2025-07-01T00:00:00Z',
    chemistry: 'LFP', formFactor: 'prismatic',
    dimensions: { diameter: 0, height: 173, width: 174, length: 71, thickness: 28 },
    nominalCapacity: 280, nominalVoltage: 3.2, cathodeMaterial: 'LiFePO4', anodeMaterial: '石墨',
    electrolyteType: '液态电解液', separatorThickness: 30, electrodeLayers: 60,
    maxChargeRate: 0.5, maxDischargeRate: 1, operatingTempMin: -20, operatingTempMax: 55,
    version: 'v3.0', groupId: 'grp-proj-2-A',
    bomItems: [
      { id: 'bom-7', name: 'LFP 正极粉', specification: '纳米级', quantity: 1850, unit: 'g', supplier: '湖南裕能', costPerUnit: 0.055 },
      { id: 'bom-8', name: '石墨负极粉', specification: '人造石墨', quantity: 1100, unit: 'g', supplier: '璞泰来', costPerUnit: 0.06 },
    ],
    processParams: [
      { id: 'pp-6', name: '涂布面密度', value: 24.0, unit: 'mg/cm²', minThreshold: 23.0, maxThreshold: 25.0, targetValue: 24.0 },
    ],
  },
  {
    id: 'preset-nca21700', name: 'NCA 21700 动力圆柱', description: '高功率 NCA 圆柱电芯',
    createdAt: '2025-06-01T00:00:00Z', updatedAt: '2025-07-10T00:00:00Z',
    chemistry: 'NCA', formFactor: 'cylindrical',
    dimensions: { diameter: 21, height: 70, width: 21, length: 70, thickness: 21 },
    nominalCapacity: 4.8, nominalVoltage: 3.6, cathodeMaterial: 'LiNiCoAlO2', anodeMaterial: '硅碳复合',
    electrolyteType: '液态电解液', separatorThickness: 16, electrodeLayers: 24,
    maxChargeRate: 1.5, maxDischargeRate: 4, operatingTempMin: -10, operatingTempMax: 60,
    version: 'v1.0', groupId: 'grp-proj-1-C', bomItems: [], processParams: [],
  },
  {
    id: 'preset-pouch-nmc', name: '乘用车软包 100Ah', description: '乘用车高能量密度软包电芯备选规格',
    createdAt: '2025-04-20T00:00:00Z', updatedAt: '2025-06-30T00:00:00Z',
    chemistry: 'NMC', formFactor: 'pouch',
    dimensions: { diameter: 0, height: 0, width: 165, length: 235, thickness: 9 },
    nominalCapacity: 100, nominalVoltage: 3.7, cathodeMaterial: 'LiNi0.8Mn0.1Co0.1O2', anodeMaterial: '石墨/硅碳',
    electrolyteType: '液态电解液', separatorThickness: 20, electrodeLayers: 40,
    maxChargeRate: 1, maxDischargeRate: 2, operatingTempMin: -20, operatingTempMax: 55,
    version: 'v2.0', groupId: 'grp-proj-1-A', bomItems: [], processParams: [],
  },
  {
    id: 'preset-lto', name: '商用车 LTO 快充样件', description: '商用车快充验证用钛酸锂样件',
    createdAt: '2025-03-15T00:00:00Z', updatedAt: '2025-05-20T00:00:00Z',
    chemistry: 'LTO', formFactor: 'prismatic',
    dimensions: { diameter: 0, height: 130, width: 120, length: 55, thickness: 22 },
    nominalCapacity: 40, nominalVoltage: 2.4, cathodeMaterial: 'LiMn2O4', anodeMaterial: 'Li4Ti5O12',
    electrolyteType: '液态电解液', separatorThickness: 25, electrodeLayers: 30,
    maxChargeRate: 6, maxDischargeRate: 10, operatingTempMin: -30, operatingTempMax: 55,
    version: 'v1.2', groupId: 'grp-proj-5-A', bomItems: [], processParams: [],
  },
];

const PRESET_GROUPS: CellGroup[] = PRESET_GROUPS_BASE.map((g) => ({
  ...g,
  schemeIds: PRESET_DESIGNS.filter((d) => d.groupId === g.id).map((d) => d.id),
}));

export const PRESET_WORK_ORDERS: TrialWorkOrder[] = [
  {
    id: 'wo-1', orderNo: 'WO-2025-001', schemeId: 'preset-21700', schemeName: '21700 高容量圆柱',
    projectName: '乘用车 21700 圆柱动力', quantity: 50, status: 'in_production', targetSystem: 'MES',
    pushedAt: '2025-07-10T08:30:00Z', completedAt: null, notes: '首批试制，关注硅碳负极膨胀问题',
    bomItems: PRESET_DESIGNS[1].bomItems, processParams: PRESET_DESIGNS[1].processParams,
    testPlan: [
      { id: 'tp-1', name: '充放电性能测试', type: 'TVC', required: true, completed: false },
      { id: 'tp-2', name: '内阻测试', type: 'PCC', required: true, completed: true, result: 'DCIR: 15.2mΩ' },
      { id: 'tp-3', name: '气密性测试', type: 'PCC', required: true, completed: true, result: '泄漏率 <0.1Pa·m³/s' },
    ],
  },
  {
    id: 'wo-2', orderNo: 'WO-2025-002', schemeId: 'preset-lfp280', schemeName: 'LFP 280Ah 方形',
    projectName: '储能 280Ah 长循环电芯', quantity: 20, status: 'pushed', targetSystem: 'PTO',
    pushedAt: '2025-07-18T14:00:00Z', completedAt: null, notes: '验证长循环性能',
    bomItems: PRESET_DESIGNS[2].bomItems, processParams: PRESET_DESIGNS[2].processParams,
    testPlan: [
      { id: 'tp-4', name: '容量标定', type: 'TVC', required: true, completed: false },
      { id: 'tp-5', name: '100次循环测试', type: 'TVC', required: true, completed: false },
    ],
  },
  {
    id: 'wo-3', orderNo: 'WO-2025-003', schemeId: 'preset-18650', schemeName: '18650 标准圆柱',
    projectName: '圆柱 18650/21700 消费动力', quantity: 100, status: 'completed', targetSystem: 'MES',
    pushedAt: '2025-06-15T09:00:00Z', completedAt: '2025-07-05T17:30:00Z', notes: '试制完成，良率 96%',
    bomItems: PRESET_DESIGNS[0].bomItems, processParams: PRESET_DESIGNS[0].processParams,
    testPlan: [
      { id: 'tp-6', name: '充放电性能测试', type: 'TVC', required: true, completed: true, result: '容量 3.38Ah，效率 99.2%' },
      { id: 'tp-7', name: '内阻测试', type: 'PCC', required: true, completed: true, result: 'ACIR: 8.5mΩ' },
      { id: 'tp-8', name: '电性能综合测试', type: 'TVC', required: true, completed: true, result: '全部合格' },
    ],
  },
];

export const PRESET_TEST_RECORDS: TestRecord[] = Array.from({ length: 20 }, (_, i) => ({
  id: `tr-${i + 1}`,
  cellCode: `CELL-${2025}${String(i + 1).padStart(4, '0')}`,
  batchCode: `BATCH-${i < 10 ? 'WO-001' : 'WO-003'}`,
  schemeId: i < 10 ? 'preset-21700' : 'preset-18650',
  testType: (['charge_discharge', 'internal_resistance', 'airtight', 'electrical_performance'] as const)[i % 4],
  testDate: new Date(2025, 6, 1 + i).toISOString(),
  data: {
    capacity: 3.2 + Math.random() * 0.4,
    voltage: 3.5 + Math.random() * 0.3,
    resistance: 10 + Math.random() * 12,
    efficiency: 95 + Math.random() * 5,
    temperature: 22 + Math.random() * 8,
  },
  status: (['pass', 'pass', 'pass', 'pass', 'fail'] as const)[i % 5],
  workOrderId: i < 10 ? 'wo-1' : 'wo-3',
}));

/* ===== Store Interface ===== */
interface AppState {
  projects: Project[];
  designs: CellDesign[];
  groups: CellGroup[];
  workOrders: TrialWorkOrder[];
  testRecords: TestRecord[];
  reports: TestReport[];
  currentDesign: CellDesign;
  selectedIds: Set<string>;
  isExplodedView: boolean;
  activeProjectId: string | null;

  setCurrentDesign: (d: CellDesign) => void;
  updateCurrentDesign: (u: Partial<CellDesign>) => void;
  saveDesign: (design?: CellDesign) => void;
  deleteDesign: (id: string) => void;
  duplicateDesign: (id: string) => void;
  toggleSelected: (id: string) => void;
  clearSelection: () => void;
  toggleExplodedView: () => void;
  resetToDefault: () => void;

  addProject: (p: Project) => void;
  updateProject: (id: string, u: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  updatePhaseStatus: (projectId: string, phaseId: string, status: Phase['status']) => void;
  setActiveProjectId: (id: string | null) => void;

  addGroup: (g: CellGroup) => void;
  updateGroup: (id: string, u: Partial<CellGroup>) => void;
  deleteGroup: (id: string) => void;

  pushToTrial: (schemeId: string, quantity: number, targetSystem: 'PTO' | 'MES', notes: string) => void;
  updateWorkOrderStatus: (id: string, status: TrialWorkOrder['status']) => void;

  addTestRecord: (r: TestRecord) => void;
  generateReport: (schemeId: string, type: TestReport['type']) => TestReport | undefined;
}

function resolveProjectName(
  scheme: CellDesign,
  groups: CellGroup[],
  projects: Project[]
): string {
  if (!scheme.groupId) return '未关联项目';
  const group = groups.find((g) => g.id === scheme.groupId);
  if (!group) return '未关联项目';
  return projects.find((p) => p.id === group.projectId)?.name || '未关联项目';
}

const StoreContext = createContext<AppState | null>(null);
const STORAGE_KEY = 'cellforge-platform-v6';

function loadState() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return null;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>(PRESET_PROJECTS);
  const [designs, setDesigns] = useState<CellDesign[]>(PRESET_DESIGNS);
  const [groups, setGroups] = useState<CellGroup[]>(PRESET_GROUPS);
  const [workOrders, setWorkOrders] = useState<TrialWorkOrder[]>(PRESET_WORK_ORDERS);
  const [testRecords, setTestRecords] = useState<TestRecord[]>(PRESET_TEST_RECORDS);
  const [reports, setReports] = useState<TestReport[]>([]);
  const [currentDesign, setCurrentDesignState] = useState<CellDesign>(() => createDefaultCellDesign());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isExplodedView, setIsExplodedView] = useState(false);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = loadState();
    if (saved) {
      if (saved.projects?.length) setProjects(saved.projects);
      if (saved.designs?.length) setDesigns(saved.designs);
      if (saved.groups?.length) setGroups(saved.groups);
      if (saved.workOrders?.length) setWorkOrders(saved.workOrders);
      if (saved.testRecords?.length) setTestRecords(saved.testRecords);
      if (saved.reports?.length) setReports(saved.reports);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const data = { projects, designs, groups, workOrders, testRecords, reports };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [projects, designs, groups, workOrders, testRecords, reports, loaded]);

  const updateCurrentDesign = useCallback((updates: Partial<CellDesign>) => {
    setCurrentDesignState((prev) => {
      const next = { ...prev, ...updates, updatedAt: new Date().toISOString() };
      if (updates.chemistry) {
        const chem = CHEMISTRY_OPTIONS[updates.chemistry];
        next.nominalVoltage = chem.nominalVoltage;
        next.cathodeMaterial = chem.cathode;
        next.anodeMaterial = chem.anode;
      }
      return next;
    });
  }, []);

  const saveDesign = useCallback((design?: CellDesign) => {
    const base = design || currentDesign;
    const saved = { ...base, updatedAt: new Date().toISOString() };
    if (design) setCurrentDesignState(saved);
    setDesigns((prev) => {
      const idx = prev.findIndex((d) => d.id === saved.id);
      if (idx >= 0) {
        const n = [...prev];
        n[idx] = saved;
        return n;
      }
      return [...prev, saved];
    });
    if (saved.groupId) {
      setGroups((prev) =>
        prev.map((g) => {
          if (g.id !== saved.groupId) {
            return g.schemeIds.includes(saved.id)
              ? { ...g, schemeIds: g.schemeIds.filter((sid) => sid !== saved.id) }
              : g;
          }
          if (g.schemeIds.includes(saved.id)) return g;
          return { ...g, schemeIds: [...g.schemeIds, saved.id] };
        })
      );
    }
  }, [currentDesign]);

  const deleteDesign = useCallback((id: string) => {
    setDesigns((p) => p.filter((d) => d.id !== id));
    setGroups((prev) =>
      prev.map((g) =>
        g.schemeIds.includes(id)
          ? { ...g, schemeIds: g.schemeIds.filter((sid) => sid !== id) }
          : g
      )
    );
    setSelectedIds((p) => {
      const n = new Set(p);
      n.delete(id);
      return n;
    });
    setCurrentDesignState((prev) => (prev.id === id ? createDefaultCellDesign() : prev));
  }, []);

  const duplicateDesign = useCallback((id: string) => {
    const src = designs.find((d) => d.id === id);
    if (!src) return;
    const copy: CellDesign = {
      ...src,
      id: crypto.randomUUID(),
      name: `${src.name} (副本)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setDesigns((prev) => [...prev, copy]);
    if (copy.groupId) {
      setGroups((groupsPrev) =>
        groupsPrev.map((g) =>
          g.id === copy.groupId ? { ...g, schemeIds: [...g.schemeIds, copy.id] } : g
        )
      );
    }
  }, [designs]);

  const toggleSelected = useCallback((id: string) => {
    setSelectedIds((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }, []);
  const clearSelection = useCallback(() => setSelectedIds(new Set()), []);
  const toggleExplodedView = useCallback(() => setIsExplodedView((v) => !v), []);
  const resetToDefault = useCallback(() => setCurrentDesignState(createDefaultCellDesign()), []);

  const addProject = useCallback((p: Project) => setProjects((prev) => [...prev, p]), []);
  const updateProject = useCallback((id: string, u: Partial<Project>) => {
    setProjects((p) => p.map((proj) => proj.id === id ? { ...proj, ...u } : proj));
  }, []);
  const deleteProject = useCallback((id: string) => {
    setGroups((prevGroups) => {
      const removedGroupIds = new Set(prevGroups.filter((g) => g.projectId === id).map((g) => g.id));
      setDesigns((prevDesigns) =>
        prevDesigns.map((d) =>
          d.groupId && removedGroupIds.has(d.groupId) ? { ...d, groupId: undefined } : d
        )
      );
      return prevGroups.filter((gr) => gr.projectId !== id);
    });
    setProjects((p) => p.filter((proj) => proj.id !== id));
    setActiveProjectId((prev) => (prev === id ? null : prev));
  }, []);
  const updatePhaseStatus = useCallback((projectId: string, phaseId: string, status: Project['phases'][0]['status']) => {
    setProjects((p) => p.map((proj) => proj.id === projectId ? {
      ...proj, phases: proj.phases.map((ph) => ph.id === phaseId ? { ...ph, status } : ph),
    } : proj));
  }, []);

  const addGroup = useCallback((g: CellGroup) => setGroups((prev) => [...prev, g]), []);
  const updateGroup = useCallback((id: string, u: Partial<CellGroup>) => {
    setGroups((p) => p.map((g) => g.id === id ? { ...g, ...u } : g));
  }, []);
  const deleteGroup = useCallback((id: string) => {
    setGroups((p) => p.filter((g) => g.id !== id));
    setDesigns((prev) =>
      prev.map((d) => (d.groupId === id ? { ...d, groupId: undefined } : d))
    );
  }, []);

  const pushToTrial = useCallback((schemeId: string, quantity: number, targetSystem: 'PTO' | 'MES', notes: string) => {
    const scheme = designs.find((d) => d.id === schemeId);
    if (!scheme) return;
    const projectName = resolveProjectName(scheme, groups, projects);
    const wo: TrialWorkOrder = {
      id: crypto.randomUUID(),
      orderNo: `WO-${new Date().getFullYear()}-${Date.now().toString(36).slice(-6).toUpperCase()}`,
      schemeId, schemeName: scheme.name, projectName,
      quantity, status: 'pushed', targetSystem,
      pushedAt: new Date().toISOString(), completedAt: null, notes,
      bomItems: scheme.bomItems, processParams: scheme.processParams,
      testPlan: [
        { id: crypto.randomUUID(), name: '充放电性能测试', type: 'TVC', required: true, completed: false },
        { id: crypto.randomUUID(), name: '内阻测试', type: 'PCC', required: true, completed: false },
        { id: crypto.randomUUID(), name: '气密性测试', type: 'PCC', required: scheme.formFactor !== 'pouch', completed: false },
        { id: crypto.randomUUID(), name: '电性能综合测试', type: 'TVC', required: true, completed: false },
      ],
    };
    setWorkOrders((prev) => [...prev, wo]);
  }, [designs, groups, projects]);

  const updateWorkOrderStatus = useCallback((id: string, status: TrialWorkOrder['status']) => {
    setWorkOrders((p) => p.map((wo) => wo.id === id ? {
      ...wo, status, completedAt: status === 'completed' ? new Date().toISOString() : wo.completedAt,
    } : wo));
  }, []);

  const addTestRecord = useCallback((r: TestRecord) => setTestRecords((prev) => [...prev, r]), []);

  const generateReport = useCallback((schemeId: string, type: TestReport['type']) => {
    const scheme = designs.find((d) => d.id === schemeId);
    if (!scheme) return undefined;
    const report: TestReport = {
      id: crypto.randomUUID(), title: `${scheme.name} - ${type === 'capacity_fade' ? '容量衰减' : type === 'dq_dv' ? 'dQ/dV' : type === 'dcir_cycle' ? 'DCIR' : '综合'}分析报告`,
      schemeId, schemeName: scheme.name, projectName: resolveProjectName(scheme, groups, projects),
      generatedAt: new Date().toISOString(), type,
      dataPoints: Array.from({ length: 50 }, (_, i) => ({
        cycle: i * 50,
        capacity: 100 - Math.pow(i / 50, 1.3) * 15 + Math.random() * 2,
        dcir: 10 + Math.pow(i / 50, 1.5) * 8 + Math.random(),
        efficiency: 99 - i * 0.05 + Math.random() * 0.3,
      })),
      summary: {
        初始容量: `${scheme.nominalCapacity}Ah`,
        当前保持率: `${(92 + Math.random() * 6).toFixed(1)}%`,
        平均效率: `${(98 + Math.random() * 1.5).toFixed(2)}%`,
        测试状态: '合格',
      },
      status: 'final',
    };
    setReports((prev) => [...prev, report]);
    return report;
  }, [designs, groups, projects]);

  return (
    <StoreContext.Provider value={{
      projects, designs, groups, workOrders, testRecords, reports,
      currentDesign, selectedIds, isExplodedView, activeProjectId,
      setCurrentDesign: setCurrentDesignState, updateCurrentDesign, saveDesign,
      deleteDesign, duplicateDesign, toggleSelected, clearSelection,
      toggleExplodedView, resetToDefault,
      addProject, updateProject, deleteProject, updatePhaseStatus, setActiveProjectId,
      addGroup, updateGroup, deleteGroup,
      pushToTrial, updateWorkOrderStatus, addTestRecord, generateReport,
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
