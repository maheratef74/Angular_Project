import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../auth/services/auth.service';
import { User } from '../../../../core/models/user.model';
import { ProductService } from '../../../admin/services/product.service';
import { CategoryService } from '../../../admin/services/category.service';
import { OrderService } from '../../../admin/services/order.service';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard-page.component.html',
  styleUrl: './dashboard-page.component.css'
})
export class DashboardPageComponent implements OnInit {
  private authService = inject(AuthService);
  private productService = inject(ProductService);
  private categoryService = inject(CategoryService);
  private orderService = inject(OrderService);

  currentUser: User | null = this.authService.getCurrentUser();
  stats = {
    products: 0,
    categories: 0,
    orders: 0,
    pendingOrders: 0,
    revenue: 0,
    lowStock: 0
  };
  loadingStats = false;

  get isAdmin(): boolean {
    return this.currentUser?.role === 'admin';
  }

  ngOnInit(): void {
    if (!this.isAdmin) return;

    this.loadingStats = true;
    forkJoin({
      products: this.productService.getAll(),
      categories: this.categoryService.getAll(),
      orders: this.orderService.getAll()
    }).subscribe({
      next: ({ products, categories, orders }) => {
        this.stats = {
          products: products.length,
          categories: categories.length,
          orders: orders.length,
          pendingOrders: orders.filter(order => order.status === 'pending').length,
          revenue: orders
            .filter(order => order.paymentStatus === 'paid')
            .reduce((total, order) => total + order.total, 0),
          lowStock: products.filter(product => product.stock > 0 && product.stock <= 10).length
        };
        this.loadingStats = false;
      },
      error: () => this.loadingStats = false
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
