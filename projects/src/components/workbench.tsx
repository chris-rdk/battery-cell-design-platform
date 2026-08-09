'use client';

import { useState, useRef, useEffect } from 'react';
import { useStore } from '@/lib/store';
import { createDefaultCellDesign } from '@/lib/types';
import { executeSkill, matchSkillFallback } from '@/lib/agent-skills';
import { MarkdownRenderer } from './markdown-renderer';
import { consumeAgentSSE } from '@/lib/sse';
import {
  Sparkles, Square, Zap, FlaskConical, FileText,
  CheckCircle2, TrendingUp, ArrowRight, Bot, User,
  ClipboardList, BarChart3, Plus, Rocket, Activity, ArrowUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';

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
    actionType?: string;
  };
}

type QuickAction = {
  id: string;
  label: string;
  icon: typeof Plus;
  mode: 'local' | 'skill';
  skillId?: string;
  skillParams?: Record<string, string>;
};

const quickActions: QuickAction[] = [
  { id: 'create_design', label: '创建方案', icon: Plus, mode: 'local' },
  { id: 'push_trial', label: '推送试制', icon: Rocket, mode: 'local' },
  { id: 'gen_report', label: '生成报告', icon: FileText, mode: 'local' },
  {
    id: 'analyze',
    label: '性能分析',
    icon: BarChart3,
    mode: 'skill',
    skillId: 'performance_analysis',
    skillParams: { scope: '全部' },
  },
];

const heroChips: QuickAction[] = [
  { id: 'create_design', label: '创建方案', icon: Sparkles, mode: 'local' },
  { id: 'push_trial', label: '推送试制', icon: Sparkles, mode: 'local' },
  {
    id: 'analyze',
    label: '性能分析',
    icon: Sparkles,
    mode: 'skill',
    skillId: 'performance_analysis',
    skillParams: { scope: '全部' },
  },
];

