// Agent Skills - 电芯设计平台 AI Agent 技能体系（Function Calling 版）
import { PRESET_DESIGNS, PRESET_PROJECTS, PRESET_WORK_ORDERS, PRESET_TEST_RECORDS } from './store';
import { CHEMISTRY_OPTIONS } from './types';
import { calculatePerformance } from './cell-calculations';
import type { CellDesign, ChemistryType, FormFactorType, Project } from './types';

// ===== 技能定义 =====
export interface AgentSkill {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  prompts: string[];
  parameters: ToolParameter[];
  handler: (params: Record<string, string>) => SkillResult;
}

export interface ToolParameter {
  name: string;
  type: 'string' | 'number' | 'boolean';
  description: string;
  required: boolean;
  enum?: string[];
}

export interface SkillResult {
  type: 'text' | 'table' | 'card' | 'list' | 'action';
  title: string;
  content: string;
  data?: Record<string, unknown>[];
  metadata?: Record<string, string>;
  // For action type
  actionType?: string;
  summary?: string;
  // Skill identification
  skillId?: string;
}

// ===== Function Calling Tool Definitions =====
// 用于 LLM 意图分类的工具描述
export const toolDefinitions = `你可以调用以下工具来帮助用户：

1. design_recommend - 根据需求推荐最优电芯设计方案
   参数：target(string, 必填) - 目标方向如"高能量密度""长循环""快充""安全""低成本"
   参数：chemistry(string, 可选) - 指定化学体系如 LFP/NMC/NCA/LCO/LTO

2. performance_analysis - 分析电芯方案的性能数据
   参数：scope(string, 必填) - 分析范围如"全部""LFP体系""NMC体系""圆柱"
   参数：metric(string, 可选) - 关注指标如"能量密度""循环寿命""倍率"

3. cost_estimation - 估算BOM成本并分析成本结构
   参数：scope(string, 必填) - 估算范围如"全部方案""LFP方案""NMC方案"
   参数：detail(string, 可选) - 详细程度如"概览""详细"

4. process_optimization - 提供工艺参数优化建议
   参数：process_type(string, 必填) - 工艺类型如"涂布""辊压""化成""注液""全流程"
   参数：chemistry(string, 可选) - 化学体系

5. data_query - 查询项目、工单、检测数据
   参数：query_type(string, 必填) - 查询类型如"项目""工单""检测数据""良率统计"
   参数：filter(string, 可选) - 过滤条件如"进行中""已完成"

6. chemistry_compare - 对比不同化学体系的核心参数
   参数：dimension(string, 必填) - 对比维度如"全面""安全性""成本""能量密度""循环寿命"

7. degradation_analysis - 分析循环衰减机制与寿命预测
   参数：design_name(string, 可选) - 方案名称
   参数：chemistry(string, 可选) - 化学体系

如果用户的问题不需要调用工具（如一般性技术问题），直接回答即可。`;

// ===== 技能实现 =====

// 1. 设计推荐技能 - 返回所有方案数据，由 LLM 推理推荐
function designRecommendation(params: Record<string, string>): SkillResult {
  const target = params.target || '高能量密度';
  // 优先使用传入的设计库数据，否则使用预设数据
  let allDesigns: CellDesign[] = PRESET_DESIGNS;
  if (params._designs) {
    try {
      allDesigns = JSON.parse(params._designs);
    } catch {
      // 解析失败，使用预设数据
    }
  }

  // 收集所有方案的性能数据，供 LLM 推理（字段与 API prompt 对齐）
  const designData = allDesigns.map((d: CellDesign) => {
    const perf = calculatePerformance(d);
    const dims = d.dimensions;
    const dimensions =
      d.formFactor === 'cylindrical'
        ? `Φ${dims.diameter}×${dims.height} mm`
        : `${dims.length}×${dims.width}×${dims.thickness} mm`;
    return {
      name: d.name,
      chemistry: d.chemistry,
      formFactor: d.formFactor,
      dimensions,
      nominalCapacity: d.nominalCapacity,
      nominalVoltage: d.nominalVoltage,
      energyDensityWhKg: Number(perf.energyDensityWhKg.toFixed(0)),
      volumetricDensityWhL: Number(perf.volumetricDensityWhL.toFixed(0)),
      cycleLife: perf.cycleLife,
      maxChargeRate: d.maxChargeRate,
      maxDischargeRate: d.maxDischargeRate,
      operatingTempMin: d.operatingTempMin,
      operatingTempMax: d.operatingTempMax,
      cathodeMaterial: d.cathodeMaterial,
      anodeMaterial: d.anodeMaterial,
      estimatedCost: Number((perf.energyWh * 0.6).toFixed(0)),
    };
  });

  return {
    type: 'table',
    title: `平台全部设计方案（供 LLM 推理推荐）`,
    content: `用户需求方向：${target}\n\n以下是平台中所有 ${allDesigns.length} 个设计方案的完整性能数据，请基于这些数据为用户推荐最优方案。`,
    data: designData,
    metadata: { target, totalDesigns: String(allDesigns.length), forLLMReasoning: 'true' },
  };
}

