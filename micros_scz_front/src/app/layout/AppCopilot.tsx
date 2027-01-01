import type { ComponentProps } from 'react';
import { CopilotTab } from '../../features/copilot/CopilotTab.tsx';
import { useController } from '../ControllerContext.ts';

type CopilotProps = Pick<ComponentProps<typeof CopilotTab>, 'onNavigateToTab' | 'compact'>;

export function AppCopilot({ onNavigateToTab, compact }: CopilotProps) {
  const {
    community: { pois, user },
    businesses: { handleSearchBusinesses },
    ui: { setActiveTab, setMobileDrawerHeight },
    copilot: {
      handleExecutePlanRoute, handleExecuteNearby, handleExecuteHighlightLine,
      handleExecuteGeofence, handleExecuteExplorePlaces,
    },
  } = useController();

  const handleSearchAndShowResults = (query: string) => {
    setActiveTab('copilot');
    setMobileDrawerHeight('half');
    void handleSearchBusinesses(query);
  };

  return (
    <CopilotTab
      key={user?.id ?? 'guest'}
      pois={pois}
      onExecutePlanRoute={handleExecutePlanRoute}
      onExecuteNearby={handleExecuteNearby}
      onExecuteHighlightLine={handleExecuteHighlightLine}
      onExecuteGeofence={handleExecuteGeofence}
      onExecuteExplorePlaces={handleExecuteExplorePlaces}
      onExecuteBusinessSearch={handleSearchAndShowResults}
      onNavigateToTab={onNavigateToTab}
      compact={compact}
    />
  );
}
