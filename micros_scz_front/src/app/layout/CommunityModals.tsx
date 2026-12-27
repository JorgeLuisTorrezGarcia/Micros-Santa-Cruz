import { AuthModal } from '../../features/community/AuthModal.tsx';
import { FeedbackModal } from '../../features/reports/FeedbackModal.tsx';
import { TransportComplaintModal } from '../../features/reports/TransportComplaintModal.tsx';
import { ModerationModal } from '../../features/moderation/ModerationModal.tsx';
import { AddPlaceModal } from '../../features/community/AddPlaceModal.tsx';
import { useController } from '../ControllerContext.ts';

export function CommunityModals() {
  const {
    ui: { isFeedbackModalOpen, setIsFeedbackModalOpen, feedbackDefaultTarget },
    network: { routes },
    picking: {
      isTransportComplaintModalOpen, setIsTransportComplaintModalOpen, transportComplaintCoords,
      transportComplaintLocationAccuracy, transportComplaintResetToken,
      handleStartPickComplaintCoords, handleSetTransportComplaintLocation, isAddPlaceModalOpen,
      setIsAddPlaceModalOpen, setIsPickingPlaceCoords, pickedPlaceCoords,
    },
    community: {
      allCategories, dbConfigured, user, setUser, isAuthModalOpen, setIsAuthModalOpen,
      isModerationOpen, setIsModerationOpen, handleSignOut, refreshCommunityData,
    },
    showToast,
  } = useController();

  const complaintLineOptions = Array.from(
    new Map(
      routes.map((route) => [
        route.label.trim(),
        { id: route.id, label: route.label.trim() },
      ])
    ).values()
  ).sort((first, second) => first.label.localeCompare(second.label, 'es'));

  return (
    <>
      {/* Google Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        user={user}
        dbConfigured={dbConfigured}
        onAuthSuccess={(signedInUser) => {
          setUser(signedInUser);
          refreshCommunityData();
          showToast(`Bienvenido, ${signedInUser.displayName}`);
        }}
        onSignOut={handleSignOut}
        onOpenModeration={() => setIsModerationOpen(true)}
      />

      {/* Add Community/Private Place Modal */}
      <AddPlaceModal
        isOpen={isAddPlaceModalOpen}
        onClose={() => setIsAddPlaceModalOpen(false)}
        user={user}
        categories={allCategories}
        pickedCoords={pickedPlaceCoords}
        onStartPickFromMap={() => {
          setIsAddPlaceModalOpen(false);
          setIsPickingPlaceCoords(true);
        }}
        onOpenAuth={() => {
          setIsAddPlaceModalOpen(false);
          setIsAuthModalOpen(true);
        }}
        onCreated={refreshCommunityData}
        onToast={showToast}
      />

      {/* Community Feedback Modal */}
      {isFeedbackModalOpen && (
        <FeedbackModal
          key={JSON.stringify([feedbackDefaultTarget.type, feedbackDefaultTarget.ref])}
          onClose={() => setIsFeedbackModalOpen(false)}
          defaultTargetType={feedbackDefaultTarget.type}
          defaultTargetRef={feedbackDefaultTarget.ref}
          onToast={showToast}
        />
      )}

      <TransportComplaintModal
        isOpen={isTransportComplaintModalOpen}
        key={transportComplaintResetToken}
        lineOptions={complaintLineOptions}
        location={transportComplaintCoords}
        locationAccuracyMeters={transportComplaintLocationAccuracy}
        onLocationChange={handleSetTransportComplaintLocation}
        onStartPickLocation={handleStartPickComplaintCoords}
        onClose={() => setIsTransportComplaintModalOpen(false)}
      />

      {/* Admin Moderation Modal */}
      {user?.role === 'admin' && isModerationOpen && (
        <ModerationModal
          key={user.id}
          isOpen={isModerationOpen}
          onClose={() => setIsModerationOpen(false)}
          onChanged={refreshCommunityData}
          onToast={showToast}
        />
      )}
    </>
  );
}
