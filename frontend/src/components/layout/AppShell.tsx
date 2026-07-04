"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Activity, Compass, Home, Zap } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const navItems = [
  { href: "/", label: "Dashboard", icon: Home },
  { href: "/explorer", label: "Architecture Explorer", icon: Compass },
  { href: "/challenges", label: "Challenge Mode", icon: Zap },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLab = pathname.startsWith("/labs/");

  return (
    <div className="min-h-screen bg-background">
      {!isLab && (
        <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent">
                <Activity className="h-4 w-4 text-white" />
              </div>
              <span className="font-semibold tracking-tight">Reliability Playground</span>
            </Link>

            <div className="flex items-center gap-2">
              <nav className="flex items-center gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
                        active
                          ? "bg-accent-muted text-accent"
                          : "text-muted-foreground hover:text-foreground hover:bg-card-hover"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
              <ThemeToggle />
            </div>
          </div>
        </header>
      )}
      <main>{children}</main>
    </div>
  );
}
