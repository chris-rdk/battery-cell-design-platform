"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { createDefaultCellDesign } from "@/lib/types";
import { consumeAgentSSE } from "@/lib/sse";
import { MarkdownRenderer } from "@/components/markdown-renderer";
import {
  Bot,
  User,
  Send,
  Loader2,
  Sparkles,
  Trash2,
  Zap,
  BarChart3,
  FlaskConical,
  Lightbulb,
  Table2,
  LayoutGrid,
  FileText,
  Copy,
  Check,
  Rocket,
} from "lucide-react";

interface SkillResultData {
  skillId?: string;
  title: string;
  resultType: 'text' | 'table' | 'card' | 'list' | 'action';
  data?: Record<string, unknown>[];
  metadata?: Record<string, string>;
  actionType?: string;
  summary?: string;
  content?: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  skillResult?: SkillResultData;
}

const QUICK_PROMPTS = [
  { icon: Zap, label: "高能量密度方案推荐", prompt: "我需要设计一款能量密度超过300Wh/kg的电芯，用于高端电动汽车，请推荐合适的化学体系、结构形式和关键参数。" },
  { icon: BarChart3, label: "LFP vs NMC 对比", prompt: "请对比分析LFP（磷酸铁锂）和NMC（三元锂）两种化学体系在能量密度、循环寿命、安全性、成本和适用场景方面的差异。" },
  { icon: FlaskConical, label: "循环衰减分析", prompt: "我的电芯在500次循环后容量保持率降至85%，DCIR增长了30%，请分析可能的衰减机制并提出改善建议。" },
  { icon: Lightbulb, label: "工艺优化建议", prompt: "我们的NMC21700电芯在卷绕工序中出现极片对齐不良问题，导致部分电芯内阻偏高，请分析原因并给出工艺优化方案。" },
];

