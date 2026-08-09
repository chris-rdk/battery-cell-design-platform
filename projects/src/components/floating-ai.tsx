'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Bot, X, Send, Sparkles, Minus, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { agentSkills, type SkillResult } from '@/lib/agent-skills';
import { useStore } from '@/lib/store';
import { MarkdownRenderer } from '@/components/markdown-renderer';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  skillResult?: SkillResult;
  timestamp: number;
}

export function FloatingAI() {
  const { designs } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSkills, setShowSkills] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      inputRef.current?.focus();
    }
  }, [isOpen, isMinimized]);

  // Welcome message
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([{
        id: 'welcome',
        role: 'assistant',
        content: '你好！我是 CellForge AI 助手，专注于电芯设计领域的智能分析。我可以帮你：\n\n- 🎯 **设计推荐** - 根据需求推荐最优方案\n- 📊 **性能分析** - 分析电芯性能数据\n- 💰 **成本估算** - BOM成本分析\n- ⚙️ **工艺优化** - 工艺参数建议\n- 📋 **数据查询** - 项目/工单/检测数据\n- 🔬 **体系对比** - 化学体系对比\n- 📉 **衰减分析** - 循环衰减机制\n\n你可以直接提问，或点击下方的技能快捷按钮。',
        timestamp: Date.now(),
      }]);
    }
  }, [isOpen, messages.length]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    setShowSkills(false);

    try {
      const allMessages = [...messages, userMsg].filter(m => m.id !== 'welcome');
      const apiMessages = allMessages.map(m => ({ role: m.role, content: m.content }));

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          designs,
        }),
      });

      if (!response.ok || !response.body) throw new Error('请求失败');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';
      let skillResult: SkillResult | undefined;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;
            try {
              const parsed = JSON.parse(data);
              if (parsed.type === 'skill_result') {
                skillResult = {
                  skillId: parsed.skillId,
                  title: parsed.title,
                  type: parsed.resultType,
                  data: parsed.data,
                  metadata: parsed.metadata,
                  actionType: parsed.actionType,
                  summary: parsed.summary,
                  content: parsed.summary || '',
                };
                continue;
              }
              if (parsed.content) {
                fullContent += parsed.content;
                setMessages(prev => {
                  const updated = [...prev];
                  const lastMsg = updated[updated.length - 1];
                  if (lastMsg?.role === 'assistant') {
                    lastMsg.content = fullContent;
                    if (skillResult) lastMsg.skillResult = skillResult;
                  } else {
                    updated.push({
                      id: (Date.now() + 1).toString(),
                      role: 'assistant',
                      content: fullContent,
                      skillResult,
                      timestamp: Date.now(),
                    });
                  }
                  return [...updated];
                });
              }
            } catch {
              // skip invalid JSON
            }
          }
        }
      }

      // If no streaming content, use skill result directly
      if (!fullContent && skillResult) {
        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: skillResult.content,
          skillResult,
          timestamp: Date.now(),
        }]);
      }
    } catch {
      // Fallback: show error message if API fails
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '抱歉，AI 服务暂时不可用。请稍后重试，或尝试使用快捷技能按钮。',
        timestamp: Date.now(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleSkillClick = (skillId: string) => {
    const skill = agentSkills.find(s => s.id === skillId);
    if (skill) {
      sendMessage(skill.prompts[0]);
    }
  };

  const clearChat = () => {
    setMessages([{
      id: 'welcome-' + Date.now(),
      role: 'assistant',
      content: '对话已清空。请问有什么可以帮你的？',
      timestamp: Date.now(),
    }]);
  };

  // Render skill result
  const renderSkillResult = (result: SkillResult) => {
    if (result.type === 'table' && result.data) {
      return (
        <div className="mt-3 rounded-lg overflow-hidden border border-border/30">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-muted/50">
                {Object.keys(result.data[0] || {}).map(key => (
                  <th key={key} className="px-2 py-1.5 text-left text-muted-foreground font-medium">{key}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.data.map((row, i) => (
                <tr key={i} className="border-t border-border/20">
                  {Object.values(row).map((val, j) => (
                    <td key={j} className="px-2 py-1.5 text-foreground/90">{val as string}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    return null;
  };

  // Render content using MarkdownRenderer
  const renderContent = (content: string) => {
    return <MarkdownRenderer content={content} />;
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:scale-105 hover:shadow-xl hover:shadow-primary/30 active:scale-95"
      >
        <Bot className="h-5 w-5" />
        <span className="text-sm font-medium">AI 助手</span>
        <Sparkles className="h-3.5 w-3.5 opacity-70" />
      </button>
    );
  }

  if (isMinimized) {
    return (
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:scale-105 active:scale-95"
        >
          <Bot className="h-5 w-5" />
          <span className="text-sm font-medium">AI 助手</span>
          {isLoading && (
            <span className="flex gap-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
            </span>
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex h-[600px] w-[420px] flex-col rounded-2xl border border-border/50 bg-card shadow-2xl shadow-black/40">
      {/* Header */}
      <div className="flex items-center justify-between rounded-t-2xl border-b border-border/50 bg-muted/30 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
            <Bot className="h-4.5 w-4.5 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">CellForge AI</h3>
            <p className="text-xs text-muted-foreground">电芯设计智能助手</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={clearChat}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            title="清空对话"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
          <button
            onClick={() => setIsMinimized(true)}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            title="最小化"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            onClick={() => setIsOpen(false)}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            title="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        <div className="space-y-4">
          {messages.map(msg => (
            <div key={msg.id} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
              <div className={cn(
                'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm',
                msg.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted/50 text-foreground'
              )}>
                {msg.role === 'assistant' && (
                  <div className="mb-1.5 flex items-center gap-1.5">
                    <Bot className="h-3.5 w-3.5 text-primary" />
                    <span className="text-xs font-medium text-primary">AI 助手</span>
                  </div>
                )}
                <div className="leading-relaxed">
                  {renderContent(msg.content)}
                </div>
                {msg.skillResult && renderSkillResult(msg.skillResult)}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-muted/50 px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <Bot className="h-3.5 w-3.5 text-primary" />
                  <div className="flex gap-1">
                    <span className="h-2 w-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="h-2 w-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="h-2 w-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Skills Quick Access */}
      {showSkills && (
        <div className="border-t border-border/30 px-3 py-2">
          <div className="flex flex-wrap gap-1.5">
            {agentSkills.map(skill => (
              <button
                key={skill.id}
                onClick={() => handleSkillClick(skill.id)}
                className="flex items-center gap-1 rounded-full border border-border/40 bg-muted/30 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-foreground"
              >
                <span>{skill.icon}</span>
                <span>{skill.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="border-t border-border/50 px-3 py-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSkills(!showSkills)}
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors',
              showSkills ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
            title="技能面板"
          >
            <Sparkles className="h-4 w-4" />
          </button>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入你的问题..."
            className="flex-1 rounded-lg border border-border/40 bg-muted/20 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/20"
            disabled={isLoading}
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || isLoading}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
