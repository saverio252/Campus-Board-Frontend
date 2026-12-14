export interface CampusUser {
  id: number;
  name: string;
  email: string;
  role: 'STUDENT' | 'ADMIN';
  points: number;
}

export interface CampusEvent {
  id: number;
  title: string;
  description: string;
  category: string;
  city: string;
  eventDate: string;
  capacity: number;
  enrolled: number;
  remainingPlaces: number;
  active: boolean;
}

export interface EventRequest {
  title: string;
  description: string;
  category: string;
  city: string;
  eventDate: string;
  capacity: number;
  active: boolean;
}

export interface Enrollment {
  id: number;
  eventId: number;
  eventTitle: string;
  eventDate: string;
  status: 'ACTIVE' | 'CANCELLED';
}

export interface Badge {
  code: string;
  name: string;
  description: string;
}

export interface Profile {
  user: CampusUser;
  level: string;
  badges: Badge[];
}

export interface LeaderboardItem {
  position: number;
  name: string;
  points: number;
  level: string;
}

export interface Weather {
  city: string;
  description: string;
  temperature: number | null;
}
