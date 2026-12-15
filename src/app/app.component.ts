import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from './api.service';
import { CampusEvent, CampusUser, Enrollment, EventRequest, LeaderboardItem, Profile, Weather } from './models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  currentUser?: CampusUser;
  accessMode: 'login' | 'register' | 'admin' = 'login';
  showAccess = false;
  accessPending = false;
  student = { nome: '', cognome: '', matricola: '' };
  adminKey = '';
  events: CampusEvent[] = [];
  catalogCategories: string[] = [];
  readonly eventCategories = ['Tecnologia', 'Sport', 'Carriera', 'Cultura', 'Formazione', 'Sociale', 'Altro'];
  private catalogEvents: CampusEvent[] = [];
  enrollments: Enrollment[] = [];
  leaderboard: LeaderboardItem[] = [];
  profile?: Profile;
  weatherByEvent: Record<number, Weather | undefined> = {};

  categoryFilter = '';
  cityFilter = '';
  message = '';
  messageIsError = false;
  editingEventId?: number;
  eventForm: EventRequest = this.emptyEventForm();

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    this.loadEvents();
    this.accessPending = true;
    this.api.currentUser().subscribe({
      next: user => {
        this.accessPending = false;
        this.setUser(user ?? undefined);
      },
      error: error => {
        this.accessPending = false;
        this.showError(error);
      }
    });
  }

  get isAdmin(): boolean {
    return this.currentUser?.role === 'ADMIN';
  }

  get isStudent(): boolean {
    return this.currentUser?.role === 'STUDENT';
  }

  access(): void {
    this.accessPending = true;
    const action = this.accessMode === 'admin'
      ? this.api.adminAccess(this.adminKey)
      : this.api.studentAccess(this.student, this.accessMode === 'register');
    action.subscribe({
      next: user => {
        this.accessPending = false;
        this.message = '';
        this.showAccess = false;
        this.adminKey = '';
        this.student = { nome: '', cognome: '', matricola: '' };
        this.setUser(user);
      },
      error: error => {
        this.accessPending = false;
        this.showError(error);
      }
    });
  }

  logout(): void {
    this.accessPending = true;
    this.api.logout().subscribe({
      next: () => {
        this.accessPending = false;
        this.message = '';
        this.setUser(undefined);
      },
      error: error => {
        this.accessPending = false;
        this.showError(error);
      }
    });
  }

  private setUser(user: CampusUser | undefined): void {
    this.currentUser = user;
    this.enrollments = [];
    this.leaderboard = [];
    this.profile = undefined;
    this.clearEventForm();
    if (this.isStudent) {
      this.refreshUserArea();
      this.loadLeaderboard();
    }
  }

  loadEvents(): void {
    this.api.events('', '').subscribe({
      next: events => {
        this.catalogEvents = events;
        const categories = new Map<string, string>();
        for (const event of events) {
          const label = event.category.trim();
          const key = label.toLowerCase();
          if (label && !categories.has(key)) categories.set(key, label);
        }
        this.catalogCategories = [...categories.values()].sort((a, b) => a.localeCompare(b, 'it'));
        if (!categories.has(this.categoryFilter)) this.categoryFilter = '';
        this.applyFilters();
      },
      error: error => this.showError(error)
    });
  }

  applyFilters(): void {
    const city = this.cityFilter.trim().toLowerCase();
    this.events = this.catalogEvents.filter(event =>
      (!this.categoryFilter || event.category.trim().toLowerCase() === this.categoryFilter) &&
      event.city.toLowerCase().includes(city)
    );
  }

  resetFilters(): void {
    this.categoryFilter = '';
    this.cityFilter = '';
    this.applyFilters();
  }

  enroll(event: CampusEvent): void {
    if (!this.isStudent) return;
    this.api.enroll(event.id).subscribe({
      next: () => {
        this.messageIsError = false;
        this.message = 'Iscrizione registrata (10 punti solo alla prima iscrizione a questo evento).';
        this.refreshAll();
      },
      error: error => this.showError(error)
    });
  }

  cancelEnrollment(enrollment: Enrollment): void {
    if (!this.isStudent) return;
    this.api.cancelEnrollment(enrollment.id).subscribe({
      next: () => {
        this.messageIsError = false;
        this.message = 'Iscrizione annullata.';
        this.refreshAll();
      },
      error: error => this.showError(error)
    });
  }

  showWeather(event: CampusEvent): void {
    this.api.weather(event.id).subscribe({
      next: weather => this.weatherByEvent[event.id] = weather,
      error: error => this.showError(error)
    });
  }

  editEvent(event: CampusEvent): void {
    this.editingEventId = event.id;
    this.eventForm = {
      title: event.title,
      description: event.description,
      category: event.category,
      city: event.city,
      eventDate: event.eventDate.slice(0, 16),
      capacity: event.capacity,
      active: event.active
    };
  }

  saveEvent(): void {
    if (!this.currentUser || !this.isAdmin) {
      this.messageIsError = true;
      this.message = 'Solo un amministratore può gestire gli eventi.';
      return;
    }
    const action = this.editingEventId
      ? this.api.updateEvent(this.editingEventId, this.eventForm)
      : this.api.createEvent(this.eventForm);

    action.subscribe({
      next: () => {
        this.messageIsError = false;
        this.message = this.editingEventId ? 'Evento modificato.' : 'Evento creato.';
        this.clearEventForm();
        this.loadEvents();
      },
      error: error => this.showError(error)
    });
  }

  deleteEvent(event: CampusEvent): void {
    if (!this.currentUser || !this.isAdmin) return;
    if (!confirm(`Eliminare l'evento "${event.title}"?`)) return;
    this.api.deleteEvent(event.id).subscribe({
      next: () => {
        this.messageIsError = false;
        this.message = 'Evento eliminato.';
        this.loadEvents();
      },
      error: error => this.showError(error)
    });
  }

  clearEventForm(): void {
    this.editingEventId = undefined;
    this.eventForm = this.emptyEventForm();
  }

  private refreshAll(): void {
    this.loadEvents();
    this.loadLeaderboard();
    this.refreshUserArea();
  }

  private refreshUserArea(): void {
    const user = this.currentUser;
    if (!user || !this.isStudent) return;
    this.api.enrollments().subscribe({
      next: enrollments => { if (this.currentUser === user) this.enrollments = enrollments; },
      error: error => this.showError(error)
    });
    this.api.profile().subscribe({
      next: profile => { if (this.currentUser === user) this.profile = profile; },
      error: error => this.showError(error)
    });
  }

  private loadLeaderboard(): void {
    const user = this.currentUser;
    this.api.leaderboard().subscribe({
      next: leaderboard => { if (this.currentUser === user) this.leaderboard = leaderboard; },
      error: error => this.showError(error)
    });
  }

  private emptyEventForm(): EventRequest {
    return {
      title: '',
      description: '',
      category: 'Tecnologia',
      city: 'Ferrara',
      eventDate: '2026-12-20T15:00',
      capacity: 20,
      active: true
    };
  }

  private showError(error: unknown): void {
    this.messageIsError = true;
    if (error instanceof HttpErrorResponse && error.status === 0) {
      this.message = 'Il backend non risponde. Avvialo e ricarica la pagina.';
      return;
    }
    const detail = error instanceof HttpErrorResponse ? error.error?.message : undefined;
    this.message = typeof detail === 'string' && detail.trim() ? detail : 'Operazione non riuscita.';
  }
}
