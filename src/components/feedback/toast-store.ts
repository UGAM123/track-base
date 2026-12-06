import { create } from 'zustand';

export type ToastSeverity = 'success' | 'error' | 'info' | 'warning';

interface ToastMessage {
  id: number;
  message: string;
  severity: ToastSeverity;
}

interface ToastState {
  toast: ToastMessage | null;
  show: (message: string, severity?: ToastSeverity) => void;
  clear: () => void;
}

let nextToastId = 1;

export const useToastStore = create<ToastState>()((set) => ({
  toast: null,
  show: (message, severity = 'info') => set({ toast: { id: nextToastId++, message, severity } }),
  clear: () => set({ toast: null }),
}));
