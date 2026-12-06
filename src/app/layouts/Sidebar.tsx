import { NavLink } from 'react-router-dom';

import { Logo } from '@/components/brand/Logo';
import { primaryNavItems } from '@/app/config/navigation';
import { cn } from '@/lib/format';

interface SidebarProps {
  onNavigate?: () => void;
  showLogo?: boolean;
}

export function Sidebar({ onNavigate, showLogo = true }: SidebarProps) {
  return (
    <aside className="flex h-full w-64 flex-col border-r border-line bg-surface">
      {showLogo && (
        <div className="flex h-16 items-center border-b border-line px-5">
          <Logo />
        </div>
      )}

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Primary navigation">
        <p className="px-3 pb-2 pt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-subtle">
          Workspace
        </p>

        {primaryNavItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'border-brand/25 bg-brand/10 text-ink'
                    : 'border-transparent text-muted hover:bg-elevated hover:text-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    fontSize="small"
                    className={
                      isActive ? 'text-brand-strong' : 'text-subtle group-hover:text-muted'
                    }
                  />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-line p-3">
        <div className="rounded-xl border border-line bg-elevated/60 p-3.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-subtle">
            Modular by design
          </p>
          <p className="mt-1.5 text-xs leading-5 text-muted">
            Focused tracker modules share one workspace, account, and design system.
          </p>
        </div>
        <p className="px-1 pt-3 text-[10px] font-medium uppercase tracking-[0.14em] text-subtle">
          TrackBase · Foundation v0.1
        </p>
      </div>
    </aside>
  );
}
