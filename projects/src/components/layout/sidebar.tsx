'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, FlaskConical, Library, GitCompare, Battery,
  FolderKanban, Send, FileBarChart, BrainCircuit, Bot,
} from 'lucide-react';

const navGroups = [
  {
    label: '总览',
    items: [
      { href: '/', label: '工作台', icon: LayoutDashboard },
    ],
  },
  {
    label: '设计中心',
    items: [
      { href: '/projects', label: '项目管理', icon: FolderKanban },
      { href: '/designer', label: '电芯设计', icon: FlaskConical },
      { href: '/library', label: '设计库', icon: Library },
    ],
  },
  {
    label: '试制与检测',
    items: [
      { href: '/trial', label: '推送试制', icon: Send },
      { href: '/reports', label: '检测报告', icon: FileBarChart },
    ],
  },
  {
    label: '分析决策',
    items: [
      { href: '/compare', label: '对比分析', icon: GitCompare },
      { href: '/analysis', label: '智能分析', icon: BrainCircuit },
    ],
  },
  {
    label: 'AI 能力',
    items: [
      { href: '/agent', label: 'AI 助手', icon: Bot },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-[220px] flex-shrink-0 border-r border-sidebar-border bg-sidebar flex flex-col">
      <div className="h-14 flex items-center gap-2.5 px-5 border-b border-sidebar-border">
        <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
          <Battery className="w-4.5 h-4.5 text-primary" />
        </div>
        <div>
          <h1 className="text-sm font-bold text-sidebar-foreground tracking-tight">CellForge</h1>
          <p className="text-[10px] text-muted-foreground leading-none">电芯设计平台</p>
        </div>
      </div>

      <nav className="flex-1 py-3 px-2.5 space-y-4 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-1 text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-widest">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors',
                      isActive
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                        : 'text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-4 py-3 border-t border-sidebar-border">
        <div className="text-[10px] text-muted-foreground">CellForge v2.0</div>
      </div>
    </aside>
  );
}
