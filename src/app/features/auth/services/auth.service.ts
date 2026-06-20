import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, switchMap, throwError, of } from 'rxjs';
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
  register(userData: Pick<User, 'fullName' | 'email' | 'password'>): Observable<User> {
    const normalizedEmail = userData.email.trim().toLowerCase();

    return this.http.get<User[]>(`${this.apiUrl}?email=${encodeURIComponent(normalizedEmail)}`).pipe(
      switchMap((users) => {
        if (users.length > 0) {
          return throwError(() => new Error('Email is already registered.'));
        }
        return this.http.post<User>(this.apiUrl, {
          ...userData,
          email: normalizedEmail,
          role: 'user'
        });
      })
    );
  }

  /**
   * Authenticates user against JSON Server and generates mock token.
   */
  login(credentials: Pick<User, 'email' | 'password'>): Observable<User> {
    const normalizedEmail = credentials.email.trim().toLowerCase();

    return this.http.get<User[]>(`${this.apiUrl}?email=${encodeURIComponent(normalizedEmail)}`).pipe(
      switchMap((users) => {
        const user = users[0];
        if (!user || user.password !== credentials.password) {
          return throwError(() => new Error('Invalid email or password.'));
        }

        // Mock JWT generation: encode payload in base64
        const header = this.encodeTokenPart({ alg: 'HS256', typ: 'JWT' });
        const payload = this.encodeTokenPart(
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
    this.clearSession();
    this.router.navigate(['/login']);
  }

  /**
   * Returns true if JWT token exists.
   */
  isAuthenticated(): boolean {
    return this.getSessionPayload() !== null;
  }

  isAdmin(): boolean {
    return this.getSessionPayload()?.role === 'admin';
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
      const user = JSON.parse(userJson) as User;
      return user.email && (user.role === 'user' || user.role === 'admin') ? user : null;
    } catch {
      return null;
    }
  }

  private getSessionPayload(): { sub?: number | string; email: string; role: User['role']; exp: number } | null {
    const token = localStorage.getItem('token');
    const user = this.getUserFromStorage();
    if (!token || !user) return null;

    try {
      const parts = token.split('.');
      if (parts.length !== 3 || parts[2] !== 'mock_signature_hash_123456') {
        this.clearSession();
        return null;
      }

      const payload = JSON.parse(decodeURIComponent(escape(atob(parts[1])))) as {
        sub?: number | string;
        email?: string;
        role?: User['role'];
        exp?: number;
      };

      const isValid =
        typeof payload.exp === 'number' &&
        payload.exp > Math.floor(Date.now() / 1000) &&
        payload.email === user.email &&
        payload.role === user.role &&
        payload.sub === user.id;

      if (!isValid) {
        this.clearSession();
        return null;
      }

      return payload as { sub?: number | string; email: string; role: User['role']; exp: number };
    } catch {
      this.clearSession();
      return null;
    }
  }

  private encodeTokenPart(value: object | string): string {
    const json = typeof value === 'string' ? value : JSON.stringify(value);
    return btoa(unescape(encodeURIComponent(json)));
  }

  private clearSession(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    this.currentUser.set(null);
  }
}
