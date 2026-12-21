import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  ClipboardCheck,
  Compass,
  GraduationCap,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const STUDENT_NAV_ITEMS = [
  { to: "/student", label: "My Learning", icon: BookOpen, end: true },
  { to: "/student/courses", label: "Browse Courses", icon: Compass, planned: true },
  { to: "/student/attempts", label: "Attempts", icon: ClipboardCheck, planned: true },
];

function getInitials(name) {
  if (!name || typeof name !== "string") return "ST";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || "").join("") || "ST";
}

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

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
      {/* Calm horizontal top navigation bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex h-15 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-6">
            <NavLink
              to="/student"
              end
              className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <GraduationCap className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <span className="text-sm font-semibold tracking-tight text-foreground">
                Learnova
              </span>
            </NavLink>

            <nav
              aria-label="Student navigation"
              className="hidden items-center gap-1 md:flex"
            >
              {STUDENT_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "bg-primary-subtle text-primary"
                        : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Desktop user controls */}
          <div className="hidden shrink-0 items-center gap-3 md:flex">
            <div className="flex items-center gap-2">
              <div
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-subtle text-xs font-semibold text-foreground"
              >
                {getInitials(user?.name)}
              </div>
              <span className="max-w-[140px] truncate text-sm font-medium text-foreground">
                {user?.name || "Student"}
              </span>
            </div>
            <Separator orientation="vertical" className="h-5" />
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              loading={loggingOut}
              className="text-muted-foreground hover:text-foreground"
            >
              {!loggingOut && <LogOut className="h-4 w-4" aria-hidden="true" />}
              {loggingOut ? "Signing out..." : "Sign out"}
            </Button>
          </div>

          {/* Mobile menu toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="student-mobile-menu"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </Button>
        </div>

        {/* Mobile dropdown navigation */}
        {mobileOpen && (
          <div
            id="student-mobile-menu"
            className="border-t border-border bg-surface px-4 py-3 md:hidden"
          >
            <nav aria-label="Student mobile navigation" className="space-y-1">
              {STUDENT_NAV_ITEMS.map(({ to, label, icon: Icon, end, planned }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "bg-primary-subtle text-primary"
                        : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
                    )
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                  {planned && (
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                      Soon
                    </Badge>
                  )}
                </NavLink>
              ))}
            </nav>

            <Separator className="my-3" />

            <div className="flex items-center justify-between gap-3 px-1">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {user?.name || "Student"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {user?.email || ""}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                loading={loggingOut}
                className="shrink-0"
              >
                {!loggingOut && <LogOut className="h-3.5 w-3.5" aria-hidden="true" />}
                {loggingOut ? "Signing out..." : "Sign out"}
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* Spacious learning-focused content container */}
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
        <Outlet />
      </main>
    </div>
  );
}
