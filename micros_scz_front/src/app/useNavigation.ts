import { useState } from 'react';
import type { Coordinates } from '../domain/geo.ts';
import type { FeedbackTargetType } from '../domain/reports.ts';
import type { TripOption } from '../domain/transit.ts';
import type { AppTab, DrawerHeight } from '../shared/navigation.ts';

export function useNavigation() {
  const [activeTab, setActiveTab] = useState<AppTab>('copilot');
  const [mobileDrawerHeight, setMobileDrawerHeight] = useState<DrawerHeight>('half');
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [locationCard, setLocationCard] = useState<{
    coords: Coordinates;
  } | null>(null);

  // 3D Navigation Map Animation state
  const [selectedAnimationTrip, setSelectedAnimationTrip] = useState<TripOption | null>(null);

  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState<boolean>(false);
  const [feedbackDefaultTarget, setFeedbackDefaultTarget] = useState<{
    type: FeedbackTargetType;
    ref: string;
  }>({ type: 'app', ref: '' });

  const handleOpenFeedback = (type: FeedbackTargetType = 'app', ref = '') => {
    setFeedbackDefaultTarget({ type, ref });
    setIsFeedbackModalOpen(true);
  };

  return {
    activeTab, setActiveTab, mobileDrawerHeight, setMobileDrawerHeight, isSidebarCollapsed,
    setIsSidebarCollapsed, isHelpOpen, setIsHelpOpen, selectedAnimationTrip,
    setSelectedAnimationTrip, isFeedbackModalOpen, setIsFeedbackModalOpen, feedbackDefaultTarget,
    handleOpenFeedback, locationCard, setLocationCard,
  };
}
