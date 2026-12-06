import { SearchOffRounded } from '@mui/icons-material';
import { Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import { EmptyState } from '@/components/ui/EmptyState';
import { SurfaceCard } from '@/components/ui/SurfaceCard';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <SurfaceCard>
      <EmptyState
        icon={<SearchOffRounded fontSize="small" />}
        title="Page not found"
        description="The page you are looking for does not exist or may have moved."
        action={
          <Button variant="contained" onClick={() => navigate('/')}>
            Back to dashboard
          </Button>
        }
      />
    </SurfaceCard>
  );
}