// 2. 性能分析技能
function performanceAnalysis(params: Record<string, string>): SkillResult {
  const scope = params.scope || '全部';
  let designs: CellDesign[] = PRESET_DESIGNS;
  if (params._designs) {
    try {
      designs = JSON.parse(params._designs);
    } catch {
      // keep preset
    }
  }

  if (scope !== '全部') {
    if (['LFP', 'NMC', 'NCA', 'LCO', 'LTO', 'NA'].includes(scope.toUpperCase())) {
      designs = designs.filter((d: CellDesign) => d.chemistry === scope.toUpperCase());
    } else if (scope.includes('圆柱')) {
      designs = designs.filter((d: CellDesign) => d.formFactor === 'cylindrical');
    } else if (scope.includes('方形')) {
      designs = designs.filter((d: CellDesign) => d.formFactor === 'prismatic');
    }
  }

  if (designs.length === 0) {
    return {
      type: 'text',
      title: `性能分析 - ${scope}`,
      content: `未找到匹配「${scope}」的设计方案，请换一个范围再试（如全部、LFP、NMC、圆柱）。`,
      metadata: { scope, count: '0' },
    };
  }

  const rows = designs.map((d: CellDesign) => {
    const perf = calculatePerformance(d);
    return {
      name: d.name,
      chemistry: d.chemistry,
      formFactor: d.formFactor,
      energyDensity: `${perf.energyDensityWhKg.toFixed(0)} Wh/kg`,
      cycleLife: `${perf.cycleLife}`,
      maxChargeRate: `${d.maxChargeRate}C`,
    };
  });

  const avgEnergyDensity = designs.reduce((sum: number, d: CellDesign) => sum + calculatePerformance(d).energyDensityWhKg, 0) / designs.length;
  const best = designs.reduce((bestDesign: CellDesign, d: CellDesign) =>
    calculatePerformance(d).energyDensityWhKg > calculatePerformance(bestDesign).energyDensityWhKg ? d : bestDesign
  );

  return {
    type: 'table',
    title: `性能分析 - ${scope}方案`,
    content: `共分析 ${designs.length} 个方案\n- 平均能量密度：${avgEnergyDensity.toFixed(0)} Wh/kg\n- 最优方案：${best.name}（${calculatePerformance(best).energyDensityWhKg.toFixed(0)} Wh/kg）`,
    data: rows,
    metadata: { scope, count: String(designs.length) },
  };
}

// 3. 成本估算技能
function costEstimation(params: Record<string, string>): SkillResult {
  const scope = params.scope || '全部方案';
  let designs: CellDesign[] = PRESET_DESIGNS;
  if (params._designs) {
    try {
      designs = JSON.parse(params._designs);
    } catch {
      // keep preset
    }
  }

  if (scope.includes('LFP')) designs = designs.filter((d: CellDesign) => d.chemistry === 'LFP');
  else if (scope.includes('NMC')) designs = designs.filter((d: CellDesign) => d.chemistry === 'NMC');

  const materialCosts: Record<string, number> = { LFP: 0.45, NMC: 0.72, NCA: 0.78, LCO: 0.95, LTO: 1.20, NA: 0.38 };
  const rows = designs.map((d: CellDesign) => {
    const perf = calculatePerformance(d);
    const costPerWh = materialCosts[d.chemistry] || 0.6;
    const totalCost = perf.energyWh * costPerWh;
    return {
      name: d.name,
      chemistry: d.chemistry,
      energy: `${perf.energyWh.toFixed(0)} Wh`,
      costPerWh: `${(costPerWh * 100).toFixed(0)} 分/Wh`,
      estimatedCost: `${totalCost.toFixed(0)} 元`,
    };
  });

  return {
    type: 'table',
    title: `BOM 成本估算 - ${scope}`,
    content: `基于当前材料市场行情估算\n- 正极材料成本占比约 40-55%\n- 电解液成本占比约 10-15%\n- 隔膜成本占比约 8-12%`,
    data: rows,
    metadata: { scope },
  };
}

