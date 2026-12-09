import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';

import { getErrorMessage } from '@/lib/errors';

import { parseManualImport } from '../lib/manual-import';
import { LeetCodeJsonHelpButton } from './LeetCodeJsonHelpButton';

interface AdvancedManualImportDialogProps {
  open: boolean;
  providerId?: string;
  providerName?: string;
  onClose: () => void;
  onSubmit: (input: string) => Promise<void>;
}

interface ProviderManualCopy {
  title: string;
  alert: string;
  fieldLabel: string;
  helperText: string;
  placeholder: string;
}

const PROVIDER_COPY: Record<string, ProviderManualCopy> = {
  leetcode: {
    title: 'Manual LeetCode submission import',
    alert:
      'Paste accepted LeetCode submissions as JSON, URLs, or one problem per line. Only LeetCode problems in the Advanced DSA roadmap are matched in this tab. Nothing changes until you review and accept the imported rows (unless auto-sync is enabled).',
    fieldLabel: 'LeetCode submissions',
    helperText:
      'Accepted formats: leetcode.com/api/problems/all/ JSON, LeetCode URL, titleSlug, #number title, or a JSON array of submission objects.',
    placeholder: `critical-connections-in-a-network
#1192 Critical Connections in a Network
{ "titleSlug": "burst-balloons", "statusDisplay": "Accepted", "timestamp": 1765000000 }`,
  },
  codeforces: {
    title: 'Manual Codeforces submission import',
    alert:
      'Paste accepted Codeforces problems as URLs, compact IDs (such as 1082G or 1082/G), problem titles, or raw Codeforces user.status JSON. Only Codeforces problems in the Advanced DSA roadmap are matched.',
    fieldLabel: 'Codeforces submissions',
    helperText:
      'Accepted formats: Codeforces problem URL, 1082G / 1082/G, problem title, or JSON submission objects.',
    placeholder: `https://codeforces.com/problemset/problem/1082/G
438D The Child and Sequence
{ "contestId": 11, "index": "D", "verdict": "OK", "creationTimeSeconds": 1765000000 }`,
  },
  atcoder: {
    title: 'Manual AtCoder submission import',
    alert:
      'Paste solved AtCoder tasks as URLs, task IDs (such as abc135_f or dp_t), problem titles, or AtCoder Problems JSON. Only AtCoder problems in the Advanced DSA roadmap are matched.',
    fieldLabel: 'AtCoder submissions',
    helperText:
      'Accepted formats: AtCoder task URL, task ID (abc135_f, dp_t, abc135/f), title, or JSON array.',
    placeholder: `https://atcoder.jp/contests/abc135/tasks/abc135_f
dp_t Permutation
{ "problem_id": "abc135_f", "result": "AC", "epoch_second": 1765000000 }`,
  },
  cses: {
    title: 'Manual CSES task import',
    alert:
      'CSES is manual-only because CSES has no public user submissions API. Paste solved CSES task URLs, task IDs, problem titles, JSON, or the HTML source of your logged-in cses.fi/problemset/ page (only tasks marked full score are extracted). Nothing changes until you review and accept matches.',
    fieldLabel: 'Solved CSES tasks or problemset HTML',
    helperText:
      'Accepted formats: CSES task URL, numeric task ID (1694), #id title, problem title, JSON, or saved CSES problemset HTML.',
    placeholder: `https://cses.fi/problemset/task/1694
1131 Tree Diameter
Download Speed`,
  },
};

export function AdvancedManualImportDialog({
  open,
  providerId = 'leetcode',
  providerName = 'LeetCode',
  onClose,
  onSubmit,
}: AdvancedManualImportDialogProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const copy = PROVIDER_COPY[providerId] ?? {
    title: `Manual ${providerName} submission import`,
    alert: `Paste accepted ${providerName} submissions as JSON, URLs, IDs, or one problem per line. Nothing changes until you review and accept the imported rows.`,
    fieldLabel: `${providerName} submissions`,
    helperText: 'Accepted formats: problem URL, ID, slug, title, or JSON array.',
    placeholder: PROVIDER_COPY.leetcode.placeholder,
  };

  useEffect(() => {
    if (open) {
      setValue('');
      setError(null);
      setSubmitting(false);
    }
  }, [open, providerId]);

  const preview = useMemo(() => parseManualImport(value, { providerId }), [value, providerId]);
  const canSubmit = value.trim().length > 0 && preview.submissions.length > 0;

  async function handleSubmit() {
    if (!canSubmit) {
      setError(preview.errors.join(' ') || 'Paste at least one submission.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await onSubmit(value);
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not import those submissions.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle className="flex items-center justify-between gap-2">
        <span>{copy.title}</span>
        {providerId === 'leetcode' && <LeetCodeJsonHelpButton />}
      </DialogTitle>
      <DialogContent>
        <div className="flex flex-col gap-4 pt-2">
          <Alert severity="info">{copy.alert}</Alert>

          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            fullWidth
            multiline
            minRows={8}
            label={copy.fieldLabel}
            placeholder={copy.placeholder}
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setError(null);
            }}
            slotProps={{ htmlInput: { spellCheck: false } }}
            helperText={copy.helperText}
          />

          {value.trim() && (
            <div className="space-y-1 text-xs text-muted">
              <p>
                {preview.submissions.length}{' '}
                {preview.submissions.length === 1 ? 'submission' : 'submissions'} ready to review.
              </p>
              {preview.errors.slice(0, 3).map((message) => (
                <p key={message} className="text-warning">
                  {message}
                </p>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={submitting} color="inherit">
          Cancel
        </Button>
        <Button
          onClick={() => void handleSubmit()}
          disabled={submitting || !canSubmit}
          variant="contained"
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          Import for review
        </Button>
      </DialogActions>
    </Dialog>
  );
}
