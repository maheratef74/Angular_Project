import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../features/auth/services/auth.service';
import { CartService } from '../../features/cart/services/cart.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './main-layout.component.html'
})
export class MainLayoutComponent {
  private authService = inject(AuthService);
  private cartService = inject(CartService);

  currentUser = this.authService.currentUser;

  get isAdmin(): boolean {
    return this.currentUser()?.role === 'admin';
  // Cart badge count
  get cartItemCount(): number {
    return this.cartService.totalItems();
  }

  logout(): void {
    this.authService.logout();
  }
}
