'use client';

import { useStore } from '@/lib/store';
import { PHASE_CONFIG, PROJECT_STATUS_CONFIG, CHEMISTRY_OPTIONS } from '@/lib/types';
import type { Project, Phase } from '@/lib/types';
import { cn } from '@/lib/utils';
import {
  FolderKanban, Plus, ChevronRight, Calendar, Users, Target,
  Circle, CheckCircle2, Clock, AlertTriangle, Trash2, Edit3,
} from 'lucide-react';
import { useState } from 'react';
import Link from 'next/link';
import { createDefaultProject } from '@/lib/types';

const phaseIcons: Record<Phase['status'], React.ElementType> = {
  pending: Circle,
  active: Clock,
  completed: CheckCircle2,
  blocked: AlertTriangle,
};

export function ProjectsPage() {
  const {
    projects, groups, designs, addProject, deleteProject,
    updatePhaseStatus, setActiveProjectId, setCurrentDesign,
  } = useStore();
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(projects[0]?.id ?? null);
  const [showCreate, setShowCreate] = useState(false);

  const selectedProject = projects.find((p) => p.id === selectedProjectId);
  const projectGroups = groups.filter((g) => g.projectId === selectedProjectId);

  const handleCreate = () => {
    const p = createDefaultProject();
    addProject(p);
    setSelectedProjectId(p.id);
    setShowCreate(false);
  };

  const getPhaseProgress = (project: Project) => {
    const total = project.phases.length;
    const completed = project.phases.filter((p) => p.status === 'completed').length;
    return Math.round((completed / total) * 100);
  };

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col overflow-hidden">
      {/* Header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-6">
        <div>
          <h1 className="text-lg font-bold text-foreground">项目管理</h1>
          <p className="text-[11px] text-muted-foreground">四级层级化结构：项目 → 阶段 → 组别 → 方案</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" /> 新建项目
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: Project List */}
        <div className="w-72 border-r border-border overflow-y-auto flex-shrink-0">
          <div className="p-3 space-y-1">
            {projects.map((project) => {
              const statusConf = PROJECT_STATUS_CONFIG[project.status];
              const progress = getPhaseProgress(project);
              return (
                <button
                  key={project.id}
                  onClick={() => { setSelectedProjectId(project.id); setActiveProjectId(project.id); }}
                  className={cn(
                    'w-full text-left p-3 rounded-lg transition-all border',
                    selectedProjectId === project.id
                      ? 'bg-primary/10 border-primary/30'
                      : 'border-transparent hover:bg-secondary/50'
                  )}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-2 h-2 rounded-full" style={{ background: statusConf.color }} />
                    <span className="text-sm font-semibold text-foreground truncate">{project.name}</span>
                  </div>
                  <div className="text-[10px] text-muted-foreground font-mono mb-2">{project.code}</div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: `${statusConf.color}20`, color: statusConf.color }}>
                      {statusConf.label}
                    </span>
                    <span className="text-[10px] text-muted-foreground">{progress}%</span>
                  </div>
                  <div className="mt-1.5 h-1 rounded-full bg-secondary overflow-hidden">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Project Detail */}
        <div className="flex-1 overflow-y-auto p-6">
          {!selectedProject ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <div className="text-center">
                <FolderKanban className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>选择一个项目查看详情</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6 max-w-5xl">
              {/* Project Info */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <h2 className="text-xl font-bold text-foreground">{selectedProject.name}</h2>
                    <span className="text-xs px-2 py-0.5 rounded font-mono" style={{
                      background: `${PROJECT_STATUS_CONFIG[selectedProject.status].color}20`,
                      color: PROJECT_STATUS_CONFIG[selectedProject.status].color,
                    }}>
                      {PROJECT_STATUS_CONFIG[selectedProject.status].label}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{selectedProject.description}</p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => deleteProject(selectedProject.id)}
                    className="p-2 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Project Meta */}
              <div className="grid grid-cols-4 gap-3">
                <div className="p-3 rounded-lg glass-panel">
                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
                    <Target className="w-3 h-3" /> 项目目标
                  </div>
                  <div className="text-xs text-foreground">{selectedProject.target || '未设定'}</div>
                </div>
                <div className="p-3 rounded-lg glass-panel">
                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
                    <Calendar className="w-3 h-3" /> 时间计划
                  </div>
                  <div className="text-xs text-foreground font-mono">{selectedProject.startDate} ~ {selectedProject.endDate}</div>
                </div>
                <div className="p-3 rounded-lg glass-panel">
                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
                    <Users className="w-3 h-3" /> 负责人
                  </div>
                  <div className="text-xs text-foreground">{selectedProject.manager}</div>
                </div>
                <div className="p-3 rounded-lg glass-panel">
                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
                    <FolderKanban className="w-3 h-3" /> 预算
                  </div>
                  <div className="text-xs text-foreground font-mono">{(selectedProject.budget / 10000).toFixed(0)} 万元</div>
                </div>
              </div>

              {/* Phase Pipeline */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3">开发阶段</h3>
                <div className="flex items-stretch gap-2">
                  {selectedProject.phases.map((phase, idx) => {
                    const conf = PHASE_CONFIG[phase.type];
                    const PhaseIcon = phaseIcons[phase.status];
                    const phaseGroups = groups.filter((g) => g.phaseId === phase.id);
                    return (
                      <div key={phase.id} className="flex-1">
                        <div
                          className={cn(
                            'p-3 rounded-lg border transition-all h-full',
                            phase.status === 'completed' ? 'bg-card border-border' :
                            phase.status === 'active' ? 'bg-card border-primary/40 shadow-lg shadow-primary/5' :
                            'bg-card/50 border-border/50'
                          )}
                        >
                          <div className="flex items-center gap-1.5 mb-2">
                            <PhaseIcon className="w-3.5 h-3.5" style={{ color: conf.color }} />
                            <span className="text-xs font-semibold text-foreground">{phase.name}</span>
                          </div>
                          {phase.startDate && (
                            <div className="text-[10px] text-muted-foreground font-mono mb-2">
                              {phase.startDate} ~ {phase.endDate}
                            </div>
                          )}
                          <div className="space-y-1 mb-2">
                            {phase.gateCriteria.map((c, i) => (
                              <div key={i} className="text-[10px] text-muted-foreground flex items-center gap-1">
                                <div className="w-1 h-1 rounded-full bg-muted-foreground/40" />
                                {c}
                              </div>
                            ))}
                          </div>
                          {phaseGroups.length > 0 && (
                            <div className="pt-2 border-t border-border/50">
                              <div className="text-[10px] text-muted-foreground mb-1">研发组别</div>
                              {phaseGroups.map((g) => (
                                <div key={g.id} className="text-[10px] flex items-center gap-1">
                                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: CHEMISTRY_OPTIONS[g.chemistry]?.color }} />
                                  <span className="text-foreground">{g.name}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {phase.status !== 'completed' && (
                            <button
                              onClick={() => {
                                if (phase.status === 'pending') updatePhaseStatus(selectedProject.id, phase.id, 'active');
                                else if (phase.status === 'active') updatePhaseStatus(selectedProject.id, phase.id, 'completed');
                              }}
                              className="mt-2 w-full text-[10px] py-1 rounded bg-secondary hover:bg-primary/15 text-muted-foreground hover:text-primary transition-colors"
                            >
                              {phase.status === 'pending' ? '启动阶段' : '完成阶段'}
                            </button>
                          )}
                        </div>
                        {idx < selectedProject.phases.length - 1 && (
                          <div className="flex justify-center my-1">
                            <ChevronRight className="w-3 h-3 text-muted-foreground/30 rotate-90" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Groups */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3">研发组别</h3>
                <div className="grid grid-cols-2 gap-3">
                  {projectGroups.map((group) => {
                    const groupSchemes = designs.filter((d) => group.schemeIds.includes(d.id));
                    const chemConf = CHEMISTRY_OPTIONS[group.chemistry];
                    return (
                      <div key={group.id} className="p-4 rounded-lg glass-panel">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-3 h-3 rounded-full" style={{ background: chemConf?.color }} />
                          <span className="text-sm font-semibold text-foreground">{group.name}</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mb-2">{group.description}</p>
                        <div className="text-[10px] text-muted-foreground mb-2">负责人: {group.leadEngineer}</div>
                        <div className="flex flex-wrap gap-1">
                          {groupSchemes.map((s) => (
                            <Link
                              key={s.id}
                              href="/designer"
                              onClick={() => setCurrentDesign(s)}
                              className="rounded bg-white/10 px-2 py-0.5 text-[10px] text-foreground transition-colors hover:bg-primary/15 hover:text-primary"
                            >
                              {s.name}
                            </Link>
                          ))}
                          {groupSchemes.length === 0 && (
                            <span className="text-[10px] text-muted-foreground">暂无方案</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {projectGroups.length === 0 && (
                    <div className="col-span-2 py-8 text-center text-sm text-muted-foreground">
                      该项目暂无研发组别
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProjectsPage;
