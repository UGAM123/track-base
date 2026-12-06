import { Alert, Snackbar } from '@mui/material';

import { useToastStore } from './toast-store';

export function ToastViewport() {
  const toast = useToastStore((state) => state.toast);
  const clear = useToastStore((state) => state.clear);

  if (!toast) {
    return null;
  }

  return (
    <Snackbar
      key={toast.id}
      open
      autoHideDuration={4500}
      onClose={clear}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    >
      <Alert severity={toast.severity} variant="filled" onClose={clear} sx={{ width: '100%' }}>
        {toast.message}
      </Alert>
    </Snackbar>
  );
}