function SkillResultCard({
  result,
  onConfirm,
  onCancel,
}: {
  result: SkillResultData;
  onConfirm?: () => void;
  onCancel?: () => void;
}) {
  const iconMap: Record<string, typeof Zap> = {
    design_recommend: Zap,
    performance_analysis: BarChart3,
    cost_estimation: BarChart3,
    process_optimization: Lightbulb,
    data_query: FileText,
    chemistry_compare: FlaskConical,
    degradation_analysis: FlaskConical,
    create_design: Zap,
    push_trial: Rocket,
    generate_report: FileText,
  };
  const colorMap: Record<string, string> = {
    design_recommend: '#3b82f6',
    performance_analysis: '#22c55e',
    cost_estimation: '#f59e0b',
    process_optimization: '#8b5cf6',
    data_query: '#06b6d4',
    chemistry_compare: '#ec4899',
    degradation_analysis: '#ef4444',
    create_design: '#3b82f6',
    push_trial: '#f97316',
    generate_report: '#22c55e',
  };

  const Icon = iconMap[result.skillId || ''] || Sparkles;
  const color = colorMap[result.skillId || ''] || '#3b82f6';

  // Action type rendering
  if (result.resultType === 'action') {
    const actionLabels: Record<string, string> = {
      create_design: '创建设计方案',
      push_trial: '推送试制',
      generate_report: '生成报告',
    };
    const actionLabel = actionLabels[result.actionType || ''] || result.actionType || '执行操作';
    return (
      <div className="mb-3 rounded-lg border border-border/50 bg-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border/50 px-3 py-2" style={{ borderLeftColor: color, borderLeftWidth: 3 }}>
          <Icon className="h-3.5 w-3.5" style={{ color }} />
          <span className="text-xs font-medium text-foreground">{result.title || actionLabel}</span>
          <Rocket className="ml-auto h-3 w-3 text-muted-foreground" />
        </div>
        <div className="px-3 py-2.5">
          {result.summary && <p className="text-xs text-muted-foreground mb-2">{result.summary}</p>}
          {result.data && result.data.length > 0 && (
            <div className="space-y-1 mb-2">
              {Object.entries(result.data[0] as Record<string, unknown>).map(([key, val]) => (
                <div key={key} className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{key}</span>
                  <span className="text-foreground font-medium">{String(val)}</span>
                </div>
              ))}
            </div>
          )}
          {result.content && <p className="text-xs text-muted-foreground mt-1">{result.content}</p>}
          <div className="flex gap-2 mt-3">
            <button
              type="button"
              onClick={onConfirm}
              className="flex-1 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              确认执行
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted transition-colors"
            >
              取消
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-3 rounded-lg border border-border/50 bg-card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border/50 px-3 py-2" style={{ borderLeftColor: color, borderLeftWidth: 3 }}>
        <Icon className="h-3.5 w-3.5" style={{ color }} />
        <span className="text-xs font-medium text-foreground">{result.title}</span>
        {result.resultType === 'table' && <Table2 className="ml-auto h-3 w-3 text-muted-foreground" />}
        {result.resultType === 'card' && <LayoutGrid className="ml-auto h-3 w-3 text-muted-foreground" />}
      </div>
      {result.resultType === 'table' && result.data && result.data.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border/30 bg-muted/30">
                {Object.keys(result.data[0]).map((key) => (
                  <th key={key} className="px-2 py-1.5 text-left font-medium text-muted-foreground">{key}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.data.map((row, i) => (
                <tr key={i} className="border-b border-border/20 last:border-0">
                  {Object.values(row).map((val, j) => (
                    <td key={j} className="px-2 py-1.5 text-foreground">{String(val)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {result.metadata && Object.keys(result.metadata).length > 0 && (
        <div className="flex flex-wrap gap-2 border-t border-border/30 px-3 py-1.5 bg-muted/20">
          {Object.entries(result.metadata).map(([key, val]) => (
            <span key={key} className="text-[10px] text-muted-foreground">{key}: {val}</span>
          ))}
        </div>
      )}
    </div>
  );
}

export function AgentChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { designs, currentDesign, saveDesign, pushToTrial, generateReport } = useStore();

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const confirmAction = (result: SkillResultData) => {
    const actionType = result.actionType || result.skillId;
    if (actionType === "create_design") {
      saveDesign(createDefaultCellDesign());
    } else if (actionType === "push_trial") {
      const schemeId = currentDesign.id || designs[0]?.id;
      if (schemeId) pushToTrial(schemeId, 10, "MES", "AI 助手确认推送");
    } else if (actionType === "generate_report") {
      const schemeId = currentDesign.id || designs[0]?.id;
      if (schemeId) generateReport(schemeId, "comprehensive");
    }
  };

  const sendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: content.trim(),
      timestamp: new Date(),
    };

    const assistantMessage: Message = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const allMessages = [...messages, userMessage].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: allMessages, designs }),
      });

      if (!response.ok) throw new Error("请求失败");
      if (!response.body) throw new Error("无响应流");

      let fullContent = "";

      await consumeAgentSSE(response.body, {
        onContent: (chunk) => {
          fullContent += chunk;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessage.id ? { ...m, content: fullContent } : m
            )
          );
        },
        onSkillResult: (parsed) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessage.id
                ? {
                    ...m,
                    skillResult: {
                      skillId: String(parsed.skillId || ""),
                      title: String(parsed.title || ""),
                      resultType: (parsed.resultType as SkillResultData["resultType"]) || "text",
                      data: parsed.data as Record<string, unknown>[] | undefined,
                      metadata: parsed.metadata as Record<string, string> | undefined,
                      actionType: parsed.actionType as string | undefined,
                      summary: parsed.summary as string | undefined,
                      content: parsed.content as string | undefined,
                    },
                  }
                : m
            )
          );
        },
        onError: (err) => {
          fullContent += `\n\n[错误: ${err}]`;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessage.id ? { ...m, content: fullContent } : m
            )
          );
        },
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "未知错误";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMessage.id
            ? {
                ...m,
                content: `抱歉，请求出现错误：${errMsg}。请检查网络连接后重试。`,
              }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const clearChat = () => {
    setMessages([]);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Bot className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">CellForge AI 助手</h2>
            <p className="text-xs text-muted-foreground">Function Calling · 技能路由 · 流式输出</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            onClick={clearChat}
            className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Trash2 className="h-3.5 w-3.5" />
            清空对话
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center">
            <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
              <Sparkles className="h-8 w-8 text-primary" />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-foreground">你好，我是 CellForge AI 助手</h3>
            <p className="mb-8 max-w-md text-center text-sm text-muted-foreground">
              我可以帮助你分析电芯设计方案、解读测试数据、推荐最优化学体系、提供工艺优化建议。
              请描述你的需求，或直接选择下方的快捷问题。
            </p>
            <div className="grid w-full max-w-2xl grid-cols-2 gap-3">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp.label}
                  onClick={() => sendMessage(qp.prompt)}
                  className="flex items-start gap-3 rounded-lg border border-border bg-card p-4 text-left transition-all hover:border-primary/30 hover:bg-muted"
                >
                  <qp.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span className="text-sm text-foreground">{qp.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn("flex gap-3", msg.role === "user" ? "justify-end" : "justify-start")}
              >
                {msg.role === "assistant" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 ring-1 ring-primary/10">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[80%] rounded-xl text-sm leading-relaxed",
                    msg.role === "user"
                      ? "bg-primary px-4 py-3 text-primary-foreground"
                      : "bg-muted/50 px-4 py-3 text-foreground ring-1 ring-border/50"
                  )}
                >
                  {msg.skillResult && (
                    <SkillResultCard
                      result={msg.skillResult}
                      onConfirm={() => confirmAction(msg.skillResult!)}
                      onCancel={() =>
                        setMessages((prev) =>
                          prev.map((m) =>
                            m.id === msg.id ? { ...m, skillResult: undefined } : m
                          )
                        )
                      }
                    />
                  )}
                  {msg.content ? (
                    msg.role === "assistant" ? (
                      <div className="prose-invert max-w-none">
                        <MarkdownRenderer content={msg.content} />
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                    )
                  ) : !msg.skillResult ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <div className="flex gap-1">
                        <span className="h-2 w-2 animate-bounce rounded-full bg-primary/60 [animation-delay:0ms]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-primary/60 [animation-delay:150ms]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-primary/60 [animation-delay:300ms]" />
                      </div>
                      <span className="text-xs">思考中...</span>
                    </div>
                  ) : null}
                </div>
                {msg.role === "user" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <User className="h-4 w-4 text-muted-foreground" />
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className="border-t border-border px-6 py-4">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-end gap-3 rounded-xl border border-border bg-card p-3 transition-colors focus-within:border-primary/50">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="描述你的电芯设计问题... (Enter 发送, Shift+Enter 换行)"
              className="max-h-32 min-h-[40px] flex-1 resize-none bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              rows={1}
              disabled={isLoading}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isLoading}
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-all",
                input.trim() && !isLoading ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-muted text-muted-foreground"
              )}
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            AI 助手基于大语言模型 Function Calling，回答仅供参考
          </p>
        </div>
      </div>
    </div>
  );
}
