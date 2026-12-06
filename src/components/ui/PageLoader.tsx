import { Logo } from '@/components/brand/Logo';
import { LoadingState } from './LoadingState';

interface PageLoaderProps {
  label?: string;
}

export function PageLoader({ label = 'Loading your workspace…' }: PageLoaderProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-canvas px-6">
      <Logo />
      <LoadingState label={label} className="w-full max-w-sm border-0 bg-transparent" />
    </div>
  );
}
