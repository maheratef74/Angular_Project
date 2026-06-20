import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../auth/services/auth.service';
import { User } from '../../../../core/models/user.model';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard-page.component.html'
})
export class DashboardPageComponent {
  private authService = inject(AuthService);

  currentUser: User | null = this.authService.getCurrentUser();
  token = localStorage.getItem('token');

  logout(): void {
    this.authService.logout();
  }
}
