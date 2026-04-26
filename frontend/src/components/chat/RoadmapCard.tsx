"use client";

import { BriefcaseBusiness, CalendarRange, Film, GraduationCap, LineChart, Sparkles, Target, Users, PlayCircle, ExternalLink, ChevronRight, ArrowUpRight } from "lucide-react";

import { Badge, Card, Checkbox, ErrorBoundary } from "@/components/ui";
import { useChatStore } from "@/store/chatStore";
import type { ActionPlanItem, RoadmapActionPlan, RoadmapPayload } from "@/types/chat";

interface RoadmapCardProps {
  conversationId: string;
  messageId: string;
  roadmap: RoadmapPayload;
}

function Section({
  title,
  icon,
  children,
  defaultOpen = true
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details
      open={defaultOpen}
      className="group roadmap-section glass-panel rounded-[24px] px-6 py-5 transition-all duration-500 hover:border-accent/40 hover:shadow-[0_8px_30px_-4px_rgba(139,92,246,0.15)] relative overflow-hidden"
    >
      {/* Subtle animated background glow on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-accent/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold tracking-wide text-foreground select-none outline-none relative z-10">
        <span className="inline-flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-gradient-to-br from-white/10 to-white/5 border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] text-accent transition-transform duration-300 group-hover:scale-110">
            {icon}
          </div>
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/80 font-display tracking-tight text-lg">
            {title}
          </span>
        </span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface/50 border border-border/50 text-muted transition-all duration-300 group-open:rotate-90 group-hover:bg-accent/10 group-hover:text-accent group-hover:border-accent/20">
          <ChevronRight className="h-4 w-4" />
        </span>
      </summary>
      <div className="mt-6 text-[15px] leading-relaxed text-foreground/80 animate-in relative z-10">{children}</div>
    </details>
  );
}

function ActionPlanColumn({
  title,
  items,
  onToggle
}: {
  title: string;
  items: ActionPlanItem[];
  onToggle: (itemId: string, checked: boolean) => void;
}) {
  return (
    <div className="relative rounded-[20px] border border-border/40 bg-surface/40 p-5 min-w-0 backdrop-blur-md transition-all duration-300 hover:bg-surface/60 hover:border-accent/20 overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-accent/30 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <p className="mb-5 text-[12px] font-black uppercase tracking-[0.2em] text-accent/80">{title}</p>
      <div className="space-y-4">
        {items.map((item) => (
          <label key={item.id} className="group/item flex items-start gap-4 cursor-pointer">
            <div className="relative mt-0.5 flex items-center justify-center">
              <Checkbox
                checked={item.checked}
                onCheckedChange={(checked) => onToggle(item.id, checked === true)}
                className="z-10 h-5 w-5 rounded-[6px] border-white/20 data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500 transition-all duration-300"
              />
              {item.checked && (
                <div className="absolute inset-0 bg-emerald-500/30 blur-md rounded-full" />
              )}
            </div>
            <span className={`text-[14px] leading-relaxed transition-all duration-300 break-words ${item.checked ? "line-through opacity-30 text-muted" : "text-foreground/90 group-hover/item:text-foreground group-hover/item:translate-x-1"}`}>
              {item.label}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

export function RoadmapCard({ conversationId, messageId, roadmap }: RoadmapCardProps) {
  const updateRoadmapProgress = useChatStore((state) => state.updateRoadmapProgress);

  const handleToggle = (columnKey: keyof RoadmapActionPlan, itemId: string, checked: boolean) => {
    const nextActionPlan = {
      ...roadmap.action_plan,
      [columnKey]: roadmap.action_plan[columnKey].map((item) =>
        item.id === itemId ? { ...item, checked } : item
      )
    };
    void updateRoadmapProgress(conversationId, messageId, nextActionPlan);
  };

  return (
    <ErrorBoundary label="RoadmapCard">
      <div className="relative mx-auto w-full max-w-4xl">
        {/* Background ambient glow for the entire card */}
        <div className="absolute -inset-1 rounded-[34px] bg-gradient-to-b from-accent/20 to-transparent opacity-50 blur-xl pointer-events-none" />
        
        <Card className="mesh-card relative space-y-5 rounded-[32px] border border-white/5 bg-[#0d0d12]/80 p-6 sm:p-8 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] backdrop-blur-3xl overflow-hidden">
          
          {/* Decorative Elements */}
          <div className="absolute top-0 right-0 p-8 opacity-[0.15] pointer-events-none mix-blend-screen">
            <div className="h-64 w-64 rounded-full bg-accent blur-[100px]" />
          </div>
          <div className="absolute bottom-0 left-0 p-8 opacity-[0.1] pointer-events-none mix-blend-screen">
            <div className="h-64 w-64 rounded-full bg-blue-500 blur-[100px]" />
          </div>

          <Section title="Executive Summary" icon={<Sparkles className="h-5 w-5" />}>
            <p className="text-[16px] leading-[1.8] text-foreground/90 font-light">{roadmap.executive_summary}</p>
            {roadmap.meta.cached && (
              <Badge className="mt-5 border-accent/30 bg-accent/10 text-accent px-4 py-1.5 text-xs font-semibold tracking-wide rounded-full backdrop-blur-md shadow-[0_0_15px_rgba(139,92,246,0.2)]">
                <Sparkles className="h-3 w-3 mr-2" />
                Instant Generation (Cached)
              </Badge>
            )}
          </Section>

          <Section title="Skill Gap Analysis" icon={<Target className="h-5 w-5" />}>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-[20px] bg-white/[0.02] border border-white/5 p-5">
                <p className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Verified Skills
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {roadmap.skill_gap_analysis.resume_skills.length ? (
                    roadmap.skill_gap_analysis.resume_skills.map((skill) => (
                      <Badge key={skill} className="bg-emerald-500/10 text-emerald-300 border-emerald-500/20 px-3 py-1.5 rounded-[10px] text-xs font-medium hover:bg-emerald-500/20 transition-colors">
                        {skill}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-muted/60 italic">Resume skills were not detected.</p>
                  )}
                </div>
              </div>
              <div className="rounded-[20px] bg-white/[0.02] border border-white/5 p-5">
                <p className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                  Skills to Acquire
                </p>
                <div className="space-y-3">
                  {roadmap.skill_gap_analysis.gaps.length ? (
                    roadmap.skill_gap_analysis.gaps.map((gap) => (
                      <div key={gap.skill} className="group flex flex-col gap-2 rounded-[14px] border border-white/5 bg-black/20 p-3.5 hover:bg-white/[0.04] transition-colors">
                        <div className="flex items-center justify-between">
                          <p className="text-[14px] font-semibold text-foreground/90">{gap.skill}</p>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400/80 bg-amber-400/10 px-2 py-0.5 rounded-full">
                            Gap: {gap.gap ?? "n/a"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-muted/80 font-medium">
                          <span className="flex items-center gap-1">
                            Level <span className="text-foreground">{gap.current_level ?? 0}</span>
                          </span>
                          <div className="flex-1 mx-3 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                          <span className="flex items-center gap-1 text-accent">
                            Target <span className="font-bold">{gap.target_level ?? 0}</span>
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted/60 italic">No explicit skill gaps were returned.</p>
                  )}
                </div>
              </div>
            </div>
          </Section>

          <Section title="Market Intelligence" icon={<LineChart className="h-5 w-5" />}>
            <p className="mb-6 leading-[1.8] text-foreground/80 font-light text-[15px] p-5 rounded-[20px] bg-gradient-to-br from-white/[0.03] to-transparent border border-white/5">
              {roadmap.market_intelligence.summary || "No market summary available."}
            </p>
            <div className="flex flex-wrap gap-3">
              {roadmap.market_intelligence.links.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-2 rounded-[12px] border border-white/10 bg-white/5 px-4 py-2.5 text-[13px] font-medium text-foreground/80 transition-all hover:bg-accent/15 hover:border-accent/30 hover:text-accent hover:shadow-[0_0_20px_rgba(139,92,246,0.15)] hover:-translate-y-0.5"
                >
                  <ArrowUpRight className="h-4 w-4 opacity-50 group-hover:opacity-100 transition-opacity" />
                  {link.title || link.source || "Source"}
                </a>
              ))}
            </div>
          </Section>

          <Section title="Recommended Courses" icon={<GraduationCap className="h-5 w-5" />} defaultOpen={false}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {roadmap.courses.length ? (
                roadmap.courses.map((course) => (
                  <a
                    key={course.url}
                    href={course.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group relative flex flex-col rounded-[20px] border border-white/10 bg-gradient-to-br from-white/5 to-transparent p-5 transition-all duration-300 hover:border-sky-400/30 hover:bg-sky-400/5 hover:-translate-y-1 hover:shadow-[0_10px_30px_-10px_rgba(56,189,248,0.15)]"
                  >
                    <p className="mb-2 text-[15px] font-bold text-foreground leading-tight line-clamp-2 group-hover:text-sky-300 transition-colors">{course.title || "Course"}</p>
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-sky-400/80">
                      {course.source || "Learning Platform"}
                    </p>
                    <p className="mt-auto text-[13px] text-muted/80 leading-relaxed line-clamp-3">{course.snippet || "Explore a recommended learning path."}</p>
                  </a>
                ))
              ) : (
                <p className="text-sm text-muted/60 italic col-span-full">No courses were surfaced.</p>
              )}
            </div>
          </Section>

          <Section title="Day in the Life Videos" icon={<Film className="h-5 w-5" />} defaultOpen={false}>
            <div className="grid gap-4 sm:grid-cols-2">
              {roadmap.videos.length ? (
                roadmap.videos.map((video) => (
                  <a
                    key={video.url}
                    href={video.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group relative flex items-center gap-4 rounded-[20px] border border-white/10 bg-black/40 p-4 transition-all hover:bg-rose-500/10 hover:border-rose-500/30 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-rose-500/0 via-rose-500/0 to-rose-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-rose-500/20 text-rose-400 group-hover:scale-110 group-hover:bg-rose-500 group-hover:text-white transition-all duration-300 shadow-[0_0_15px_rgba(244,63,94,0.3)]">
                      <PlayCircle className="h-6 w-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-bold text-foreground truncate group-hover:text-rose-100 transition-colors">{video.title || "Video"}</p>
                      <p className="mt-1 text-[11px] font-medium tracking-wide text-rose-400/80">{video.channel || "YouTube"}</p>
                    </div>
                  </a>
                ))
              ) : (
                <p className="text-sm text-muted/60 italic">No video recommendations yet.</p>
              )}
            </div>
          </Section>

          <Section title="Community Links" icon={<Users className="h-5 w-5" />} defaultOpen={false}>
            <div className="grid lg:grid-cols-2 gap-8">
              <div>
                <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.2em] text-violet-400">Networking Tips</p>
                <div className="space-y-3">
                  {roadmap.community_links.tips.map((tip) => (
                    <div key={tip} className="flex items-start gap-3 rounded-[16px] bg-white/[0.02] border border-white/5 p-4">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                      <p className="text-[13.5px] leading-relaxed text-foreground/80">{tip}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.2em] text-violet-400">Top Communities</p>
                <div className="flex flex-col gap-3">
                  {roadmap.community_links.links.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex items-center justify-between rounded-[16px] border border-white/10 bg-gradient-to-r from-white/5 to-transparent p-4 transition-all hover:border-violet-500/30 hover:from-violet-500/10"
                    >
                      <span className="text-[14px] font-medium text-foreground/90 group-hover:text-violet-300 transition-colors">
                        {link.title || link.source || "Community"}
                      </span>
                      <ExternalLink className="h-4 w-4 text-muted group-hover:text-violet-400 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </Section>

          <Section title="Portfolio Project Ideas" icon={<BriefcaseBusiness className="h-5 w-5" />} defaultOpen={false}>
            <div className="grid gap-5 md:grid-cols-2">
              {roadmap.portfolio_projects.length ? (
                roadmap.portfolio_projects.map((project) => (
                  <div key={project.title} className="group relative flex flex-col rounded-[24px] border border-white/10 bg-surface/30 p-6 transition-all hover:bg-surface/60 hover:border-amber-400/30 hover:shadow-[0_10px_40px_-15px_rgba(251,191,36,0.15)]">
                    <p className="mb-2 text-[16px] font-bold text-foreground group-hover:text-amber-300 transition-colors">{project.title}</p>
                    <p className="mb-5 text-[14px] leading-relaxed text-muted/90 flex-1">
                      {project.description || project.why_it_helps || "A portfolio concept tailored to your goal."}
                    </p>
                    {project.stack?.length ? (
                      <div className="flex flex-wrap gap-2 pt-4 border-t border-white/5">
                        {project.stack.map((item) => (
                          <Badge key={item} className="bg-amber-500/10 text-amber-300 border-amber-500/20 px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide">
                            {item}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted/60 italic col-span-full">No project ideas were provided.</p>
              )}
            </div>
          </Section>

          <Section title="30 / 60 / 90 Day Action Plan" icon={<CalendarRange className="h-5 w-5" />}>
            <div className="grid gap-5 md:grid-cols-3">
              <ActionPlanColumn
                title="30 Days"
                items={roadmap.action_plan["30_days"]}
                onToggle={(itemId, checked) => handleToggle("30_days", itemId, checked)}
              />
              <ActionPlanColumn
                title="60 Days"
                items={roadmap.action_plan["60_days"]}
                onToggle={(itemId, checked) => handleToggle("60_days", itemId, checked)}
              />
              <ActionPlanColumn
                title="90 Days"
                items={roadmap.action_plan["90_days"]}
                onToggle={(itemId, checked) => handleToggle("90_days", itemId, checked)}
              />
            </div>
          </Section>
        </Card>
      </div>
    </ErrorBoundary>
  );
}
