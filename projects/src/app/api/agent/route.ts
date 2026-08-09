import { NextRequest } from 'next/server';
import { LLMClient } from 'coze-coding-dev-sdk';
import { agentSkills, executeSkill, matchSkillFallback } from '@/lib/agent-skills';
import type { Message } from 'coze-coding-dev-sdk';
import type { CellDesign } from '@/lib/types';

const SYSTEM_PROMPT = `你是 CellForge 电芯设计平台的 AI 智能助手，专注于电芯（Battery Cell）设计领域。

你的核心能力包括：
1. 化学体系分析：LFP（磷酸铁锂）、NMC（三元）、NCA、LCO（钴酸锂）、LTO（钛酸锂）、Na-ion（钠离子）
2. 结构设计：圆柱（18650/21700/4680）、方形铝壳、软包
3. 性能参数：能量密度、功率密度、循环寿命、倍率性能、温度特性
4. 材料体系：正极、负极、电解液、隔膜选型
5. 工艺参数：涂布、辊压、装配、化成、分容
6. 测试分析：充放电测试、EIS、循环衰减、DCIR
7. BOM 成本分析与优化
8. 项目管理与试制跟踪

回答要求：
- 专业准确，使用行业术语
- 数据驱动，引用具体参数范围
- 结构化输出，善用列表和对比
- 主动关联平台功能（设计方案、试制工单、检测报告等）
- 简洁明了，重点突出`;

// 技能列表描述，用于 LLM 意图分类
const SKILLS_DESCRIPTION = agentSkills.map(s => ({
  id: s.id,
  name: s.name,
  description: s.description,
  prompts: s.prompts,
}));

