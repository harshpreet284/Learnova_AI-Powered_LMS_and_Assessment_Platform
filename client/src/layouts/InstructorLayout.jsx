import { useEffect, useState } from "react";
import { matchPath, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

function getActiveNavKey(pathname) {
  if (
    matchPath({ path: "/instructor/courses/:courseId/quizzes", end: false }, pathname) ||
    matchPath({ path: "/instructor/questions", end: false }, pathname)
  ) {
    return "questions";
  }
  if (
    matchPath({ path: "/instructor/courses/:courseId/results", end: false }, pathname) ||
    matchPath({ path: "/instructor/results", end: false }, pathname)
  ) {
    return "results";
  }
  if (matchPath({ path: "/instructor/courses", end: false }, pathname)) {
    return "courses";
  }
  if (matchPath({ path: "/instructor", end: true }, pathname)) {
    return "overview";
  }
  return null;
}

function getNavItems(activeCourseId) {
  return [
    { key: "overview", to: "/instructor", label: "Overview", icon: LayoutDashboard, end: true },
    { key: "courses", to: "/instructor/courses", label: "Courses", icon: BookOpen },
    {
      key: "questions",
      to: activeCourseId
        ? `/instructor/courses/${activeCourseId}/quizzes`
        : "/instructor/questions",
      label: "Question Bank",
      icon: Sparkles,
    },
    {
      key: "results",
      to: activeCourseId
        ? `/instructor/courses/${activeCourseId}/results`
        : "/instructor/results",
      label: "Results",
      icon: BarChart3,
    },
  ];
}

function getInitials(name) {
  if (!name || typeof name !== "string") return "IN";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || "").join("") || "IN";
}

function SidebarContent({
  user,
  loggingOut,
  onLogout,
  onNavigate,
  activeCourseId,
  activeNavKey,
}) {
  const navItems = getNavItems(activeCourseId);
  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex h-15 items-center gap-2.5 px-5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <GraduationCap className="h-4.5 w-4.5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-4 tracking-tight text-foreground">
            Learnova
          </p>
          <p className="text-[11px] font-medium leading-4 text-muted-foreground">
            Instructor Studio
          </p>
        </div>
      </div>

      <Separator />

      <nav
        aria-label="Instructor navigation"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        <p className="mb-2 px-2.5 text-[11px] font-semibold tracking-wider text-subtle-foreground uppercase">
          Workspace
        </p>
        {navItems.map(({ key, to, label, icon: Icon, end }) => {
          const isActive = activeNavKey === key;
          return (
            <NavLink
              key={key}
              to={to}
              end={end}
              onClick={onNavigate}
              className={cn(
                "flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "bg-primary-subtle text-primary"
                  : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </span>
            </NavLink>
          );
        })}
      </nav>

      <Separator />

      <div className="p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
          <div
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-xs font-semibold text-foreground"
          >
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium leading-4 text-foreground">
              {user?.name || "Instructor"}
            </p>
            <p className="truncate text-xs leading-4 text-muted-foreground">
              {user?.email || ""}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onLogout}
          loading={loggingOut}
          className="mt-1 w-full justify-start text-muted-foreground hover:text-foreground"
        >
          {!loggingOut && <LogOut className="h-4 w-4" aria-hidden="true" />}
          {loggingOut ? "Signing out..." : "Sign out"}
        </Button>
      </div>
    </div>
  );
}

export default function InstructorLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const courseMatch = matchPath(
    { path: "/instructor/courses/:courseId", end: false },
    location.pathname
  );
  const activeCourseId = courseMatch?.params?.courseId || null;
  const activeNavKey = getActiveNavKey(location.pathname);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      {/* Desktop persistent sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-border lg:block">
        <SidebarContent
          user={user}
          loggingOut={loggingOut}
          onLogout={handleLogout}
          activeCourseId={activeCourseId}
          activeNavKey={activeNavKey}
        />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-foreground">
            Learnova
          </span>
          <Badge variant="outline" className="text-[11px]">
            Instructor
          </Badge>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          aria-controls="instructor-mobile-drawer"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </Button>
      </header>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-foreground/25"
          />
          <aside
            id="instructor-mobile-drawer"
            aria-label="Instructor navigation drawer"
            className="fixed inset-y-0 left-0 z-50 w-64 max-w-[85vw] border-r border-border shadow-[var(--shadow-elevated)]"
          >
            <SidebarContent
              user={user}
              loggingOut={loggingOut}
              onLogout={handleLogout}
              onNavigate={() => setMobileOpen(false)}
              activeCourseId={activeCourseId}
              activeNavKey={activeNavKey}
            />
          </aside>
        </div>
      )}

      {/* Main authoring workspace */}
      <main className="lg:pl-60">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