// 4. 工艺优化技能
function processOptimization(params: Record<string, string>): SkillResult {
  const processType = params.process_type || '全流程';
  const chemistry = params.chemistry || '通用';

  const optimizations: Record<string, { title: string; items: string[] }[]> = {
    '涂布': [
      { title: '涂布均匀性优化', items: ['建议采用狭缝式涂布头，控制精度 ±1%', '涂布速度建议 8-15 m/min', '干燥温度梯度：60°C → 80°C → 100°C'] },
      { title: '面密度控制', items: ['目标面密度 CV < 1.5%', '建议在线 β 射线测厚仪实时监控', '边缘效应补偿：两侧减薄 2-3%'] },
    ],
    '辊压': [
      { title: '压实密度优化', items: ['正极压实密度目标：3.4-3.6 g/cm³', '负极压实密度目标：1.6-1.8 g/cm³', '辊压力建议 100-200 MPa'] },
      { title: '回弹控制', items: ['正极回弹率约 5-8%', '建议热辊（80-120°C）减少回弹', '多级辊压工艺可改善均匀性'] },
    ],
    '化成': [
      { title: '化成制度优化', items: ['建议阶梯式化成：0.1C → 0.2C → 0.5C', '化成温度建议 45±5°C', '负压化成可有效减少气泡'] },
      { title: 'SEI膜质量提升', items: ['首次充放电效率目标 > 92%', '建议添加 VC/FEC 成膜添加剂', '老化时间建议 24-48h'] },
    ],
  };

  const items = processType === '全流程'
    ? Object.entries(optimizations).flatMap(([key, vals]) => vals.map(v => ({ ...v, title: `${key} - ${v.title}` })))
    : (optimizations[processType] || optimizations['涂布']);

  return {
    type: 'card',
    title: `工艺优化建议 - ${processType}`,
    content: items.map((item: { title: string; items: string[] }) =>
      `**${item.title}**\n${item.items.map((i: string) => `- ${i}`).join('\n')}`
    ).join('\n\n'),
    metadata: { processType, chemistry },
  };
}

// 5. 数据查询技能
function dataQuery(params: Record<string, string>): SkillResult {
  const queryType = params.query_type || '项目';
  const projects = PRESET_PROJECTS;
  const workOrders = PRESET_WORK_ORDERS;
  const testRecords = PRESET_TEST_RECORDS;

  if (queryType.includes('项目')) {
    const rows = projects.map((p: Project) => ({
      name: p.name,
      status: p.status === 'in_progress' ? '进行中' : p.status === 'completed' ? '已完成' : '规划中',
      target: p.target,
      timeline: `${p.startDate} ~ ${p.endDate}`,
    }));
    return { type: 'table', title: '项目列表', content: `当前共 ${projects.length} 个研发项目`, data: rows };
  }

  if (queryType.includes('工单')) {
    const rows = workOrders.map((wo: { schemeName: string; orderNo: string; quantity: number; status: string }) => ({
      orderNo: wo.orderNo,
      scheme: wo.schemeName,
      quantity: String(wo.quantity),
      status:
        wo.status === 'in_production' ? '试制中'
        : wo.status === 'pushed' ? '已推送'
        : wo.status === 'pending' ? '待推送'
        : wo.status === 'completed' ? '已完成'
        : wo.status === 'failed' ? '失败'
        : wo.status === 'on_hold' ? '暂停'
        : wo.status,
    }));
    const active = workOrders.filter((wo: { status: string }) => wo.status === 'in_production').length;
    return { type: 'table', title: '试制工单', content: `共 ${workOrders.length} 个工单，${active} 个试制中`, data: rows };
  }

  if (queryType.includes('良率') || queryType.includes('统计')) {
    const total = testRecords.length;
    const pass = testRecords.filter((r: { status: string }) => r.status === 'pass').length;
    const passRate = ((pass / total) * 100).toFixed(1);
    const byType: Record<string, { total: number; pass: number }> = {};
    testRecords.forEach((r: { testType: string; status: string }) => {
      if (!byType[r.testType]) byType[r.testType] = { total: 0, pass: 0 };
      byType[r.testType].total++;
      if (r.status === 'pass') byType[r.testType].pass++;
    });
    const rows = Object.entries(byType).map(([type, stats]) => ({
      testType: type === 'charge_discharge' ? '充放电测试' : type === 'internal_resistance' ? '内阻测试' : type === 'airtight' ? '气密测试' : '电性能测试',
      total: String(stats.total),
      pass: String(stats.pass),
      passRate: `${((stats.pass / stats.total) * 100).toFixed(1)}%`,
    }));
    return { type: 'table', title: '检测良率统计', content: `总检测 ${total} 条，总良率 ${passRate}%`, data: rows };
  }

  // 检测数据
  const rows = testRecords.slice(0, 10).map((r: { cellCode: string; batchCode: string; testType: string; status: string }) => ({
    cellCode: r.cellCode,
    batch: r.batchCode,
    testType: r.testType === 'charge_discharge' ? '充放电' : r.testType === 'internal_resistance' ? '内阻' : r.testType === 'airtight' ? '气密' : '电性能',
    status: r.status === 'pass' ? '合格' : r.status === 'fail' ? '不合格' : '待测',
  }));
  return { type: 'table', title: '检测数据（最近10条）', content: `共 ${testRecords.length} 条检测记录`, data: rows };
}

