import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../../cart/services/cart.service';
import { OrderService } from '../../services/order.service';
import { AuthService } from '../../../auth/services/auth.service';
import { Order, OrderItem } from '../../../../core/models/order.model';

@Component({
  selector: 'app-checkout-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './checkout-page.component.html',
  styleUrl: './checkout-page.component.css'
})
export class CheckoutPageComponent {
  private fb = inject(FormBuilder);
  private cartService = inject(CartService);
  private orderService = inject(OrderService);
  private authService = inject(AuthService);
  private router = inject(Router);

  isLoading = false;
  errorMessage = '';
  orderSuccess = false;
  createdOrderId = '';

  checkoutForm: FormGroup = this.fb.group({
    customerName: [this.authService.getCurrentUser()?.fullName || '', [Validators.required, Validators.minLength(3)]],
    customerEmail: [this.authService.getCurrentUser()?.email || '', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s()]{7,15}$/)]],
    shippingAddress: ['', [Validators.required, Validators.minLength(10)]],
    city: ['', [Validators.required, Validators.minLength(2)]]
  });

  get cartItems() {
    return this.cartService.cartItems();
  }

  get totalItems() {
    return this.cartService.totalItems();
  }

  get totalPrice() {
    return this.cartService.totalPrice();
  }

  onSubmit(): void {
    if (this.checkoutForm.invalid) {
      this.checkoutForm.markAllAsTouched();
      return;
    }

    if (this.cartItems.length === 0) {
      this.errorMessage = 'Your cart is empty. Please add some products first.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const formData = this.checkoutForm.value;
    const currentUser = this.authService.getCurrentUser();

    const orderItems: OrderItem[] = this.cartItems.map(item => ({
      productId: item.product.id,
      productName: item.product.name,
      productImage: item.product.images[0],
      price: item.product.price,
      quantity: item.quantity,
      subtotal: item.product.price * item.quantity
    }));

    const order: Order = {
      userId: currentUser?.id?.toString() || '',
      customerName: formData.customerName,
      customerEmail: formData.customerEmail,
      shippingAddress: formData.shippingAddress,
      city: formData.city,
      phone: formData.phone,
      items: orderItems,
      totalAmount: this.totalPrice,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    this.orderService.createOrder(order).subscribe({
      next: (createdOrder) => {
        this.isLoading = false;
        this.orderSuccess = true;
        this.createdOrderId = createdOrder.id || '';
        this.cartService.clearCart();
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = 'Failed to place order. Please try again.';
      }
    });
  }

  getItemSubtotal(item: any): number {
    return item.product.price * item.quantity;
  }
}
