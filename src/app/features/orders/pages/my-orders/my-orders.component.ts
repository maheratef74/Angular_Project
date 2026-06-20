import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { OrderService } from '../../services/order.service';
import { AuthService } from '../../../auth/services/auth.service';
import { Order } from '../../../../core/models/order.model';

@Component({
  selector: 'app-my-orders',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './my-orders.component.html',
  styleUrl: './my-orders.component.css'
})
export class MyOrdersComponent implements OnInit {
  private orderService = inject(OrderService);
  private authService = inject(AuthService);

  orders = signal<Order[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');
  expandedOrderId = signal<string | null>(null);

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    const currentUser = this.authService.getCurrentUser();
    if (!currentUser || !currentUser.id) {
      this.errorMessage.set('Please log in to view your orders.');
      this.isLoading.set(false);
      return;
    }

    this.orderService.getOrdersByUserId(currentUser.id.toString()).subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Failed to load orders. Please try again.');
        this.isLoading.set(false);
      }
    });
  }

  toggleOrderDetails(orderId: string): void {
    if (this.expandedOrderId() === orderId) {
      this.expandedOrderId.set(null);
    } else {
      this.expandedOrderId.set(orderId);
    }
  }

  isExpanded(orderId: string): boolean {
    return this.expandedOrderId() === orderId;
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'pending': return 'bg-warning-subtle text-warning border-warning-subtle';
      case 'processing': return 'bg-info-subtle text-info border-info-subtle';
      case 'shipped': return 'bg-primary-subtle text-primary border-primary-subtle';
      case 'delivered': return 'bg-success-subtle text-success border-success-subtle';
      case 'cancelled': return 'bg-danger-subtle text-danger border-danger-subtle';
      default: return 'bg-secondary-subtle text-secondary';
    }
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case 'pending': return 'bi-clock';
      case 'processing': return 'bi-gear';
      case 'shipped': return 'bi-truck';
      case 'delivered': return 'bi-check-circle';
      case 'cancelled': return 'bi-x-circle';
      default: return 'bi-question-circle';
    }
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
