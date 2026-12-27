import type { ComponentProps } from 'react';
import { CopilotTab } from '../../features/copilot/CopilotTab.tsx';
import { useController } from '../ControllerContext.ts';

type CopilotProps = Pick<ComponentProps<typeof CopilotTab>, 'onNavigateToTab' | 'compact'>;

export function AppCopilot({ onNavigateToTab, compact }: CopilotProps) {
  const {
    community: { pois, user },
    businesses: { businessSearchResults, handleSearchBusinesses },
    copilot: {
      handleExecutePlanRoute, handleExecuteNearby, handleExecuteHighlightLine,
      handleExecuteGeofence, handleExecuteExplorePlaces,
    },
  } = useController();

  return (
    <CopilotTab
      key={user?.id ?? 'guest'}
      pois={pois}
      onExecutePlanRoute={handleExecutePlanRoute}
      onExecuteNearby={handleExecuteNearby}
      onExecuteHighlightLine={handleExecuteHighlightLine}
      onExecuteGeofence={handleExecuteGeofence}
      onExecuteExplorePlaces={handleExecuteExplorePlaces}
      onExecuteBusinessSearch={handleSearchBusinesses}
      businessSearchResults={businessSearchResults}
      onNavigateToTab={onNavigateToTab}
      compact={compact}
    />
  );
}
