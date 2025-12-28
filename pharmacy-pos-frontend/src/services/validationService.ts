export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

export class ValidationService {
  static validateProduct(product: any): ValidationResult {
    const errors: ValidationError[] = [];

    // Name validation
    if (!product.name || product.name.trim().length === 0) {
      errors.push({ field: 'name', message: 'Product name is required' });
    } else if (product.name.length > 100) {
      errors.push({ field: 'name', message: 'Product name must be less than 100 characters' });
    }

    // Barcode validation
    if (!product.barcode || product.barcode.trim().length === 0) {
      errors.push({ field: 'barcode', message: 'Barcode is required' });
    } else if (product.barcode.length < 8) {
      errors.push({ field: 'barcode', message: 'Barcode must be at least 8 characters' });
    }

    // Price validation
    if (product.price === undefined || product.price === null) {
      errors.push({ field: 'price', message: 'Price is required' });
    } else if (product.price < 0) {
      errors.push({ field: 'price', message: 'Price must be positive' });
    }

    // Quantity validation
    if (product.quantity === undefined || product.quantity === null) {
      errors.push({ field: 'quantity', message: 'Quantity is required' });
    } else if (product.quantity < 0) {
      errors.push({ field: 'quantity', message: 'Quantity must be positive' });
    }

    // Expiry date validation
    if (!product.expiryDate) {
      errors.push({ field: 'expiryDate', message: 'Expiry date is required' });
    } else {
      const expiryDate = new Date(product.expiryDate);
      const today = new Date();
      if (expiryDate <= today) {
        errors.push({ field: 'expiryDate', message: 'Expiry date must be in the future' });
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validateSale(sale: any): ValidationResult {
    const errors: ValidationError[] = [];

    // Items validation
    if (!sale.items || sale.items.length === 0) {
      errors.push({ field: 'items', message: 'At least one item is required' });
    } else {
      sale.items.forEach((item: any, index: number) => {
        if (!item.productId) {
          errors.push({ field: `items[${index}].productId`, message: 'Product is required' });
        }
        if (!item.quantity || item.quantity <= 0) {
          errors.push({ field: `items[${index}].quantity`, message: 'Quantity must be greater than 0' });
        }
        if (!item.unitPrice || item.unitPrice <= 0) {
          errors.push({ field: `items[${index}].unitPrice`, message: 'Unit price must be greater than 0' });
        }
      });
    }

    // Discount validation
    if (sale.discount < 0 || sale.discount > 100) {
      errors.push({ field: 'discount', message: 'Discount must be between 0 and 100' });
    }

    // Total amount validation
    if (sale.totalAmount <= 0) {
      errors.push({ field: 'totalAmount', message: 'Total amount must be greater than 0' });
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validatePurchase(purchase: any): ValidationResult {
    const errors: ValidationError[] = [];

    // Supplier validation
    if (!purchase.supplierId) {
      errors.push({ field: 'supplierId', message: 'Supplier is required' });
    }

    // Items validation
    if (!purchase.items || purchase.items.length === 0) {
      errors.push({ field: 'items', message: 'At least one item is required' });
    } else {
      purchase.items.forEach((item: any, index: number) => {
        if (!item.productId) {
          errors.push({ field: `items[${index}].productId`, message: 'Product is required' });
        }
        if (!item.quantity || item.quantity <= 0) {
          errors.push({ field: `items[${index}].quantity`, message: 'Quantity must be greater than 0' });
        }
        if (!item.unitPrice || item.unitPrice <= 0) {
          errors.push({ field: `items[${index}].unitPrice`, message: 'Unit price must be greater than 0' });
        }
        if (!item.expiryDate) {
          errors.push({ field: `items[${index}].expiryDate`, message: 'Expiry date is required' });
        } else {
          const expiryDate = new Date(item.expiryDate);
          const today = new Date();
          if (expiryDate <= today) {
            errors.push({ field: `items[${index}].expiryDate`, message: 'Expiry date must be in the future' });
          }
        }
      });
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validateCustomer(customer: any): ValidationResult {
    const errors: ValidationError[] = [];

    // Name validation
    if (!customer.name || customer.name.trim().length === 0) {
      errors.push({ field: 'name', message: 'Customer name is required' });
    } else if (customer.name.length > 100) {
      errors.push({ field: 'name', message: 'Customer name must be less than 100 characters' });
    }

    // Phone validation (optional but if provided, must be valid)
    if (customer.phone && customer.phone.trim().length > 0) {
      const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
      if (!phoneRegex.test(customer.phone.replace(/[\s\-\(\)]/g, ''))) {
        errors.push({ field: 'phone', message: 'Please enter a valid phone number' });
      }
    }

    // Email validation (optional but if provided, must be valid)
    if (customer.email && customer.email.trim().length > 0) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(customer.email)) {
        errors.push({ field: 'email', message: 'Please enter a valid email address' });
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validateSupplier(supplier: any): ValidationResult {
    const errors: ValidationError[] = [];

    // Name validation
    if (!supplier.name || supplier.name.trim().length === 0) {
      errors.push({ field: 'name', message: 'Supplier name is required' });
    } else if (supplier.name.length > 100) {
      errors.push({ field: 'name', message: 'Supplier name must be less than 100 characters' });
    }

    // Contact info validation (optional but if provided, must be valid)
    if (supplier.contactInfo && supplier.contactInfo.trim().length > 0) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(supplier.contactInfo)) {
        errors.push({ field: 'contactInfo', message: 'Please enter a valid email address' });
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validateLogin(credentials: any): ValidationResult {
    const errors: ValidationError[] = [];

    // Username validation
    if (!credentials.username || credentials.username.trim().length === 0) {
      errors.push({ field: 'username', message: 'Username is required' });
    }

    // Password validation
    if (!credentials.password || credentials.password.trim().length === 0) {
      errors.push({ field: 'password', message: 'Password is required' });
    } else if (credentials.password.length < 6) {
      errors.push({ field: 'password', message: 'Password must be at least 6 characters' });
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static getErrorMessage(field: string, errors: ValidationError[]): string | null {
    const error = errors.find(e => e.field === field);
    return error ? error.message : null;
  }

  static hasError(field: string, errors: ValidationError[]): boolean {
    return errors.some(e => e.field === field);
  }
} 