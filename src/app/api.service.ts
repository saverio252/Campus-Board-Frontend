import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CampusEvent, CampusUser, Enrollment, EventRequest, LeaderboardItem, Profile, Weather } from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = 'http://localhost:8080/api';

  constructor(private readonly http: HttpClient) {}

  private readonly session = { withCredentials: true };

  currentUser(): Observable<CampusUser | null> {
    return this.http.get<CampusUser | null>(`${this.baseUrl}/session`, this.session);
  }

  studentAccess(input: { nome: string; cognome: string; matricola: string }, register: boolean): Observable<CampusUser> {
    const path = register ? 'students' : 'students/login';
    return this.http.post<CampusUser>(`${this.baseUrl}/session/${path}`, input, this.session);
  }

  adminAccess(key: string): Observable<CampusUser> {
    return this.http.post<CampusUser>(`${this.baseUrl}/session/admin`, { key }, this.session);
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/session/logout`, {}, this.session);
  }

  events(category: string, city: string): Observable<CampusEvent[]> {
    let params = new HttpParams();
    if (category.trim()) params = params.set('category', category.trim());
    if (city.trim()) params = params.set('city', city.trim());
    return this.http.get<CampusEvent[]>(`${this.baseUrl}/events`, { params });
  }

  createEvent(event: EventRequest): Observable<CampusEvent> {
    return this.http.post<CampusEvent>(`${this.baseUrl}/events`, event, this.session);
  }

  updateEvent(id: number, event: EventRequest): Observable<CampusEvent> {
    return this.http.put<CampusEvent>(`${this.baseUrl}/events/${id}`, event, this.session);
  }

  deleteEvent(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/events/${id}`, this.session);
  }

  enroll(eventId: number): Observable<Enrollment> {
    return this.http.post<Enrollment>(`${this.baseUrl}/enrollments`, { eventId }, this.session);
  }

  enrollments(): Observable<Enrollment[]> {
    return this.http.get<Enrollment[]>(`${this.baseUrl}/enrollments`, this.session);
  }

  cancelEnrollment(id: number): Observable<Enrollment> {
    return this.http.patch<Enrollment>(`${this.baseUrl}/enrollments/${id}/cancel`, {}, this.session);
  }

  profile(): Observable<Profile> {
    return this.http.get<Profile>(`${this.baseUrl}/gamification/profile`, this.session);
  }

  leaderboard(): Observable<LeaderboardItem[]> {
    return this.http.get<LeaderboardItem[]>(`${this.baseUrl}/gamification/leaderboard`, this.session);
  }

  weather(eventId: number): Observable<Weather> {
    return this.http.get<Weather>(`${this.baseUrl}/events/${eventId}/weather`);
  }
}