// 6. 体系对比技能
function chemistryComparison(params: Record<string, string>): SkillResult {
  const dimension = params.dimension || '全面';
  const chemEntries = Object.entries(CHEMISTRY_OPTIONS) as [ChemistryType, typeof CHEMISTRY_OPTIONS[ChemistryType]][];

  const rows = chemEntries.map(([key, c]) => ({
    chemistry: `${c.name} (${c.fullName})`,
    energyDensity: `${c.energyDensityRange[0]}-${c.energyDensityRange[1]} Wh/kg`,
    cycleLife: `${c.cycleLifeRange[0]}-${c.cycleLifeRange[1]} 次`,
    nominalVoltage: `${c.nominalVoltage}V`,
    cost: key === 'LFP' ? '低' : key === 'NMC' ? '中' : key === 'LTO' ? '高' : '中高',
  }));

  return {
    type: 'table',
    title: `化学体系对比 - ${dimension}`,
    content: `对比 ${chemEntries.length} 种主流电芯化学体系的核心参数\n\n**综合推荐**：\n- 储能场景首选 LFP（安全长寿低成本）\n- 动力电池首选 NMC（高能量密度均衡性能）\n- 快充场景考虑 LTO（超长寿命极速充电）`,
    data: rows,
    metadata: { dimension },
  };
}

// 7. 衰减分析技能
function degradationAnalysis(params: Record<string, string>): SkillResult {
  const chemistry = params.chemistry || 'LFP';
  const design = PRESET_DESIGNS.find((d: CellDesign) => d.chemistry === chemistry) || PRESET_DESIGNS[0];
  const perf = calculatePerformance(design);
  const cycleAt80 = perf.cycleLife;
  const cycleAt90 = Math.round(cycleAt80 * 0.6);
  const cycleAt70 = Math.round(cycleAt80 * 1.5);

  return {
    type: 'card',
    title: `${design.name} 循环衰减分析`,
    content: `**衰减关键节点**\n- 容量保持率 90%：约 ${cycleAt90} 次循环\n- 容量保持率 80%（EOL）：约 ${cycleAt80} 次循环\n- 容量保持率 70%：约 ${cycleAt70} 次循环\n\n**衰减机制分析**\n1. **SEI膜增厚**：循环过程中负极SEI膜持续生长，消耗活性锂\n2. **正极结构退化**：${design.cathodeMaterial} 材料在反复嵌脱锂过程中晶格畸变\n3. **电解液分解**：高温/高压条件下电解液氧化分解\n4. **内阻增长**：预计 1000 次循环后 DCIR 增长 15-25%\n\n**优化建议**\n- 优化电解液添加剂（VC/FEC）提升 SEI 稳定性\n- 控制充电截止电压，避免过高电压加速正极退化\n- 优化充放电策略，避免大倍率持续充放电`,
    metadata: { design: design.name, cycleLife: String(perf.cycleLife) },
  };
}

