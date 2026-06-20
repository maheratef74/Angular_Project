import { Component, HostListener, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../services/order.service';
import { Order, OrderItem } from '../../../../core/models/order.model';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-orders.component.html'
})
export class AdminOrdersComponent implements OnInit {
  private orderService = inject(OrderService);

  orders: Order[] = [];
  filteredOrders: Order[] = [];
  searchTerm = '';
  selectedStatus = '';
  selectedPayment = '';

  selectedOrder: Order | null = null;
  showDetailModal = false;
  loading = false;
  errorMessage = '';
  updating = false;

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.loading = true;
    this.errorMessage = '';
    this.orderService.getAll().subscribe({
      next: orders => {
        this.orders = orders;
        this.applyFilters();
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Could not load orders. Make sure JSON Server is running.';
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    let result = [...this.orders];
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      result = result.filter(o =>
        o.customerName.toLowerCase().includes(term) ||
        o.customerEmail.toLowerCase().includes(term) ||
        o.id?.toString().includes(term)
      );
    }
    if (this.selectedStatus) {
      result = result.filter(o => o.status === this.selectedStatus);
    }
    if (this.selectedPayment) {
      result = result.filter(o => o.paymentStatus === this.selectedPayment);
    }
    this.filteredOrders = result;
  }

  getStatusBadgeClass(status: string): string {
    const map: Record<string, string> = {
      pending: 'bg-warning-subtle text-warning',
      processing: 'bg-info-subtle text-info',
      shipped: 'bg-primary-subtle text-primary',
      delivered: 'bg-success-subtle text-success',
      cancelled: 'bg-danger-subtle text-danger'
    };
    return map[status] || 'bg-secondary-subtle text-secondary';
  }

  getPaymentBadgeClass(payment: string): string {
    const map: Record<string, string> = {
      paid: 'bg-success-subtle text-success',
      unpaid: 'bg-danger-subtle text-danger',
      refunded: 'bg-secondary-subtle text-secondary'
    };
    return map[payment] || 'bg-secondary-subtle text-secondary';
  }

  getStatusIcon(status: string): string {
    const map: Record<string, string> = {
      pending: 'bi-clock',
      processing: 'bi-arrow-repeat',
      shipped: 'bi-truck',
      delivered: 'bi-check-circle',
      cancelled: 'bi-x-circle'
    };
    return map[status] || 'bi-question-circle';
  }

  viewDetails(order: Order): void {
    this.selectedOrder = order;
    this.showDetailModal = true;
  }

  closeDetails(): void {
    this.showDetailModal = false;
    this.selectedOrder = null;
  }

  updateStatus(order: Order, newStatus: string): void {
    const previousStatus = order.status;
    const status = newStatus as Order['status'];
    this.updating = true;
    this.errorMessage = '';

    this.orderService.update(order.id!, { status }).subscribe({
      next: updated => {
        this.replaceOrder(updated);
        this.updating = false;
      },
      error: () => {
        const selectedOrder = this.selectedOrder;
        if (selectedOrder && selectedOrder.id === order.id) {
          this.selectedOrder = { ...selectedOrder, status: previousStatus };
        }
        this.errorMessage = 'Could not update the order status.';
        this.updating = false;
      }
    });
  }

  updatePaymentStatus(order: Order, newPayment: string): void {
    const previousPayment = order.paymentStatus;
    const paymentStatus = newPayment as Order['paymentStatus'];
    this.updating = true;
    this.errorMessage = '';

    this.orderService.update(order.id!, { paymentStatus }).subscribe({
      next: updated => {
        this.replaceOrder(updated);
        this.updating = false;
      },
      error: () => {
        const selectedOrder = this.selectedOrder;
        if (selectedOrder && selectedOrder.id === order.id) {
          this.selectedOrder = { ...selectedOrder, paymentStatus: previousPayment };
        }
        this.errorMessage = 'Could not update the payment status.';
        this.updating = false;
      }
    });
  }

  getOrderTotal(items: OrderItem[]): number {
    return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  }

  private replaceOrder(updated: Order): void {
    this.orders = this.orders.map(order => order.id === updated.id ? updated : order);
    if (this.selectedOrder?.id === updated.id) {
      this.selectedOrder = updated;
    }
    this.applyFilters();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.showDetailModal) {
      this.closeDetails();
    }
  }
}
