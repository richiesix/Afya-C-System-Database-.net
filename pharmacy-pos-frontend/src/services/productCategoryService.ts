import { apiService } from './api';

export interface ProductCategory {
  categoryID: number;
  name: string;
  description: string;
  color: string;
  parentCategoryID?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  parentCategoryName?: string;
  subCategoriesCount: number;
  productsCount: number;
}

export interface CreateProductCategoryDto {
  name: string;
  description?: string;
  color?: string;
  parentCategoryID?: number;
}

export interface UpdateProductCategoryDto {
  name?: string;
  description?: string;
  color?: string;
  parentCategoryID?: number;
  isActive?: boolean;
}

export interface CategoryTree {
  categoryID: number;
  name: string;
  description: string;
  color: string;
  isActive: boolean;
  productsCount: number;
  subCategories?: CategoryTree[];
}

export interface CategoryStatistics {
  totalCategories: number;
  totalProducts: number;
  totalValue: number;
  categories: Array<{
    categoryID: number;
    name: string;
    color: string;
    totalProducts: number;
    activeProducts: number;
    lowStockProducts: number;
    totalValue: number;
  }>;
}

class ProductCategoryService {
  // Get all product categories with optional filters
  async getProductCategories(params?: {
    isActive?: boolean;
    parentCategoryId?: number;
  }): Promise<ProductCategory[]> {
    const queryParams = new URLSearchParams();
    if (params?.isActive !== undefined) queryParams.append('isActive', params.isActive.toString());
    if (params?.parentCategoryId) queryParams.append('parentCategoryId', params.parentCategoryId.toString());

    const response = await apiService.get(`/productcategories?${queryParams.toString()}`);
    return response.data;
  }

  // Get specific product category
  async getProductCategory(id: number): Promise<ProductCategory> {
    const response = await apiService.get(`/productcategories/${id}`);
    return response.data;
  }

  // Create new product category
  async createProductCategory(category: CreateProductCategoryDto): Promise<ProductCategory> {
    const response = await apiService.post('/productcategories', category);
    return response.data;
  }

  // Update product category
  async updateProductCategory(id: number, category: UpdateProductCategoryDto): Promise<void> {
    await apiService.put(`/productcategories/${id}`, category);
  }

  // Delete product category
  async deleteProductCategory(id: number): Promise<void> {
    await apiService.delete(`/productcategories/${id}`);
  }

  // Get category tree (hierarchical structure)
  async getCategoryTree(): Promise<CategoryTree[]> {
    const response = await apiService.get('/productcategories/tree');
    return response.data;
  }

  // Get products in a specific category
  async getCategoryProducts(categoryId: number, params?: {
    isActive?: boolean;
  }): Promise<any[]> {
    const queryParams = new URLSearchParams();
    if (params?.isActive !== undefined) queryParams.append('isActive', params.isActive.toString());

    const response = await apiService.get(`/productcategories/${categoryId}/products?${queryParams.toString()}`);
    return response.data;
  }

  // Get category statistics
  async getCategoryStatistics(): Promise<CategoryStatistics> {
    const response = await apiService.get('/productcategories/statistics');
    return response.data;
  }

  // Get root categories (categories without parent)
  async getRootCategories(): Promise<ProductCategory[]> {
    return this.getProductCategories({ parentCategoryId: 0 });
  }

  // Get subcategories of a specific category
  async getSubCategories(parentId: number): Promise<ProductCategory[]> {
    return this.getProductCategories({ parentCategoryId: parentId });
  }

  // Check if category can be deleted (no subcategories and no products)
  async canDeleteCategory(id: number): Promise<boolean> {
    try {
      const category = await this.getProductCategory(id);
      return category.subCategoriesCount === 0 && category.productsCount === 0;
    } catch (error) {
      return false;
    }
  }

  // Get category path (breadcrumb)
  async getCategoryPath(categoryId: number): Promise<ProductCategory[]> {
    const path: ProductCategory[] = [];
    let currentId = categoryId;

    while (currentId) {
      try {
        const category = await this.getProductCategory(currentId);
        path.unshift(category);
        currentId = category.parentCategoryID || 0;
      } catch (error) {
        break;
      }
    }

    return path;
  }

  // Search categories by name
  async searchCategories(query: string): Promise<ProductCategory[]> {
    const categories = await this.getProductCategories();
    return categories.filter(category => 
      category.name.toLowerCase().includes(query.toLowerCase()) ||
      category.description.toLowerCase().includes(query.toLowerCase())
    );
  }

  // Get categories with product count
  async getCategoriesWithProductCount(): Promise<ProductCategory[]> {
    const categories = await this.getProductCategories();
    return categories.sort((a, b) => b.productsCount - a.productsCount);
  }

  // Validate category name uniqueness
  async validateCategoryName(name: string, excludeId?: number): Promise<boolean> {
    const categories = await this.getProductCategories();
    return !categories.some(category => 
      category.name.toLowerCase() === name.toLowerCase() && 
      category.categoryID !== excludeId
    );
  }
}

export const productCategoryService = new ProductCategoryService(); 