import { Component, HostListener, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { CategoryService } from '../../services/category.service';
import { Product } from '../../../../core/models/product.model';
import { Category } from '../../../../core/models/category.model';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-products.component.html'
})
export class AdminProductsComponent implements OnInit {
  private productService = inject(ProductService);
  private categoryService = inject(CategoryService);

  products: Product[] = [];
  categories: Category[] = [];
  filteredProducts: Product[] = [];
  searchTerm = '';
  selectedCategory = '';
  selectedStatus = '';

  showModal = false;
  isEditing = false;
  formProduct: Product = this.getEmptyProduct();
  submitting = false;
  deleteTarget: Product | null = null;
  showDeleteConfirm = false;
  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadProducts();
    this.loadCategories();
  }

  loadProducts(): void {
    this.loading = true;
    this.errorMessage = '';
    this.productService.getAll().subscribe({
      next: products => {
        this.products = products;
        this.applyFilters();
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Could not load products. Make sure JSON Server is running.';
        this.loading = false;
      }
    });
  }

  loadCategories(): void {
    this.categoryService.getAll().subscribe({
      next: categories => this.categories = categories,
      error: () => this.errorMessage = 'Could not load product categories.'
    });
  }

  applyFilters(): void {
    let result = [...this.products];
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      result = result.filter(p =>
        p.name.toLowerCase().includes(term) ||
        (p.description || '').toLowerCase().includes(term)
      );
    }
    if (this.selectedCategory) {
      result = result.filter(p => p.category === this.selectedCategory);
    }
    if (this.selectedStatus) {
      result = result.filter(p => p.status === this.selectedStatus);
    }
    this.filteredProducts = result;
  }

  getProductCountByCategory(categoryId: number | string): number {
    return this.products.filter(p => p.categoryId === categoryId).length;
  }

  openAddModal(): void {
    this.isEditing = false;
    this.formProduct = this.getEmptyProduct();
    this.showModal = true;
  }

  openEditModal(product: Product): void {
    this.isEditing = true;
    this.formProduct = { ...product };
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  saveProduct(): void {
    this.errorMessage = '';
    this.formProduct.name = this.formProduct.name.trim();
    this.formProduct.description = this.formProduct.description.trim();
    this.formProduct.image = this.formProduct.image.trim();

    if (
      !this.formProduct.name ||
      !this.formProduct.category ||
      !Number.isFinite(this.formProduct.price) ||
      this.formProduct.price < 0 ||
      !Number.isInteger(this.formProduct.stock) ||
      this.formProduct.stock < 0
    ) {
      this.errorMessage = 'Enter a name, category, non-negative price, and non-negative whole-number stock.';
      return;
    }

    this.submitting = true;
    const obs = this.isEditing
      ? this.productService.update(this.formProduct.id!, this.formProduct)
      : this.productService.create(this.formProduct);

    obs.subscribe({
      next: savedProduct => {
        if (this.isEditing) {
          this.products = this.products.map(product =>
            product.id === savedProduct.id ? savedProduct : product
          );
        } else {
          this.products = [...this.products, savedProduct];
        }

        this.applyFilters();
        this.submitting = false;
        this.closeModal();
      },
      error: () => {
        this.errorMessage = 'Could not save the product.';
        this.submitting = false;
      }
    });
  }

  confirmDelete(product: Product): void {
    this.deleteTarget = product;
    this.showDeleteConfirm = true;
  }

  cancelDelete(): void {
    this.deleteTarget = null;
    this.showDeleteConfirm = false;
  }

  doDelete(): void {
    if (!this.deleteTarget?.id) return;
    const productId = this.deleteTarget.id;
    this.productService.delete(productId).subscribe({
      next: () => {
        this.products = this.products.filter(product => product.id !== productId);
        this.applyFilters();
        this.showDeleteConfirm = false;
        this.deleteTarget = null;
      },
      error: () => this.errorMessage = 'Could not delete the product.'
    });
  }

  onCategoryChange(catName: string): void {
    this.formProduct.category = catName;
    const cat = this.categories.find(c => c.name === catName);
    this.formProduct.categoryId = cat?.id ?? '';
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.showDeleteConfirm) {
      this.cancelDelete();
    } else if (this.showModal) {
      this.closeModal();
    }
  }

  private getEmptyProduct(): Product {
    return {
      name: '',
      description: '',
      price: 0,
      category: '',
      categoryId: '',
      image: '',
      stock: 0,
      status: 'active'
    };
  }
}
