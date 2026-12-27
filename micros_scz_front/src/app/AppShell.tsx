import { useState } from 'react';
import { CopilotChatProvider } from '../features/copilot/CopilotChatContext.tsx';
import type { MapStyleKey } from '../shared/map/map-styles.ts';
import { ControllerContext } from './ControllerContext.ts';
import type { AppController } from './useAppController.ts';
import { AppHeader } from './layout/AppHeader.tsx';
import { AppMap } from './layout/AppMap.tsx';
import { AppOverlays } from './layout/AppOverlays.tsx';
import { AppSidebar, AppSidebarRestore } from './layout/AppSidebar.tsx';

type AppShellProps = { controller: AppController };

export function AppShell({ controller }: AppShellProps) {
  const [mapStyle, setMapStyle] = useState<MapStyleKey>('liberty');

  return (
    <ControllerContext.Provider value={controller}>
      <CopilotChatProvider>
        <div className="app-viewport relative w-screen min-h-0 overflow-hidden flex flex-col bg-slate-950 text-slate-100 font-sans">
          <AppHeader />
          <div className="relative min-h-0 flex-1 w-full overflow-hidden">
            <AppMap
              mapStyle={mapStyle}
              onMapStyleChange={setMapStyle}
            />
            <AppSidebar />
            <AppSidebarRestore />
            <AppOverlays
              mapStyle={mapStyle}
              onMapStyleChange={setMapStyle}
            />
          </div>
        </div>
      </CopilotChatProvider>
    </ControllerContext.Provider>
  );
}