// ===== 技能注册表 =====
export const agentSkills: AgentSkill[] = [
  {
    id: 'design_recommend',
    name: '设计推荐',
    description: '基于平台全部方案数据，由 AI 专家推理推荐最优电芯设计方案，并给出专业理由',
    icon: '🎯',
    color: '#3b82f6',
    prompts: ['推荐高能量密度方案', '推荐长寿命方案', '推荐低成本方案', '推荐快充方案'],
    parameters: [
      { name: 'target', type: 'string', description: '目标方向：高能量密度/长循环/快充/安全/低成本', required: true },
      { name: 'chemistry', type: 'string', description: '化学体系（可选）：LFP/NMC/NCA/LCO/LTO', required: false },
    ],
    handler: designRecommendation,
  },
  {
    id: 'performance_analysis',
    name: '性能分析',
    description: '分析电芯性能数据，发现优化方向',
    icon: '📊',
    color: '#22c55e',
    prompts: ['分析所有方案性能', '分析LFP体系性能', '分析NMC体系性能', '哪些方案能量密度最高'],
    parameters: [
      { name: 'scope', type: 'string', description: '分析范围：全部/LFP体系/NMC体系/圆柱/方形', required: true },
      { name: 'metric', type: 'string', description: '关注指标（可选）：能量密度/循环寿命/倍率', required: false },
    ],
    handler: performanceAnalysis,
  },
  {
    id: 'cost_estimation',
    name: '成本估算',
    description: '估算BOM成本，分析成本结构',
    icon: '💰',
    color: '#f59e0b',
    prompts: ['估算LFP方案成本', '估算NMC方案成本', '哪个方案成本最低', '成本结构分析'],
    parameters: [
      { name: 'scope', type: 'string', description: '估算范围：全部方案/LFP方案/NMC方案', required: true },
      { name: 'detail', type: 'string', description: '详细程度（可选）：概览/详细', required: false },
    ],
    handler: costEstimation,
  },
  {
    id: 'process_optimization',
    name: '工艺优化',
    description: '提供工艺参数优化建议',
    icon: '⚙️',
    color: '#8b5cf6',
    prompts: ['LFP工艺优化建议', 'NMC工艺优化建议', '涂布工艺优化', '化成工艺优化'],
    parameters: [
      { name: 'process_type', type: 'string', description: '工艺类型：涂布/辊压/化成/注液/全流程', required: true },
      { name: 'chemistry', type: 'string', description: '化学体系（可选）', required: false },
    ],
    handler: processOptimization,
  },
  {
    id: 'data_query',
    name: '数据查询',
    description: '查询项目、工单、检测数据',
    icon: '📋',
    color: '#06b6d4',
    prompts: ['查看所有项目', '查看工单状态', '查看检测数据', '检测良率统计'],
    parameters: [
      { name: 'query_type', type: 'string', description: '查询类型：项目/工单/检测数据/良率统计', required: true },
      { name: 'filter', type: 'string', description: '过滤条件（可选）：进行中/已完成', required: false },
    ],
    handler: dataQuery,
  },
  {
    id: 'chemistry_compare',
    name: '体系对比',
    description: '对比不同化学体系的核心参数',
    icon: '🔬',
    color: '#ec4899',
    prompts: ['对比所有化学体系', 'LFP和NMC哪个好', '各体系安全性对比', '各体系成本对比'],
    parameters: [
      { name: 'dimension', type: 'string', description: '对比维度：全面/安全性/成本/能量密度/循环寿命', required: true },
    ],
    handler: chemistryComparison,
  },
  {
    id: 'degradation_analysis',
    name: '衰减分析',
    description: '分析循环衰减机制与寿命预测',
    icon: '📉',
    color: '#ef4444',
    prompts: ['分析LFP循环衰减', '分析NMC循环衰减', '容量衰减预测', '衰减机制分析'],
    parameters: [
      { name: 'design_name', type: 'string', description: '方案名称（可选）', required: false },
      { name: 'chemistry', type: 'string', description: '化学体系（可选）', required: false },
    ],
    handler: degradationAnalysis,
  },
  // ===== 可执行操作技能 =====
  {
    id: 'create_design',
    name: '创建方案',
    description: '创建新的电芯设计方案',
    icon: '✨',
    color: '#a855f7',
    prompts: ['创建一个LFP储能方案', '新建一个NMC高能量密度方案', '帮我设计一个快充方案'],
    parameters: [
      { name: 'name', type: 'string', description: '方案名称', required: true },
      { name: 'chemistry', type: 'string', description: '化学体系 LFP/NMC/NCA/LCO/LTO', required: true },
      { name: 'form_factor', type: 'string', description: '结构形式 cylindrical/prismatic/pouch', required: true },
      { name: 'nominal_capacity', type: 'string', description: '额定容量(Ah)', required: true },
    ],
    handler: createDesign,
  },
  {
    id: 'push_trial',
    name: '推送试制',
    description: '将设计方案推送至试制系统',
    icon: '🚀',
    color: '#f97316',
    prompts: ['推送试制', '下发工单', '推送到MES'],
    parameters: [
      { name: 'design_name', type: 'string', description: '方案名称', required: true },
      { name: 'quantity', type: 'string', description: '试制数量', required: true },
    ],
    handler: pushTrial,
  },
  {
    id: 'generate_report',
    name: '生成报告',
    description: '生成检测报告或分析报告',
    icon: '📄',
    color: '#06b6d4',
    prompts: ['生成检测报告', '生成分析报告', '导出报告'],
    parameters: [
      { name: 'report_type', type: 'string', description: '报告类型 capacity/dcir/comprehensive', required: true },
      { name: 'design_name', type: 'string', description: '方案名称（可选）', required: false },
    ],
    handler: generateReport,
  },
];