export function Workbench() {
  const {
    designs, projects, workOrders, testRecords,
    saveDesign, pushToTrial, generateReport, currentDesign,
  } = useStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isHero = !messages.some((m) => m.role === 'user');

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const appendAssistant = (content: string, skillResult?: Message['skillResult']) => {
    setMessages((prev) => [...prev, { role: 'assistant', content, skillResult }]);
  };

  const runLocalAction = (id: string) => {
    if (id === 'create_design') {
      const next = {
        ...createDefaultCellDesign(),
        name: `新方案 ${designs.length + 1}`,
      };
      saveDesign(next);
      setToast(`已创建方案「${next.name}」`);
      setMessages((prev) => [
        ...prev,
        { role: 'user', content: '创建方案' },
        {
          role: 'assistant',
          content: `已创建方案 **${next.name}**，可前往[电芯设计](/designer)继续编辑参数。`,
        },
      ]);
      return;
    }

    if (id === 'push_trial') {
      const scheme = designs.find((d) => d.id === currentDesign.id) || designs[0];
      if (!scheme) {
        setToast('暂无可用方案，请先创建方案');
        return;
      }
      pushToTrial(scheme.id, 10, 'MES', '工作台一键推送');
      setToast(`已推送「${scheme.name}」试制`);
      setMessages((prev) => [
        ...prev,
        { role: 'user', content: '推送试制' },
        {
          role: 'assistant',
          content: `已将方案 **${scheme.name}** 推送至 MES（数量 10）。可在[推送试制](/trial)查看工单。`,
        },
      ]);
      return;
    }

    if (id === 'gen_report') {
      const scheme = designs.find((d) => d.id === currentDesign.id) || designs[0];
      if (!scheme) {
        setToast('暂无可用方案，请先创建方案');
        return;
      }
      const report = generateReport(scheme.id, 'comprehensive');
      setToast(`已生成「${scheme.name}」综合报告`);
      setMessages((prev) => [
        ...prev,
        { role: 'user', content: '生成报告' },
        {
          role: 'assistant',
          content: report
            ? `已生成报告 **${report.title}**。可在[检测报告](/reports)查看详情。`
            : '报告生成失败，请稍后重试。',
        },
      ]);
      return;
    }
  };

  const runLocalSkill = (skillId: string, params: Record<string, string>, userText: string) => {
    const result = executeSkill(skillId, {
      ...params,
      _designs: JSON.stringify(designs),
    });
    if (!result) {
      appendAssistant('未能识别该操作，请换一种说法或使用下方快捷操作。');
      return;
    }

    // Action skills execute immediately (no fake confirm)
    if (result.type === 'action') {
      if (result.actionType === 'create_design') {
        runLocalAction('create_design');
        return;
      }
      if (result.actionType === 'push_trial') {
        runLocalAction('push_trial');
        return;
      }
      if (result.actionType === 'generate_report') {
        runLocalAction('gen_report');
        return;
      }
    }

    const skillResult: Message['skillResult'] = {
      skillId,
      title: result.title,
      type: result.type,
      data: result.data,
      summary: result.summary,
      content: result.content,
      metadata: result.metadata,
      actionType: result.actionType,
    };

    setMessages((prev) => [
      ...prev,
      { role: 'user', content: userText },
      {
        role: 'assistant',
        content: result.content || result.summary || result.title,
        skillResult,
      },
    ]);
  };

  const handleQuickAction = (action: QuickAction) => {
    if (isLoading) return;
    if (action.mode === 'local') {
      runLocalAction(action.id);
      return;
    }
    if (action.skillId) {
      runLocalSkill(action.skillId, action.skillParams || {}, action.label);
    }
  };

  const handleSend = async (messageText?: string) => {
    const text = messageText || input.trim();
    if (!text || isLoading) return;

    // Local shortcuts before calling LLM
    if (/创建.*方案|新建.*方案|帮我创建/.test(text)) {
      setInput('');
      runLocalAction('create_design');
      return;
    }
    if (/推送试制|下发工单|推送到/.test(text)) {
      setInput('');
      runLocalAction('push_trial');
      return;
    }
    if (/生成.*报告|导出报告/.test(text)) {
      setInput('');
      runLocalAction('gen_report');
      return;
    }

    setInput('');
    const userMessage: Message = { role: 'user', content: text };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    const controller = new AbortController();
    setAbortController(controller);
    setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage].map((m) => ({ role: m.role, content: m.content })),
          designs,
        }),
        signal: controller.signal,
      });

      if (!response.ok) throw new Error('请求失败');
      if (!response.body) throw new Error('无响应流');

      let currentContent = '';
      let currentSkillResult: Message['skillResult'] = undefined;
      let pendingLocalAction: 'create_design' | 'push_trial' | 'gen_report' | null = null;

      await consumeAgentSSE(response.body, {
        onContent: (chunk) => {
          currentContent += chunk;
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = {
              ...updated[updated.length - 1],
              content: currentContent,
              skillResult: currentSkillResult,
            };
            return updated;
          });
        },
        onSkillResult: (parsed) => {
          const actionType = String(parsed.actionType || '');
          if (actionType === 'create_design') {
            pendingLocalAction = 'create_design';
            return;
          }
          if (actionType === 'push_trial') {
            pendingLocalAction = 'push_trial';
            return;
          }
          if (actionType === 'generate_report') {
            pendingLocalAction = 'gen_report';
            return;
          }
          currentSkillResult = {
            skillId: String(parsed.skillId || ''),
            title: String(parsed.title || ''),
            type: (parsed.resultType as NonNullable<Message['skillResult']>['type']) || 'text',
            data: parsed.data,
            metadata: parsed.metadata as Record<string, unknown> | undefined,
            actionType: actionType || undefined,
            summary: parsed.summary as string | undefined,
            content: parsed.content as string | undefined,
          };
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = {
              ...updated[updated.length - 1],
              skillResult: currentSkillResult,
            };
            return updated;
          });
        },
      });

      // Execute action skills locally instead of showing dead confirm UI
      if (pendingLocalAction) {
        setMessages((prev) => prev.slice(0, -2));
        runLocalAction(pendingLocalAction);
      } else if (!currentContent && !currentSkillResult) {
        const fallback = matchSkillFallback(text);
        if (fallback) {
          const result = executeSkill(fallback.skillId, {
            ...fallback.params,
            _designs: JSON.stringify(designs),
          });
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = {
              role: 'assistant',
              content: result?.content || result?.summary || result?.title || '已完成分析。',
              skillResult: result
                ? {
                    skillId: fallback.skillId,
                    title: result.title,
                    type: result.type,
                    data: result.data,
                    content: result.content,
                    metadata: result.metadata,
                  }
                : undefined,
            };
            return updated;
          });
        } else {
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = {
              role: 'assistant',
              content: '暂未得到有效回复。可试试快捷操作：创建方案、推送试制、生成报告、性能分析。',
            };
            return updated;
          });
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;

      const fallback = matchSkillFallback(text);
      if (fallback) {
        const result = executeSkill(fallback.skillId, {
          ...fallback.params,
          _designs: JSON.stringify(designs),
        });
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: 'assistant',
            content: result?.content || result?.summary || result?.title || '已用本地能力完成分析。',
            skillResult: result
              ? {
                  skillId: fallback.skillId,
                  title: result.title,
                  type: result.type,
                  data: result.data,
                  content: result.content,
                  metadata: result.metadata,
                }
              : undefined,
          };
          return updated;
        });
      } else {
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: 'assistant',
            content:
              'AI 服务暂时不可用。可用快捷操作：创建方案、推送试制、生成报告、性能分析；或前往对应页面操作。',
          };
          return updated;
        });
      }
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

  const promptBox = (
    <div className="glass-panel-strong w-full max-w-3xl rounded-[28px] p-3 shadow-2xl">
      <textarea
        ref={textareaRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="描述需求，或使用下方快捷操作…"
        className="min-h-[56px] w-full resize-none bg-transparent px-3 pt-2 text-sm text-white outline-none placeholder:text-white/45"
        rows={2}
        disabled={isLoading}
      />
      <div className="mt-1 flex items-center justify-end gap-2 px-1">
        <span className="mr-auto hidden items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs text-white/90 sm:inline-flex">
          <Sparkles className="h-3 w-3" />
          CellForge AI
        </span>
        {isLoading ? (
          <button
            type="button"
            onClick={handleStop}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-red-400/90 text-white"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!input.trim()}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-900 transition disabled:opacity-35"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );

  const toastEl = toast ? (
    <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/20 bg-slate-900/90 px-4 py-2 text-sm text-white shadow-lg backdrop-blur">
      {toast}
    </div>
  ) : null;

  if (isHero) {
    return (
      <div className="relative flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center px-4 pb-16 pt-8">
        {toastEl}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="animate-hero-orb absolute left-1/2 top-[18%] h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(160,210,240,0.28),transparent_68%)]" />
        </div>

        <div className="relative z-10 flex w-full max-w-3xl flex-col items-center text-center">
          <p className="animate-hero-fade font-display text-4xl tracking-tight text-white md:text-5xl lg:text-[3.4rem]">
            Start everything with <span className="italic">CellForge</span>
          </p>
          <p className="animate-hero-fade-delay mt-4 text-base text-white/75 md:text-lg">
            今天想完成什么？
          </p>

          <div className="animate-hero-fade-delay-2 mt-10 w-full">{promptBox}</div>

          <div className="animate-hero-fade-delay-2 mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {heroChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => handleQuickAction(chip)}
                disabled={isLoading}
                className="glass-chip flex items-center gap-1.5 rounded-full px-4 py-2 text-sm text-white/90"
              >
                <chip.icon className="h-3.5 w-3.5" />
                {chip.label}
              </button>
            ))}
          </div>

          <div className="animate-hero-fade-delay-2 mt-8 flex flex-wrap justify-center gap-4 text-xs text-white/45">
            <span>{designs.length} 个方案</span>
            <span>{projects.length} 个项目</span>
            <span>{workOrders.length} 个工单</span>
            <span>{testRecords.length} 条检测</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] gap-3 p-3 md:p-4">
      {toastEl}
      <div className="glass-panel flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">CellForge AI 工作台</h2>
            <p className="text-xs text-white/55">快捷操作本地执行 · 对话智能分析</p>
          </div>
          <button
            type="button"
            onClick={() => setMessages([])}
            className="ml-auto text-xs text-white/50 hover:text-white"
          >
            返回首页
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.map((msg, idx) => (
            <div key={idx} className={cn('flex gap-3', msg.role === 'user' ? 'flex-row-reverse' : '')}>
              <div
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                  msg.role === 'user' ? 'bg-white/20' : 'bg-teal-400/20'
                )}
              >
                {msg.role === 'user' ? (
                  <User className="h-4 w-4 text-white" />
                ) : (
                  <Bot className="h-4 w-4 text-teal-200" />
                )}
              </div>
              <div
                className={cn(
                  'max-w-[80%] rounded-2xl px-4 py-3',
                  msg.role === 'user'
                    ? 'border border-white/20 bg-white/15'
                    : 'border border-white/10 bg-white/8'
                )}
              >
                {msg.content ? (
                  msg.role === 'assistant' ? (
                    <MarkdownRenderer content={msg.content} />
                  ) : (
                    <p className="whitespace-pre-wrap text-sm text-white">{msg.content}</p>
                  )
                ) : isLoading && idx === messages.length - 1 ? (
                  <div className="flex items-center gap-1">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-teal-300" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-teal-300 [animation-delay:0.1s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-teal-300 [animation-delay:0.2s]" />
                  </div>
                ) : null}
                {msg.skillResult && msg.skillResult.type !== 'action' && (
                  <SkillResultCard result={msg.skillResult} />
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto border-t border-white/10 px-4 py-2">
          <span className="shrink-0 text-xs text-white/45">快捷操作：</span>
          {quickActions.map((action) => (
            <button
              key={action.id}
              onClick={() => handleQuickAction(action)}
              disabled={isLoading}
              className="glass-chip flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-white/90 disabled:opacity-50"
            >
              <action.icon className="h-3 w-3" />
              {action.label}
            </button>
          ))}
        </div>

        <div className="border-t border-white/10 px-4 py-3">{promptBox}</div>
      </div>

      <div className="hidden w-72 flex-col gap-3 overflow-y-auto lg:flex">
        <div className="glass-panel rounded-2xl p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <Zap className="h-4 w-4 text-amber-300" />
            快捷入口
          </h3>
          <div className="space-y-2">
            <Link href="/designer" className="glass-chip flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-white/90">
              <FlaskConical className="h-4 w-4" /> 电芯设计
            </Link>
            <Link href="/trial" className="glass-chip flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-white/90">
              <Rocket className="h-4 w-4" /> 推送试制
            </Link>
            <Link href="/reports" className="glass-chip flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-white/90">
              <FileText className="h-4 w-4" /> 检测报告
            </Link>
            <Link href="/compare" className="glass-chip flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-white/90">
              <TrendingUp className="h-4 w-4" /> 方案对比
            </Link>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <BarChart3 className="h-4 w-4 text-emerald-300" />
            平台概览
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <StatCard label="方案" value={designs.length} icon={FlaskConical} />
            <StatCard label="项目" value={projects.length} icon={ClipboardList} />
            <StatCard label="工单" value={workOrders.length} icon={Rocket} />
            <StatCard label="检测" value={testRecords.length} icon={Activity} />
          </div>
          {workOrders.filter((w) => w.status === 'pushed' || w.status === 'in_production').length > 0 && (
            <p className="mt-3 flex items-start gap-1.5 text-xs text-white/55">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />
              {workOrders.filter((w) => w.status === 'pushed' || w.status === 'in_production').length} 个工单进行中
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function SkillResultCard({ result }: { result: NonNullable<Message['skillResult']> }) {
  const rawData = result.data;
  const items = Array.isArray(rawData)
    ? (rawData as Array<Record<string, unknown>>)
    : (((rawData as Record<string, unknown>)?.items || []) as Array<Record<string, unknown>>);
  const data = !Array.isArray(rawData) ? (rawData as Record<string, unknown>) : {};

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-white/15 bg-white/5">
      <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
        <Sparkles className="h-3 w-3 text-sky-300" />
        <span className="text-xs font-medium text-white">{result.title || '分析结果'}</span>
      </div>
      <div className="p-3">
        {result.type === 'table' && items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-white/10">
                  {Object.keys(items[0]).map((key) => (
                    <th key={key} className="px-2 py-1.5 text-left font-medium text-white/50">
                      {key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item, i) => (
                  <tr key={i} className="border-b border-white/5 last:border-0">
                    {Object.values(item).map((val, j) => (
                      <td key={j} className="px-2 py-1.5 text-white/90">
                        {String(val)}
                      </td>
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
              <li key={i} className="flex items-start gap-2 text-xs text-white/90">
                <ArrowRight className="mt-0.5 h-3 w-3 shrink-0 text-sky-300" />
                <span>{String(item.label || item.name || JSON.stringify(item))}</span>
              </li>
            ))}
          </ul>
        )}
        {result.type === 'text' && result.content && (
          <p className="text-xs text-white/90">{result.content}</p>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-2">
      <Icon className="h-4 w-4 text-white/70" />
      <div>
        <p className="text-lg font-bold leading-none text-white">{value}</p>
        <p className="text-xs text-white/50">{label}</p>
      </div>
    </div>
  );
}
