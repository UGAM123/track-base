import { useState } from 'react';
import { Alert, Button, Chip, CircularProgress, TextField } from '@mui/material';
import { CheckCircleRounded, LinkRounded, SearchRounded } from '@mui/icons-material';

import { SectionCard } from '@/components/ui/SectionCard';
import { getErrorMessage } from '@/lib/errors';

import {
  fetchCodeforcesProblems,
  getProviderAdapter,
  parseProviderReference,
  providerAdapters,
} from '../integrations';

import type { ProviderProblem, ProviderReference } from '../integrations';

export function AdvancedProviderPanel() {
  const [referenceInput, setReferenceInput] = useState('');
  const [reference, setReference] = useState<ProviderReference | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lookupStatus, setLookupStatus] = useState<'idle' | 'loading' | 'ready'>('idle');
  const [lookupProblem, setLookupProblem] = useState<ProviderProblem | null>(null);

  function resetResolution() {
    setReference(null);
    setError(null);
    setLookupStatus('idle');
    setLookupProblem(null);
  }

  function handleResolve() {
    setError(null);
    setLookupStatus('idle');
    setLookupProblem(null);
    const parsed = parseProviderReference(referenceInput);

    if (!parsed) {
      setReference(null);
      setError(
        'Could not recognize that reference. Paste a LeetCode, CSES, Codeforces, or AtCoder URL, or a compact id such as 1082G or abc135_f.',
      );
      return;
    }

    setReference(parsed);
  }

  async function handleCodeforcesLookup() {
    if (!reference || reference.providerId !== 'codeforces') {
      return;
    }

    setLookupStatus('loading');
    setError(null);

    try {
      const problems = await fetchCodeforcesProblems();
      const match = problems.find((problem) => problem.externalId === reference.externalId);

      if (!match) {
        setLookupStatus('idle');
        setError(`The Codeforces API has no problem with id ${reference.externalId}.`);
        return;
      }

      setLookupProblem(match);
      setLookupStatus('ready');
    } catch (lookupError) {
      setLookupStatus('idle');
      setError(
        getErrorMessage(
          lookupError,
          'Could not reach the Codeforces API. Manual tracking still works offline.',
        ),
      );
    }
  }

  return (
    <SectionCard
      title="Provider references"
      description="Optional, link-first integrations. The module is fully usable offline and never stores credentials."
    >
      <div className="flex flex-col gap-5">
        <div className="grid gap-3 sm:grid-cols-2">
          {providerAdapters.map((provider) => (
            <div key={provider.id} className="rounded-xl border border-line bg-elevated/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink">{provider.name}</h3>
                <Chip
                  size="small"
                  variant="outlined"
                  label={provider.capabilities.supportsAutomaticLookup ? 'API lookup' : 'Manual'}
                  sx={{ height: 22, fontSize: '0.6875rem' }}
                />
              </div>
              <p className="mt-2 text-xs leading-5 text-muted">{provider.capabilities.notes}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {provider.capabilities.supportsLinks && (
                  <Chip size="small" variant="outlined" label="Links" sx={{ height: 20 }} />
                )}
                <Chip size="small" variant="outlined" label="Manual entry" sx={{ height: 20 }} />
                {provider.capabilities.supportsAutomaticLookup && (
                  <Chip
                    size="small"
                    color="success"
                    variant="outlined"
                    icon={<CheckCircleRounded />}
                    label="Public API"
                    sx={{ height: 20 }}
                  />
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-line bg-elevated/30 p-4">
          <p className="text-sm font-medium text-ink">Resolve a problem reference</p>
          <p className="mt-1 text-xs leading-5 text-muted">
            Paste a URL or id to confirm which provider it belongs to and open the public problem
            page. Resolution happens locally in your browser.
          </p>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start">
            <TextField
              fullWidth
              size="small"
              label="Problem URL or id"
              placeholder="https://codeforces.com/problemset/problem/1082/G"
              value={referenceInput}
              onChange={(event) => {
                setReferenceInput(event.target.value);
                resetResolution();
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  handleResolve();
                }
              }}
            />
            <Button
              variant="contained"
              size="small"
              startIcon={<SearchRounded fontSize="small" />}
              onClick={handleResolve}
              disabled={referenceInput.trim() === ''}
              sx={{ flexShrink: 0 }}
            >
              Resolve
            </Button>
          </div>

          {error && (
            <Alert severity="warning" sx={{ mt: 3 }}>
              {error}
            </Alert>
          )}

          {reference && (
            <div className="mt-3 rounded-xl border border-brand/25 bg-brand/5 p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-subtle">
                {getProviderAdapter(reference.providerId)?.name ?? reference.providerId}
              </p>
              <p className="mt-1 font-mono text-sm text-ink">{reference.externalId}</p>
              {reference.url && (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<LinkRounded fontSize="small" />}
                  component="a"
                  href={reference.url}
                  target="_blank"
                  rel="noreferrer"
                  sx={{ mt: 2 }}
                >
                  Open problem page
                </Button>
              )}

              {reference.providerId === 'codeforces' && (
                <div className="mt-3 border-t border-line pt-3">
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={
                      lookupStatus === 'loading' ? (
                        <CircularProgress size={14} color="inherit" />
                      ) : (
                        <SearchRounded fontSize="small" />
                      )
                    }
                    onClick={() => void handleCodeforcesLookup()}
                    disabled={lookupStatus === 'loading'}
                  >
                    Check Codeforces metadata
                  </Button>

                  {lookupProblem && (
                    <div className="mt-3 rounded-lg border border-line bg-surface p-3">
                      <p className="text-sm font-medium text-ink">{lookupProblem.title}</p>
                      <p className="mt-1 text-xs text-muted">
                        {lookupProblem.rating ? `Rating ${lookupProblem.rating}` : 'Unrated'}
                        {lookupProblem.tags && lookupProblem.tags.length > 0
                          ? ` · ${lookupProblem.tags.join(', ')}`
                          : ''}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <p className="text-xs leading-5 text-muted">
          Problem-metadata lookup is best-effort and read-only. Codeforces exposes an official
          public problemset API; LeetCode and AtCoder support optional public username sync in the
          integrations panel above, while CSES stays manual-only. No passwords, cookies, or tokens
          are ever requested.
        </p>
      </div>
    </SectionCard>
  );
}
