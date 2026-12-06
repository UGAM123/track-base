import { ArrowForwardRounded, SettingsSuggestRounded } from '@mui/icons-material';
import { Button } from '@mui/material';

import { Logo } from '@/components/brand/Logo';
import { SurfaceCard } from '@/components/ui/SurfaceCard';

const envSnippet = `VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key`;

export function SetupRequiredPage() {
  return (
    <div className="auth-glow flex min-h-screen items-center justify-center bg-canvas px-5 py-10">
      <div className="w-full max-w-2xl space-y-6">
        <Logo />

        <SurfaceCard className="p-6 sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand-strong">
            <SettingsSuggestRounded />
          </div>

          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-ink">
            Connect your Supabase project
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            TrackBase is ready, but it needs a public Supabase URL and anon key. Create a Supabase
            project, apply the migrations in <code>supabase/migrations</code>, then add the two
            public environment variables.
          </p>

          <ol className="mt-6 space-y-4 text-sm leading-6 text-muted">
            <li>
              <span className="font-semibold text-ink">1. Create the file</span>
              <p>
                Copy <code>.env.example</code> to <code>.env.local</code> in the project root.
              </p>
            </li>
            <li>
              <span className="font-semibold text-ink">2. Add public credentials</span>
              <pre className="mt-2 overflow-x-auto rounded-xl border border-line bg-elevated p-3.5 text-xs leading-5 text-ink">
                <code>{envSnippet}</code>
              </pre>
            </li>
            <li>
              <span className="font-semibold text-ink">3. Restart the dev server</span>
              <p>Vite reads environment variables at startup.</p>
            </li>
          </ol>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              variant="contained"
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noreferrer"
              endIcon={<ArrowForwardRounded fontSize="small" />}
            >
              Open Supabase
            </Button>
            <Button
              variant="outlined"
              href="https://supabase.com/docs/guides/database/migrations"
              target="_blank"
              rel="noreferrer"
            >
              Migration guide
            </Button>
          </div>
        </SurfaceCard>

        <p className="text-center text-[11px] leading-5 text-subtle">
          Only the anon key belongs in the browser. Never expose the service-role key.
        </p>
      </div>
    </div>
  );
}
