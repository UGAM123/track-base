import { useMemo } from 'react';
import { Button } from '@mui/material';
import { ArrowForwardRounded, ShieldOutlined } from '@mui/icons-material';
import { Link } from 'react-router-dom';

import { PageHeader } from '@/components/layout/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';

import { AdvancedProviderPanel } from '../components/AdvancedProviderPanel';
import { AdvancedRevisionSettingsForm } from '../components/AdvancedRevisionSettingsForm';
import { ADVANCED_DSA_TRACKER_NAME, ADVANCED_ROUTES } from '../constants';
import { AdvancedIntegrationsPanel } from '../integrations/components/AdvancedIntegrationsPanel';
import { collectCategories, flattenRoadmapProblems } from '../lib/progress';
import { useAdvancedDsaStore } from '../store';

export function AdvancedSettingsPage() {
  const roadmap = useAdvancedDsaStore((state) => state.roadmap);
  const problems = useMemo(() => flattenRoadmapProblems(roadmap), [roadmap]);
  const categoryCount = useMemo(() => collectCategories(roadmap).length, [roadmap]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tracker settings"
        title="Settings"
        description={`Configure ${ADVANCED_DSA_TRACKER_NAME} behaviour and optional external integrations.`}
        actions={
          <Button
            component={Link}
            to={ADVANCED_ROUTES.problems}
            variant="outlined"
            size="small"
            endIcon={<ArrowForwardRounded fontSize="small" />}
          >
            Open problem library
          </Button>
        }
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <SectionCard
          title="Revision intervals"
          description="Day offsets used when a problem is solved and after each completed revision."
        >
          <AdvancedRevisionSettingsForm />
        </SectionCard>

        <SectionCard title="Tracker details" description="Read-only summary of this module.">
          <dl className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-line bg-elevated/40 p-3">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                Phases
              </dt>
              <dd className="mt-1 text-lg font-semibold text-ink">{roadmap.length}</dd>
            </div>
            <div className="rounded-xl border border-line bg-elevated/40 p-3">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                Categories
              </dt>
              <dd className="mt-1 text-lg font-semibold text-ink">{categoryCount}</dd>
            </div>
            <div className="rounded-xl border border-line bg-elevated/40 p-3">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                Problems
              </dt>
              <dd className="mt-1 text-lg font-semibold text-ink">{problems.length}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs leading-5 text-muted">
            Roadmap content is shared and read-only. Progress, attempts, revisions, settings, and
            integration imports are private to your tracker.
          </p>
        </SectionCard>
      </div>

      <AdvancedIntegrationsPanel />

      <AdvancedProviderPanel />

      <SectionCard title="Data & privacy">
        <div className="flex gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-success/10 text-success">
            <ShieldOutlined fontSize="small" />
          </div>
          <div className="space-y-2 text-xs leading-5 text-muted">
            <p>
              Every advanced tracker row is protected by Row Level Security and can only be read or
              written by the owner of this tracker. Analytics are calculated in the browser from
              your own tracker snapshot.
            </p>
            <p>
              Optional LeetCode, Codeforces, and AtCoder sync associates only a public username and
              public submission summaries — never passwords, session cookies, or access tokens — and
              keeps imports pending until you accept them unless auto-sync is enabled. CSES has no
              public submissions API and uses manual-only import. Offline workflows remain fully
              usable across every platform.
            </p>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
