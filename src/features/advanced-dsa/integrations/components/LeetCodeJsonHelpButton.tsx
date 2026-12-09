import { useId, useState } from 'react';
import { InfoOutlined, OpenInNewRounded } from '@mui/icons-material';
import { Button, IconButton, Popover, Tooltip } from '@mui/material';

import type { MouseEvent } from 'react';

const LEETCODE_ALL_PROBLEMS_JSON_URL = 'https://leetcode.com/api/problems/all/';

interface LeetCodeJsonHelpButtonProps {
  onOpenManualImport?: () => void;
}

export function LeetCodeJsonHelpButton({ onOpenManualImport }: LeetCodeJsonHelpButtonProps) {
  const popoverId = useId();
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const open = Boolean(anchorEl);

  const handleOpen = (event: MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <>
      <Tooltip title="How to get your full LeetCode solved JSON">
        <IconButton
          size="small"
          aria-label="How to get your full LeetCode solved JSON"
          aria-describedby={open ? popoverId : undefined}
          onClick={handleOpen}
          className="text-muted hover:text-ink"
        >
          <InfoOutlined fontSize="small" />
        </IconButton>
      </Tooltip>

      <Popover
        id={popoverId}
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              maxWidth: 360,
              borderRadius: 3,
              border: '1px solid',
              borderColor: 'divider',
              backgroundImage: 'none',
            },
          },
        }}
      >
        <div className="space-y-3 p-4 text-xs">
          <div>
            <p className="text-sm font-semibold text-ink">
              Import full LeetCode history (beyond 20 AC)
            </p>
            <p className="mt-1 leading-5 text-muted">
              LeetCode&apos;s public API caps unauthenticated syncs to your ~20 latest accepted
              submissions. Follow these steps to import all older solves without sharing cookies:
            </p>
          </div>

          <ol className="list-decimal space-y-1.5 pl-4 leading-5 text-ink">
            <li>
              Sign in to <span className="font-medium">leetcode.com</span> in this browser.
            </li>
            <li>
              Open{' '}
              <a
                href={LEETCODE_ALL_PROBLEMS_JSON_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold text-brand-strong underline hover:opacity-90"
              >
                leetcode.com/api/problems/all/
                <OpenInNewRounded sx={{ fontSize: 12 }} />
              </a>{' '}
              in a new tab.
            </li>
            <li>
              Select all and copy the raw JSON (<code className="text-muted">Ctrl+A</code> then{' '}
              <code className="text-muted">Ctrl+C</code>, or <code className="text-muted">⌘A</code>{' '}
              / <code className="text-muted">⌘C</code>).
            </li>
            <li>
              Open <span className="font-medium">Manual import</span> and paste the JSON — TrackBase
              extracts every <code className="text-muted">&quot;status&quot;: &quot;ac&quot;</code>{' '}
              problem locally.
            </li>
          </ol>

          <div className="flex items-center justify-between gap-2 border-t border-line pt-2.5">
            <Button
              size="small"
              variant="outlined"
              endIcon={<OpenInNewRounded fontSize="small" />}
              component="a"
              href={LEETCODE_ALL_PROBLEMS_JSON_URL}
              target="_blank"
              rel="noreferrer"
            >
              Open JSON URL
            </Button>

            {onOpenManualImport ? (
              <Button
                size="small"
                variant="contained"
                onClick={() => {
                  handleClose();
                  onOpenManualImport();
                }}
              >
                Manual import
              </Button>
            ) : (
              <Button size="small" color="inherit" onClick={handleClose}>
                Got it
              </Button>
            )}
          </div>
        </div>
      </Popover>
    </>
  );
}
