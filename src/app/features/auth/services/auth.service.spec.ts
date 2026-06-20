import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { environment } from '../../../../environments/environment';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: { navigate: jasmine.createSpy('navigate') } }
      ]
    });

    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('always registers public users with the user role', () => {
    service.register({
      fullName: 'Test User',
      email: 'TEST@example.com',
      password: 'secret123'
    }).subscribe(user => expect(user.role).toBe('user'));

    http.expectOne(`${environment.apiUrl}/users?email=test%40example.com`).flush([]);

    const createRequest = http.expectOne(`${environment.apiUrl}/users`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body.role).toBe('user');
    expect(createRequest.request.body.email).toBe('test@example.com');
    createRequest.flush({
      id: 'user-1',
      fullName: 'Test User',
      email: 'test@example.com',
      role: 'user'
    });
  });

  it('rejects expired sessions and clears storage', () => {
    const user = {
      id: 'user-1',
      fullName: 'Test User',
      email: 'test@example.com',
      role: 'user' as const
    };
    const payload = btoa(JSON.stringify({
      sub: user.id,
      email: user.email,
      role: user.role,
      exp: Math.floor(Date.now() / 1000) - 1
    }));

    localStorage.setItem('currentUser', JSON.stringify(user));
    localStorage.setItem('token', `header.${payload}.mock_signature_hash_123456`);

    expect(service.isAuthenticated()).toBeFalse();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('currentUser')).toBeNull();
  });
});
