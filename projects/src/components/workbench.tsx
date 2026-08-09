'use client';

import { useState, useRef, useEffect } from 'react';
import { useStore } from '@/lib/store';
import { MarkdownRenderer } from './markdown-renderer';
import {
  Sparkles, Send, Square, Zap, FlaskConical, FileText,
  AlertTriangle, CheckCircle2, Clock, TrendingUp,
  ArrowRight, Bot, User, ClipboardList, BarChart3,
  Plus, Rocket, Activity, Lightbulb
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  skillResult?: {
    skillId: string;
    title?: string;
    type: 'text' | 'table' | 'card' | 'list' | 'action';
    data: unknown;
    summary?: string;
    content?: string;
    metadata?: Record<string, unknown>;
  };
}

// Quick action definitions
const quickActions = [
  { id: 'create_design', label: '创建方案', icon: Plus, color: 'from-blue-500 to-cyan-500', prompt: '帮我创建一个新的电芯设计方案' },
  { id: 'push_trial', label: '推送试制', icon: Rocket, color: 'from-purple-500 to-pink-500', prompt: '将当前方案推送试制' },
  { id: 'gen_report', label: '生成报告', icon: FileText, color: 'from-amber-500 to-orange-500', prompt: '生成本周检测报告' },
  { id: 'analyze', label: '性能分析', icon: BarChart3, color: 'from-green-500 to-emerald-500', prompt: '分析所有方案的性能数据' },
];

// Insight types
interface Insight {
  id: string;
  type: 'warning' | 'success' | 'info' | 'todo';
  title: string;
  description: string;
  action?: string;
  time: string;
}