const INTENT_PROMPT = `你是 CellForge 电芯设计平台的意图分类器。根据用户消息，判断是否需要调用特定技能。

可用技能：
${SKILLS_DESCRIPTION.map(s => `- ${s.id}: ${s.description}（示例：${s.prompts.join('、')}）`).join('\n')}

如果用户消息匹配某个技能，只返回该技能的 ID（如 "design_recommend"）。
如果不匹配任何技能，返回 "general_chat"。
只返回技能 ID，不要返回其他内容。`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { messages, designs: clientDesigns } = body as {
      messages: { role: string; content: string }[];
      designs?: CellDesign[];
    };

    if (!messages || messages.length === 0) {
      return new Response(JSON.stringify({ error: '消息不能为空' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 使用前端传来的设计库数据，如果没有则使用预设数据
    const platformDesigns = clientDesigns && clientDesigns.length > 0 ? clientDesigns : undefined;
    const client = new LLMClient();

    // Step 1: 意图分类 - 使用非流式调用判断是否需要技能
    const lastUserMessage = messages.filter(m => m.role === 'user').pop()?.content || '';
    const intentResponse = await client.invoke([
      { role: 'user', content: INTENT_PROMPT },
      { role: 'user', content: `用户消息：${lastUserMessage}` },
    ], { temperature: 0.1 });

    let skillId = intentResponse.content.trim().toLowerCase().replace(/["'`]/g, '');
    // Normalize common LLM mistakes
    if (skillId === 'design_recommendation') skillId = 'design_recommend';
    let matchedSkill = agentSkills.find(s => s.id === skillId);
    const fallback = matchSkillFallback(lastUserMessage);
    if (!matchedSkill && fallback) {
      skillId = fallback.skillId;
      matchedSkill = agentSkills.find(s => s.id === skillId);
    }

    // Step 2: 如果匹配到技能，执行技能并获取结果
    let skillResult = null;
    if (matchedSkill) {
      const skillParams: Record<string, string> = {
        ...(fallback && fallback.skillId === skillId ? fallback.params : {}),
      };
      if (platformDesigns && platformDesigns.length > 0) {
        skillParams._designs = JSON.stringify(platformDesigns);
      }
      skillResult = executeSkill(skillId, skillParams);
    }

    // Step 3: 构建最终消息并流式输出
    const finalMessages: Message[] = [
      { role: 'system', content: SYSTEM_PROMPT },
    ];

    // 添加历史消息
    for (const msg of messages) {
      finalMessages.push({ role: msg.role as 'user' | 'assistant', content: msg.content });
    }

    // 如果有技能结果，添加为系统消息
    if (skillResult) {
      let skillContext = '';

      // 设计推荐技能：使用 LLM 推理推荐
      if (skillId === 'design_recommend' && skillResult.metadata?.forLLMReasoning === 'true') {
        const target = skillResult.metadata?.target || '综合性能最优';
        skillContext = `
【重要指令 - 必须遵守】
你现在是 CellForge 电芯设计平台的 AI 助手。用户想要获得电芯设计推荐。
你必须直接从下方【平台方案数据】中选择并推荐，禁止要求用户补充参数。

【平台方案数据】
以下是平台中所有可用方案的完整数据：

${(skillResult.data as Array<Record<string, unknown>>).map((d, i) => `
方案${i + 1}：${d.name}
- 化学体系：${d.chemistry}
- 结构形式：${d.formFactor}
- 尺寸：${d.dimensions}
- 标称容量：${d.nominalCapacity} Ah
- 标称电压：${d.nominalVoltage} V
- 能量密度：${d.energyDensityWhKg} Wh/kg
- 体积能量密度：${d.volumetricDensityWhL} Wh/L
- 循环寿命：${d.cycleLife} 次
- 最大充电倍率：${d.maxChargeRate} C
- 最大放电倍率：${d.maxDischargeRate}
- 工作温度：${d.operatingTempMin}°C ~ ${d.operatingTempMax}°C
- 正极材料：${d.cathodeMaterial}
- 负极材料：${d.anodeMaterial}
- 预估成本：${d.estimatedCost} 元
`).join('\n')}

【用户需求】
${target}

【输出要求 - 必须按此格式输出】
直接推荐 1-3 个最匹配的方案，每个方案包含：
1. 方案名称和核心参数
2. 推荐理由（从电化学原理角度，如材料特性、晶体结构、热稳定性等）
3. 适用场景（如乘用车、储能、电动工具、消费电子等）
4. 局限性说明

【禁止行为】
- 禁止要求用户补充参数
- 禁止说"请提供更多信息"
- 禁止输出参数收集清单
- 必须直接基于现有数据给出推荐`;
      } else {
        // 其他技能：常规数据注入
        skillContext = `
[平台数据 - ${skillResult.title}]
${skillResult.content}
${skillResult.type === 'table' && skillResult.data ? `\n数据表格：\n${JSON.stringify(skillResult.data.slice(0, 5), null, 2)}` : ''}
${skillResult.type === 'card' && skillResult.data ? `\n指标卡片：\n${JSON.stringify(skillResult.data, null, 2)}` : ''}
${skillResult.type === 'list' && skillResult.data ? `\n关键指标：\n${JSON.stringify(skillResult.data, null, 2)}` : ''}

请基于以上平台真实数据回答用户问题，引用具体数据。`;
      }

      finalMessages.push({ role: 'system', content: skillContext });
    }

    // 流式输出
    const stream = client.stream(finalMessages, { temperature: 0.7 });

    const encoder = new TextEncoder();
    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          // 如果有技能结果，根据类型决定是否发送给前端
          if (skillResult) {
            // 设计推荐技能：数据仅用于 LLM 推理，不发送给前端展示
            const isForLLMOnly = skillId === 'design_recommend' && skillResult.metadata?.forLLMReasoning === 'true';
            
            if (!isForLLMOnly) {
              const skillEvent = `data: ${JSON.stringify({
                type: 'skill_result',
                skillId: skillId,
                title: skillResult.title || '',
                resultType: skillResult.type,
                data: skillResult.data,
                metadata: skillResult.metadata,
                actionType: skillResult.actionType,
                summary: skillResult.summary,
                content: skillResult.content,
              })}\n\n`;
              controller.enqueue(encoder.encode(skillEvent));
            }
          }

          for await (const chunk of stream) {
            // AIMessageChunk from langchain has 'content' property
            const content = typeof chunk.content === 'string' ? chunk.content : '';
            if (content) {
              const event = `data: ${JSON.stringify({ type: 'content', content })}\n\n`;
              controller.enqueue(encoder.encode(event));
            }
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          console.error('Stream error:', error);
          controller.error(error);
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('Agent API error:', error);
    return new Response(JSON.stringify({
      error: 'AI 服务调用失败',
      message: error instanceof Error ? error.message : '未知错误',
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
