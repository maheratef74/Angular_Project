import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, map, switchMap, throwError, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { User } from '../../../core/models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = `${environment.apiUrl}/users`;

  // Angular 17 Signal to track the current authenticated user reactively
  currentUser = signal<User | null>(this.getUserFromStorage());

  /**
   * Registers a new user on the JSON Server.
   * Checks if user already exists first.
   */
  register(userData: User): Observable<User> {
    return this.http.get<User[]>(`${this.apiUrl}?email=${userData.email}`).pipe(
      switchMap((users) => {
        if (users.length > 0) {
          return throwError(() => new Error('Email is already registered.'));
        }
        return this.http.post<User>(this.apiUrl, userData);
      })
    );
  }

  /**
   * Authenticates user against JSON Server and generates mock token.
   */
  login(credentials: Pick<User, 'email' | 'password'>): Observable<User> {
    return this.http.get<User[]>(`${this.apiUrl}?email=${credentials.email}`).pipe(
      switchMap((users) => {
        const user = users[0];
        if (!user || user.password !== credentials.password) {
          return throwError(() => new Error('Invalid email or password.'));
        }

        // Mock JWT generation: encode payload in base64
        const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
        const payload = btoa(
          JSON.stringify({
            sub: user.id,
            email: user.email,
            fullName: user.fullName,
            role: user.role,
            exp: Math.floor(Date.now() / 1000) + 60 * 60 // 1 hour
          })
        );
        const signature = 'mock_signature_hash_123456';
        const mockToken = `${header}.${payload}.${signature}`;

        // Save token and user details to localStorage
        localStorage.setItem('token', mockToken);
        
        // Remove password for security before storing
        const safeUser = { ...user };
        delete safeUser.password;
        
        localStorage.setItem('currentUser', JSON.stringify(safeUser));

        // Update the signal value
        this.currentUser.set(safeUser);

        return of(safeUser);
      })
    );
  }

  /**
   * Log out current user, clear localStorage and redirect to login page.
   */
  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  /**
   * Returns true if JWT token exists.
   */
  isAuthenticated(): boolean {
    return !!localStorage.getItem('token');
  }

  /**
   * Retrieves active user data from localStorage.
   */
  getCurrentUser(): User | null {
    return this.currentUser();
  }

  private getUserFromStorage(): User | null {
    const userJson = localStorage.getItem('currentUser');
    if (!userJson) return null;
    try {
      return JSON.parse(userJson);
    } catch {
      return null;
    }
  }
}