export function Workbench() {
  const { designs, projects, workOrders, testRecords } = useStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Generate proactive insights based on current data
  const insights = generateInsights(designs, projects, workOrders, testRecords);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Welcome message
  useEffect(() => {
    if (messages.length === 0) {
      const summary = generateSummary(designs, projects, workOrders, testRecords);
      setMessages([{ role: 'assistant', content: summary }]);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSend = async (messageText?: string) => {
    const text = messageText || input.trim();
    if (!text || isLoading) return;

    setInput('');
    const userMessage: Message = { role: 'user', content: text };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    const controller = new AbortController();
    setAbortController(controller);

    const assistantMessage: Message = { role: 'assistant', content: '' };
    setMessages(prev => [...prev, assistantMessage]);

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage].map(m => ({ role: m.role, content: m.content })),
          designs,
        }),
        signal: controller.signal,
      });

      if (!response.ok) throw new Error('请求失败');
      if (!response.body) throw new Error('无响应流');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let currentContent = '';
      let currentSkillResult: Message['skillResult'] = undefined;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            if (parsed.type === 'content') {
              currentContent += parsed.content;
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1] = { ...updated[updated.length - 1], content: currentContent };
                return updated;
              });
            } else if (parsed.type === 'skill_result') {
              const skillData = {
                skillId: parsed.skillId,
                title: parsed.title,
                type: parsed.resultType,
                data: parsed.data,
                metadata: parsed.metadata,
              };
              currentSkillResult = skillData;
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1] = { ...updated[updated.length - 1], skillResult: skillData };
                return updated;
              });
            }
          } catch {
            // skip
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = { ...updated[updated.length - 1], content: '抱歉，请求出现错误，请重试。' };
        return updated;
      });
    } finally {
      setIsLoading(false);
      setAbortController(null);
    }
  };

  const handleStop = () => {
    abortController?.abort();
    setIsLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInsightAction = (insight: Insight) => {
    if (insight.action) {
      handleSend(insight.action);
    }
  };

  return (
    <div className="flex h-[calc(100vh-1rem)] gap-3 p-3">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-card border border-border/50 rounded-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border/50 bg-gradient-to-r from-card to-card/80">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">CellForge AI 工作台</h2>
            <p className="text-xs text-muted-foreground">智能电芯设计助手 · 对话即操作</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-green-500/10 border border-green-500/20">
              <Activity className="w-3 h-3 text-green-500" />
              <span className="text-xs text-green-500">在线</span>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {messages.map((msg, idx) => (
            <div key={idx} className={cn('flex gap-3', msg.role === 'user' ? 'flex-row-reverse' : '')}>
              {/* Avatar */}
              <div className={cn(
                'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
                msg.role === 'user'
                  ? 'bg-gradient-to-br from-blue-500 to-cyan-500'
                  : 'bg-gradient-to-br from-purple-500 to-pink-500'
              )}>
                {msg.role === 'user' ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-white" />}
              </div>

              {/* Content */}
              <div className={cn(
                'max-w-[80%] rounded-xl px-4 py-3',
                msg.role === 'user'
                  ? 'bg-gradient-to-r from-blue-500/20 to-cyan-500/20 border border-blue-500/20'
                  : 'bg-muted/50 border border-border/30'
              )}>
                {msg.content ? (
                  msg.role === 'assistant' ? (
                    <MarkdownRenderer content={msg.content} />
                  ) : (
                    <p className="text-sm text-foreground whitespace-pre-wrap">{msg.content}</p>
                  )
                ) : isLoading && idx === messages.length - 1 ? (
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" />
                    <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:0.1s]" />
                    <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                  </div>
                ) : null}

                {/* Skill Result */}
                {msg.skillResult && (
                  <SkillResultCard result={msg.skillResult} />
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Actions Bar */}
        <div className="px-4 py-2 border-t border-border/30 flex items-center gap-2 overflow-x-auto">
          <span className="text-xs text-muted-foreground flex-shrink-0">快捷操作：</span>
          {quickActions.map(action => (
            <button
              key={action.id}
              onClick={() => handleSend(action.prompt)}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted/50 border border-border/30 hover:bg-muted hover:border-border transition-colors text-xs text-foreground flex-shrink-0 disabled:opacity-50"
            >
              <action.icon className="w-3 h-3" />
              {action.label}
            </button>
          ))}
        </div>

        {/* Input */}
        <div className="px-4 py-3 border-t border-border/50">
          <div className="flex items-end gap-2 bg-muted/30 rounded-xl border border-border/30 p-2 focus-within:border-blue-500/50 transition-colors">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入你的需求，AI 帮你完成操作..."
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground resize-none outline-none min-h-[36px] max-h-[120px] px-2"
              rows={1}
            />
            {isLoading ? (
              <button onClick={handleStop} className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors flex-shrink-0">
                <Square className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => handleSend()}
                disabled={!input.trim()}
                className="p-2 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 text-white disabled:opacity-30 hover:opacity-90 transition-opacity flex-shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Right Sidebar */}
      <div className="w-80 flex flex-col gap-3 overflow-y-auto">
        {/* Quick Action Cards */}
        <div className="bg-card border border-border/50 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-500" />
            快捷操作
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {quickActions.map(action => (
              <button
                key={action.id}
                onClick={() => handleSend(action.prompt)}
                disabled={isLoading}
                className="flex flex-col items-center gap-2 p-3 rounded-lg bg-gradient-to-br from-muted/50 to-muted/20 border border-border/30 hover:border-border hover:shadow-md transition-all disabled:opacity-50 group"
              >
                <div className={cn('w-9 h-9 rounded-lg bg-gradient-to-br flex items-center justify-center', action.color)}>
                  <action.icon className="w-4 h-4 text-white" />
                </div>
                <span className="text-xs text-foreground group-hover:text-foreground/90">{action.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Insights Panel */}
        <div className="bg-card border border-border/50 rounded-xl p-4 flex-1">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-500" />
            智能洞察
          </h3>
          <div className="space-y-2">
            {insights.map(insight => (
              <InsightCard key={insight.id} insight={insight} onAction={() => handleInsightAction(insight)} />
            ))}
            {insights.length === 0 && (
              <div className="text-center py-6 text-muted-foreground text-xs">
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-500/50" />
                一切正常，暂无异常
              </div>
            )}
          </div>
        </div>

        {/* Stats Overview */}
        <div className="bg-card border border-border/50 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-green-500" />
            平台概览
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <StatCard label="设计方案" value={designs.length} icon={FlaskConical} color="text-blue-500" />
            <StatCard label="研发项目" value={projects.length} icon={ClipboardList} color="text-purple-500" />
            <StatCard label="试制工单" value={workOrders.length} icon={Rocket} color="text-amber-500" />
            <StatCard label="检测记录" value={testRecords.length} icon={Activity} color="text-green-500" />
          </div>
        </div>
      </div>
    </div>
  );
}

// Skill Result Card
function SkillResultCard({ result }: { result: NonNullable<Message['skillResult']> }) {
  // 处理不同的数据结构：可能是数组，也可能是 { items: [...] }
  const rawData = result.data;
  const items = Array.isArray(rawData) 
    ? rawData as Array<Record<string, unknown>>
    : ((rawData as Record<string, unknown>)?.items || []) as Array<Record<string, unknown>>;
  const data = !Array.isArray(rawData) ? rawData as Record<string, unknown> : {};

  // 操作类型卡片
  if (result.type === 'action') {
    const actionData = items[0] || {};
    return (
      <div className="mt-3 rounded-lg border border-amber-500/30 overflow-hidden bg-gradient-to-br from-amber-500/5 to-orange-500/5">
        <div className="px-3 py-2 bg-amber-500/10 border-b border-amber-500/20 flex items-center gap-2">
          <Rocket className="w-3 h-3 text-amber-500" />
          <span className="text-xs font-medium text-foreground">{result.title || '待确认操作'}</span>
        </div>
        <div className="p-3 space-y-2">
          {result.summary && (
            <p className="text-xs text-muted-foreground">{result.summary}</p>
          )}
          <div className="grid grid-cols-2 gap-2 text-xs">
            {Object.entries(actionData).map(([key, value]) => (
              <div key={key} className="flex flex-col">
                <span className="text-muted-foreground text-[10px]">{key}</span>
                <span className="text-foreground font-medium">{String(value)}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-2">
            <span className="text-[10px] text-muted-foreground">请在对话中确认执行此操作</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-lg border border-border/40 overflow-hidden">
      <div className="px-3 py-2 bg-muted/30 border-b border-border/30 flex items-center gap-2">
        <Sparkles className="w-3 h-3 text-blue-500" />
        <span className="text-xs font-medium text-foreground">{result.title || '技能结果'}</span>
      </div>
      <div className="p-3">
        {result.type === 'table' && items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border/30">
                  {Object.keys(items[0]).map(key => (
                    <th key={key} className="text-left py-1.5 px-2 text-muted-foreground font-medium">{key}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item, i) => (
                  <tr key={i} className="border-b border-border/20 last:border-0">
                    {Object.values(item).map((val, j) => (
                      <td key={j} className="py-1.5 px-2 text-foreground">{String(val)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {result.type === 'card' && (data.content != null || result.content != null) && (
          <MarkdownRenderer content={String(data.content || result.content || '')} />
        )}
        {result.type === 'list' && items.length > 0 && (
          <ul className="space-y-1">
            {items.map((item, i) => (
              <li key={i} className="text-xs text-foreground flex items-start gap-2">
                <ArrowRight className="w-3 h-3 text-blue-500 mt-0.5 flex-shrink-0" />
                <span>{String(item.label || item.name || JSON.stringify(item))}</span>
              </li>
            ))}
          </ul>
        )}
        {result.type === 'text' && result.content && (
          <p className="text-xs text-foreground">{result.content}</p>
        )}
      </div>
    </div>
  );
}

// Insight Card
function InsightCard({ insight, onAction }: { insight: Insight; onAction: () => void }) {
  const icons = {
    warning: AlertTriangle,
    success: CheckCircle2,
    info: Sparkles,
    todo: Clock,
  };
  const colors = {
    warning: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
    success: 'text-green-500 bg-green-500/10 border-green-500/20',
    info: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
    todo: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
  };
  const Icon = icons[insight.type];

  return (
    <div className={cn('p-2.5 rounded-lg border', colors[insight.type])}>
      <div className="flex items-start gap-2">
        <Icon className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-foreground">{insight.title}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{insight.description}</p>
          {insight.action && (
            <button onClick={onAction} className="mt-1.5 text-xs text-blue-500 hover:text-blue-400 flex items-center gap-1">
              <ArrowRight className="w-3 h-3" />
              让 AI 处理
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// Stat Card
function StatCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: React.ComponentType<{ className?: string }>; color: string }) {
  return (
    <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/20 border border-border/20">
      <Icon className={cn('w-4 h-4', color)} />
      <div>
        <p className="text-lg font-bold text-foreground leading-none">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

// Generate proactive insights
function generateInsights(
  designs: Array<{ name: string; chemistry: string; cycleLife?: number }>,
  projects: Array<{ name: string; status: string; phases?: Array<{ status: string }> }>,
  workOrders: Array<{ orderNo: string; status: string }>,
  testRecords: Array<{ testType: string; status: string; capacity?: number; nominalCapacity?: number }>
): Insight[] {
  const insights: Insight[] = [];

  // Check for low yield rate
  const passCount = testRecords.filter(r => r.status === 'pass').length;
  const yieldRate = testRecords.length > 0 ? (passCount / testRecords.length * 100).toFixed(1) : '0';
  if (parseFloat(yieldRate) < 90 && testRecords.length > 0) {
    insights.push({
      id: 'yield-warning',
      type: 'warning',
      title: `检测良率偏低：${yieldRate}%`,
      description: `共 ${testRecords.length} 条检测记录，${testRecords.length - passCount} 条未通过`,
      action: '分析检测数据，找出良率偏低的原因',
      time: '刚刚',
    });
  }

  // Check for pending work orders
  const pendingOrders = workOrders.filter(wo => wo.status === 'pending');
  if (pendingOrders.length > 0) {
    insights.push({
      id: 'pending-orders',
      type: 'todo',
      title: `${pendingOrders.length} 个工单待推送`,
      description: pendingOrders.map(wo => wo.orderNo).join('、'),
      action: '查看待推送的试制工单',
      time: '刚刚',
    });
  }

  // Check for projects in progress
  const activeProjects = projects.filter(p => p.status === 'in_progress');
  if (activeProjects.length > 0) {
    insights.push({
      id: 'active-projects',
      type: 'info',
      title: `${activeProjects.length} 个项目进行中`,
      description: activeProjects.map(p => p.name).join('、'),
      time: '刚刚',
    });
  }

  // Suggest optimization if designs exist
  if (designs.length >= 3) {
    insights.push({
      id: 'optimization',
      type: 'success',
      title: '可进行方案对比优化',
      description: `平台有 ${designs.length} 个方案，可通过对比分析找到最优解`,
      action: '对比分析所有方案的性能数据',
      time: '刚刚',
    });
  }

  return insights;
}

// Generate welcome summary
function generateSummary(
  designs: Array<{ name: string; chemistry: string }>,
  projects: Array<{ name: string; status: string }>,
  workOrders: Array<{ orderNo: string; status: string }>,
  testRecords: Array<{ status: string }>
): string {
  const passCount = testRecords.filter(r => r.status === 'pass').length;
  const yieldRate = testRecords.length > 0 ? (passCount / testRecords.length * 100).toFixed(1) : '--';
  const activeProjects = projects.filter(p => p.status === 'in_progress').length;
  const pendingOrders = workOrders.filter(wo => wo.status === 'pending').length;

  return `## CellForge AI 工作台

你好！我是 CellForge 的 AI 助手，可以帮你完成电芯设计全流程操作。

### 我能做什么

| 能力 | 说明 | 示例 |
|------|------|------|
| **设计推荐** | 基于 LLM 推理，从现有方案中智能推荐 | "推荐一个储能用LFP方案" |
| **创建方案** | 直接创建新的电芯设计方案 | "创建一个NMC高能量密度方案" |
| **推送试制** | 将方案推送至 PTO/MES 系统 | "把NMC-21700推送试制" |
| **生成报告** | 自动生成检测报告 | "生成本周检测报告" |
| **性能分析** | 分析检测数据，发现优化方向 | "分析所有方案的性能数据" |
| **成本估算** | BOM 成本分析与降本建议 | "估算LFP方案的成本" |
| **工艺优化** | 工艺参数优化建议 | "优化涂布工艺参数" |
| **体系对比** | 不同化学体系横向对比 | "对比LFP和NMC的区别" |
| **数据查询** | 查询项目/工单/检测数据 | "查看当前进行中的项目" |
| **衰减分析** | 循环衰减机制与寿命预测 | "分析NMC方案的衰减趋势" |

### 当前平台状态

| 指标 | 数值 |
|------|------|
| 设计方案 | ${designs.length} 个 |
| 研发项目 | ${projects.length} 个（${activeProjects} 个进行中） |
| 试制工单 | ${workOrders.length} 个（${pendingOrders} 个待推送） |
| 检测良率 | ${yieldRate}% |

---

直接输入你的需求，或点击右侧快捷操作开始。`;
}
