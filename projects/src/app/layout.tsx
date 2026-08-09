import type { Metadata } from 'next';
import './globals.css';
import { StoreProvider } from '@/lib/store';
import { TopNav } from '@/components/layout/top-nav';

export const metadata: Metadata = {
  title: 'CellForge - 线上电芯设计平台',
  description: '专业电芯设计与仿真平台，支持多种化学体系、结构形式的电芯参数配置、3D 可视化与性能模拟。',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="dark">
      <body>
        <StoreProvider>
          <div className="app-shell">
            <TopNav />
            <main className="app-main">{children}</main>
          </div>
        </StoreProvider>
      </body>
    </html>
  );
}
