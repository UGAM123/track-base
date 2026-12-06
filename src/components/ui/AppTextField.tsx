import { TextField } from '@mui/material';

import type { TextFieldProps } from '@mui/material/TextField';

export function AppTextField(props: TextFieldProps) {
  return <TextField fullWidth size="small" {...props} />;
}
