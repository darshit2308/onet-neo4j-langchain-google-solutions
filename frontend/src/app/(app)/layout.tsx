"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { AgentProgressBar } from "@/components/chat/AgentProgressBar";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";

const MIN_WIDTH = 220;
const MAX_WIDTH = 420;
const DEFAULT_WIDTH = 280;

export default function AppShellLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_WIDTH);
  const isResizing = useRef(false);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing.current) return;
    const newWidth = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, e.clientX));
    setSidebarWidth(newWidth);
  }, []);

  const handleMouseUp = useCallback(() => {
    isResizing.current = false;
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
  }, []);

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  const startResize = () => {
    isResizing.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  return (
    <div className="flex h-screen overflow-hidden bg-transparent">
      {/* ─── Desktop Sidebar ─── */}
      <div
        className="relative hidden shrink-0 md:block"
        style={{
          width: desktopOpen ? sidebarWidth : 0,
          minWidth: desktopOpen ? MIN_WIDTH : 0,
          transition: isResizing.current ? "none" : "width 300ms cubic-bezier(.4,0,.2,1), min-width 300ms cubic-bezier(.4,0,.2,1)"
        }}
      >
        <div
          className="absolute inset-y-0 left-0 h-full overflow-hidden border-r border-border/100"
          style={{ width: sidebarWidth }}
        >
          <Sidebar
            mobileOpen={false}
            onToggleMobile={() => setDesktopOpen((v) => !v)}
            onCloseMobile={() => setDesktopOpen(false)}
          />
        </div>

        {/* Resize handle */}
        {desktopOpen && (
          <div
            className="absolute inset-y-0 right-0 z-30 w-[5px] cursor-col-resize transition-colors hover:bg-accent/30 active:bg-accent/50"
            onMouseDown={startResize}
          />
        )}
      </div>

      {/* ─── Mobile Sidebar (overlay) ─── */}
      <div className="md:hidden">
        <Sidebar
          mobileOpen={mobileOpen}
          onToggleMobile={() => setMobileOpen((v) => !v)}
          onCloseMobile={() => setMobileOpen(false)}
        />
      </div>

      {/* ─── Main Content ─── */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar
          onToggleSidebar={() => {
            // On mobile, open drawer. On desktop, toggle sidebar.
            if (window.innerWidth < 768) {
              setMobileOpen((v) => !v);
            } else {
              setDesktopOpen((v) => !v);
            }
          }}
          showMenuAlways={!desktopOpen}
        />
        {children}
      </div>

      {/* ─── Agent Progress (right sidebar) ─── */}
      <AgentProgressBar />
    </div>
  );
}
