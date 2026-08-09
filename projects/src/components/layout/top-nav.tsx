'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Battery, Activity } from 'lucide-react';

const navItems = [
  { href: '/', label: '工作台' },
  { href: '/projects', label: '项目管理' },
  { href: '/designer', label: '电芯设计' },
  { href: '/library', label: '设计库' },
  { href: '/trial', label: '推送试制' },
  { href: '/reports', label: '检测报告' },
  { href: '/compare', label: '对比分析' },
  { href: '/analysis', label: '智能分析' },
];

export function TopNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[rgba(8,16,28,0.55)] backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-6 px-4 md:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <div className="relative flex h-8 w-8 items-center justify-center">
            <span className="absolute h-5 w-5 rounded-full border-2 border-white/90" />
            <span className="absolute h-5 w-5 translate-x-1.5 rounded-full border-2 border-white/55" />
            <Battery className="relative h-3.5 w-3.5 text-white/90" />
          </div>
          <div className="leading-tight">
            <div className="font-display text-sm font-semibold tracking-tight text-white">CellForge</div>
            <div className="text-[10px] text-white/50">电芯设计平台</div>
          </div>
        </Link>

        <nav className="hidden min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto lg:flex">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors',
                  isActive
                    ? 'bg-white/15 font-medium text-white'
                    : 'text-white/65 hover:bg-white/8 hover:text-white'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 sm:flex">
            <Activity className="h-3 w-3 text-emerald-400" />
            <span className="text-xs text-emerald-300">在线</span>
          </div>
          <Link
            href="/designer"
            className="rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-slate-900 transition hover:bg-white/90"
          >
            开始设计
          </Link>
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto border-t border-white/5 px-3 py-1.5 lg:hidden">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'whitespace-nowrap rounded-full px-2.5 py-1 text-xs',
                isActive ? 'bg-white/15 text-white' : 'text-white/60'
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
