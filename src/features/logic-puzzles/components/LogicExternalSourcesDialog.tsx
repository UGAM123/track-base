import { OpenInNewRounded } from '@mui/icons-material';
import {
  Alert,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';

import { EXTERNAL_PUZZLE_SOURCES } from '../constants';

interface LogicExternalSourcesDialogProps {
  open: boolean;
  onClose: () => void;
  onAddExternalPuzzle?: () => void;
}

const apiBadgeLabel = {
  official_public_api: { label: 'Official read-only API', color: 'success' as const },
  minimal_feed_only: { label: 'Minimal index only', color: 'warning' as const },
  none: { label: 'No public API · Link manually', color: 'default' as const },
};

export function LogicExternalSourcesDialog({
  open,
  onClose,
  onAddExternalPuzzle,
}: LogicExternalSourcesDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>External Logic Puzzle Sources & Linking Guide</DialogTitle>
      <DialogContent dividers>
        <div className="space-y-4">
          <Alert severity="info">
            TrackBase works 100% standalone and never scrapes external puzzle sites or relies on
            undocumented APIs. To practice an external puzzle, open it on its source site and log a
            custom external-reference entry here to store your personal deduction and revisions.
          </Alert>

          <div className="space-y-3">
            {EXTERNAL_PUZZLE_SOURCES.map((platform) => {
              const badge = apiBadgeLabel[platform.officialApiStatus];
              return (
                <div
                  key={platform.id}
                  className="rounded-xl border border-line bg-elevated/40 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-ink">{platform.name}</h3>
                        <Chip
                          label={badge.label}
                          color={badge.color}
                          size="small"
                          variant="outlined"
                          sx={{ height: 22, fontSize: '0.6875rem' }}
                        />
                        <Chip
                          label={
                            platform.publicProblemStatements === 'full'
                              ? 'Public statements'
                              : 'Partial public access'
                          }
                          size="small"
                          variant="outlined"
                          sx={{ height: 22, fontSize: '0.6875rem' }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-muted">{platform.focus}</p>
                    </div>

                    <Button
                      size="small"
                      variant="outlined"
                      endIcon={<OpenInNewRounded fontSize="small" />}
                      component="a"
                      href={platform.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Visit
                    </Button>
                  </div>

                  <div className="grid gap-2 border-t border-line pt-2.5 text-xs sm:grid-cols-2">
                    <div>
                      <span className="font-semibold text-ink">API & Linking: </span>
                      <span className="text-muted">{platform.apiSummary}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-ink">Content Policy: </span>
                      <span className="text-muted">{platform.contentPolicySummary}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        {onAddExternalPuzzle && (
          <Button
            variant="contained"
            onClick={() => {
              onClose();
              onAddExternalPuzzle();
            }}
          >
            Add external reference puzzle
          </Button>
        )}
        <Button onClick={onClose} color="inherit">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
