export type UserRole = 'user' | 'admin';

export interface UserProfile {
  id: string;
  googleSub: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  role: UserRole;
}

export interface FavoriteRouteItem {
  id: string;
  userId: string;
  kind: 'line' | 'trip_ab';
  title: string;
  routeId?: string | null;
  originName?: string | null;
  originLat?: number | null;
  originLon?: number | null;
  destName?: string | null;
  destLat?: number | null;
  destLon?: number | null;
  tripSummary?: string | null;
  createdAt: string;
}
