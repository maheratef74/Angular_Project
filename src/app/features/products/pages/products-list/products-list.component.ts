import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductService, ProductFilters } from '../../services/product.service';
import { CartService } from '../../../cart/services/cart.service';
import { Product } from '../../../../core/models/product.model';

@Component({
  selector: 'app-products-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './products-list.component.html',
  styleUrl: './products-list.component.css'
})
export class ProductsListComponent implements OnInit {
  private productService = inject(ProductService);
  private cartService = inject(CartService);

  // State signals
  allProducts = signal<Product[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');

  // Filter state
  searchQuery = '';
  selectedCategory = '';
  selectedSort: ProductFilters['sortBy'] = 'newest';
  minPrice: number | null = null;
  maxPrice: number | null = null;
  showInStockOnly = false;

  // Pagination
  currentPage = signal(1);
  itemsPerPage = 8;

  // Categories computed from loaded products
  categories = computed(() => {
    const cats = [...new Set(this.allProducts().map(p => p.category))];
    return cats.sort();
  });

  // Filtered + sorted products (client-side filtering for price range and stock)
  filteredProducts = computed(() => {
    let products = this.allProducts();

    // Price range filter (client side since JSON Server doesn't support range well)
    if (this.minPrice !== null && this.minPrice > 0) {
      products = products.filter(p => p.price >= this.minPrice!);
    }
    if (this.maxPrice !== null && this.maxPrice > 0) {
      products = products.filter(p => p.price <= this.maxPrice!);
    }

    // In-stock filter
    if (this.showInStockOnly) {
      products = products.filter(p => p.stock > 0);
    }

    return products;
  });

  // Paginated products
  paginatedProducts = computed(() => {
    const filtered = this.filteredProducts();
    const start = (this.currentPage() - 1) * this.itemsPerPage;
    return filtered.slice(start, start + this.itemsPerPage);
  });

  totalPages = computed(() => Math.ceil(this.filteredProducts().length / this.itemsPerPage));

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    const filters: ProductFilters = {};
    if (this.searchQuery.trim()) filters.search = this.searchQuery.trim();
    if (this.selectedCategory) filters.category = this.selectedCategory;
    if (this.selectedSort) filters.sortBy = this.selectedSort;

    this.productService.getProducts(filters).subscribe({
      next: (products) => {
        this.allProducts.set(products);
        this.isLoading.set(false);
        this.currentPage.set(1);
      },
      error: (err) => {
        this.errorMessage.set('Failed to load products. Please try again.');
        this.isLoading.set(false);
      }
    });
  }

  onSearch(): void {
    this.loadProducts();
  }

  onFilterChange(): void {
    this.currentPage.set(1);
    this.loadProducts();
  }

  onPriceFilterChange(): void {
    // Price filtering is client-side, just reset page
    this.currentPage.set(1);
    // Trigger recomputation by touching allProducts
    this.allProducts.set([...this.allProducts()]);
  }

  onStockFilterChange(): void {
    this.currentPage.set(1);
    this.allProducts.set([...this.allProducts()]);
  }

  clearFilters(): void {
    this.searchQuery = '';
    this.selectedCategory = '';
    this.selectedSort = 'newest';
    this.minPrice = null;
    this.maxPrice = null;
    this.showInStockOnly = false;
    this.loadProducts();
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  addToCart(product: Product, event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    this.cartService.addToCart(product);
  }

  isInCart(productId: string): boolean {
    return this.cartService.isInCart(productId);
  }

  getStarArray(rating: number): number[] {
    return Array(5).fill(0).map((_, i) => i < Math.round(rating) ? 1 : 0);
  }

  get cartItemCount(): number {
    return this.cartService.totalItems();
  }
}