// ===== 可执行操作 handlers =====

function createDesign(params: Record<string, string>): SkillResult {
  const { name, chemistry, form_factor, nominal_capacity } = params;
  const chem = chemistry as ChemistryType;
  const ff = form_factor as FormFactorType;
  const cap = parseFloat(nominal_capacity) || 100;

  // 构建预填充的方案数据
  const designData = {
    name,
    chemistry: chem,
    formFactor: ff,
    nominalCapacity: cap,
    nominalVoltage: CHEMISTRY_OPTIONS[chem]?.nominalVoltage || 3.7,
  };

  return {
    type: 'action',
    actionType: 'create_design',
    title: `创建方案：${name}`,
    content: `即将创建方案「${name}」：${CHEMISTRY_OPTIONS[chem]?.name || chemistry} / ${ff === 'cylindrical' ? '圆柱' : ff === 'prismatic' ? '方形' : '软包'} / ${cap}Ah`,
    data: [designData],
    summary: `即将创建方案「${name}」`,
  };
}

function pushTrial(params: Record<string, string>): SkillResult {
  const { design_name, quantity } = params;
  const qty = parseInt(quantity) || 50;

  return {
    type: 'action',
    actionType: 'push_trial',
    title: `推送试制：${design_name}`,
    content: `即将将方案「${design_name}」推送至 MES 系统，试制数量 ${qty} 支`,
    data: [{ designName: design_name, quantity: String(qty), targetSystem: 'MES' }],
    summary: `推送方案试制`,
  };
}

function generateReport(params: Record<string, string>): SkillResult {
  const { report_type, design_name } = params;
  const typeNames: Record<string, string> = {
    capacity: '容量衰减报告',
    dcir: 'DCIR 分析报告',
    comprehensive: '综合检测报告',
  };

  return {
    type: 'action',
    actionType: 'generate_report',
    title: `生成${typeNames[report_type] || '检测报告'}`,
    content: `即将生成${typeNames[report_type] || '检测报告'}${design_name ? `（${design_name}）` : ''}`,
    data: [{ reportType: report_type, designName: design_name || '全部方案' }],
    summary: `生成检测报告`,
  };
}

// ===== LLM 意图分类 =====
// 用 LLM invoke 做意图分类，替代正则匹配
export interface IntentResult {
  skillId: string | null;
  params: Record<string, string>;
  confidence: number;
}

