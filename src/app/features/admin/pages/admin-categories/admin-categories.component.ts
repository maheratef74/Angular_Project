import { Component, HostListener, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryService } from '../../services/category.service';
import { ProductService } from '../../services/product.service';
import { Category } from '../../../../core/models/category.model';
import { forkJoin, of, switchMap } from 'rxjs';
import { Product } from '../../../../core/models/product.model';

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-categories.component.html'
})
export class AdminCategoriesComponent implements OnInit {
  private categoryService = inject(CategoryService);
  private productService = inject(ProductService);

  categories: Category[] = [];
  searchTerm = '';
  filteredCategories: Category[] = [];

  showModal = false;
  isEditing = false;
  formCategory: Category = { name: '', description: '' };
  submitting = false;

  deleteTarget: Category | null = null;
  showDeleteConfirm = false;
  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.loading = true;
    this.errorMessage = '';
    forkJoin({
      products: this.productService.getAll(),
      categories: this.categoryService.getAll()
    }).subscribe({
      next: ({ products, categories }) => {
        this.categories = categories.map(cat => ({
          ...cat,
          productCount: products.filter(p => p.categoryId === cat.id).length
        }));
        this.applyFilters();
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Could not load categories. Make sure JSON Server is running.';
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    if (!this.searchTerm) {
      this.filteredCategories = [...this.categories];
    } else {
      const term = this.searchTerm.toLowerCase();
      this.filteredCategories = this.categories.filter(c =>
        c.name.toLowerCase().includes(term) ||
        (c.description || '').toLowerCase().includes(term)
      );
    }
  }

  openAddModal(): void {
    this.isEditing = false;
    this.formCategory = { name: '', description: '' };
    this.showModal = true;
  }

  openEditModal(category: Category): void {
    this.isEditing = true;
    this.formCategory = { ...category };
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  saveCategory(): void {
    this.errorMessage = '';
    this.formCategory.name = this.formCategory.name.trim();
    this.formCategory.description = this.formCategory.description.trim();
    if (!this.formCategory.name) {
      this.errorMessage = 'Category name is required.';
      return;
    }

    this.submitting = true;
    const originalCategory = this.categories.find(category => category.id === this.formCategory.id);
    const obs = this.isEditing
      ? this.categoryService.update(this.formCategory.id!, this.formCategory).pipe(
          switchMap(category => {
            if (!originalCategory || originalCategory.name === category.name) {
              return of(category);
            }

            return this.productService.getAll().pipe(
              switchMap(products => {
                const relatedProducts = products.filter(product => product.categoryId === category.id);
                const updates = relatedProducts.map(product =>
                  this.productService.patch(product.id!, { category: category.name })
                );
                return updates.length ? forkJoin(updates).pipe(switchMap(() => of(category))) : of(category);
              })
            );
          })
        )
      : this.categoryService.create(this.formCategory);

    obs.subscribe({
      next: savedCategory => {
        if (this.isEditing) {
          const existing = this.categories.find(category => category.id === savedCategory.id);
          this.categories = this.categories.map(category =>
            category.id === savedCategory.id
              ? { ...savedCategory, productCount: existing?.productCount ?? 0 }
              : category
          );
        } else {
          this.categories = [...this.categories, { ...savedCategory, productCount: 0 }];
        }

        this.applyFilters();
        this.submitting = false;
        this.closeModal();
      },
      error: () => {
        this.errorMessage = 'Could not save the category.';
        this.submitting = false;
      }
    });
  }

  confirmDelete(category: Category): void {
    this.deleteTarget = category;
    this.showDeleteConfirm = true;
  }

  cancelDelete(): void {
    this.deleteTarget = null;
    this.showDeleteConfirm = false;
  }

  doDelete(): void {
    if (!this.deleteTarget?.id) return;
    const category = this.deleteTarget;
    this.errorMessage = '';

    this.productService.getAll().pipe(
      switchMap((products: Product[]) => {
        if (products.some(product => product.categoryId === category.id)) {
          throw new Error('CATEGORY_IN_USE');
        }
        return this.categoryService.delete(category.id!);
      })
    ).subscribe({
      next: () => {
        this.categories = this.categories.filter(item => item.id !== category.id);
        this.applyFilters();
        this.showDeleteConfirm = false;
        this.deleteTarget = null;
      },
      error: error => {
        this.showDeleteConfirm = false;
        this.errorMessage = error.message === 'CATEGORY_IN_USE'
          ? 'This category still has products and cannot be deleted.'
          : 'Could not delete the category.';
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.showDeleteConfirm) {
      this.cancelDelete();
    } else if (this.showModal) {
      this.closeModal();
    }
  }
}