const INTENT_SYSTEM_PROMPT = `你是 CellForge 电芯设计平台的意图分类器。根据用户消息，判断应该调用哪个工具。

可用工具：
1. design_recommend - 方案推荐、选型、什么方案好
2. performance_analysis - 性能数据分析、能量密度、循环寿命
3. cost_estimation - 成本估算、BOM、价格
4. process_optimization - 工艺参数优化、涂布/辊压/化成
5. data_query - 查询项目/工单/检测数据/良率
6. chemistry_compare - 化学体系对比、LFP vs NMC
7. degradation_analysis - 循环衰减分析、寿命预测
8. create_design - 创建/新建方案、设计新电芯
9. push_trial - 推送试制、下发工单、推送到MES
10. generate_report - 生成报告、导出报告
6. chemistry_compare - 化学体系对比、比较差异
7. degradation_analysis - 循环衰减、寿命预测、老化

请严格按以下 JSON 格式返回（不要返回其他内容）：
{"skillId": "工具ID或null", "params": {"参数名": "参数值"}, "confidence": 0.0-1.0}

规则：
- 如果用户消息明确需要某个工具，返回对应的 skillId
- 如果是一般性技术问题（如"LFP是什么"），skillId 返回 null
- params 只填工具需要的参数
- confidence 表示你对分类结果的信心程度`;

export async function classifyIntent(
  client: { invoke: (messages: { role: string; content: string }[], config?: Record<string, unknown>) => Promise<{ content: string }> },
  userMessage: string
): Promise<IntentResult> {
  try {
    const response = await client.invoke(
      [
        { role: 'system', content: INTENT_SYSTEM_PROMPT },
        { role: 'user', content: userMessage },
      ],
      { model: 'doubao-seed-2-0-mini-260215', temperature: 0.1 }
    );

    const content = response.content.trim();
    // 提取 JSON（可能被 markdown 包裹）
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return { skillId: null, params: {}, confidence: 0 };

    const parsed = JSON.parse(jsonMatch[0]);
    return {
      skillId: parsed.skillId || null,
      params: parsed.params || {},
      confidence: parsed.confidence || 0,
    };
  } catch {
    return { skillId: null, params: {}, confidence: 0 };
  }
}

// 执行技能
export function executeSkill(skillId: string, params: Record<string, string>): SkillResult | null {
  const skill = agentSkills.find(s => s.id === skillId);
  if (!skill) return null;
  try {
    return skill.handler(params);
  } catch {
    return {
      type: 'text',
      title: '技能执行失败',
      content: `执行「${skill.name}」时出错，请检查参数后重试。`,
    };
  }
}

// 保留正则匹配作为 fallback（LLM 分类失败时使用）
export function matchSkillFallback(message: string): { skillId: string; params: Record<string, string> } | null {
  const lowerMsg = message.toLowerCase();

  if (/推荐|建议方案|选.*方案|什么方案.*好/.test(lowerMsg)) {
    const target = lowerMsg.includes('快充') ? '快充' : lowerMsg.includes('安全') ? '安全' : lowerMsg.includes('长') ? '长循环' : lowerMsg.includes('低成本') || lowerMsg.includes('便宜') ? '低成本' : '高能量密度';
    return { skillId: 'design_recommend', params: { target } };
  }
  if (/性能|分析.*数据|能量密度.*多少|循环.*多少/.test(lowerMsg)) {
    return { skillId: 'performance_analysis', params: { scope: '全部' } };
  }
  if (/成本|价格|BOM|多少钱|费用/.test(lowerMsg)) {
    return { skillId: 'cost_estimation', params: { scope: '全部方案' } };
  }
  if (/工艺|优化.*参数|涂布|辊压|化成|注液/.test(lowerMsg)) {
    const processType = lowerMsg.includes('涂布') ? '涂布' : lowerMsg.includes('辊压') ? '辊压' : lowerMsg.includes('化成') ? '化成' : '全流程';
    return { skillId: 'process_optimization', params: { process_type: processType } };
  }
  if (/项目|工单|检测|良率|查询|统计|查看/.test(lowerMsg)) {
    const queryType = lowerMsg.includes('项目') ? '项目' : lowerMsg.includes('工单') ? '工单' : lowerMsg.includes('良率') ? '良率统计' : '检测数据';
    return { skillId: 'data_query', params: { query_type: queryType } };
  }
  if (/对比|比较|哪个好|区别|差异/.test(lowerMsg)) {
    return { skillId: 'chemistry_compare', params: { dimension: '全面' } };
  }
  if (/衰减|循环寿命|EOL|容量保持|老化/.test(lowerMsg)) {
    return { skillId: 'degradation_analysis', params: {} };
  }

  return null;
}
