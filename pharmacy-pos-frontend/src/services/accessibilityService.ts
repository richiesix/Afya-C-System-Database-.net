export class AccessibilityService {
  // Focus management
  static focusElement(elementId: string): void {
    const element = document.getElementById(elementId);
    if (element) {
      element.focus();
    }
  }

  static trapFocus(container: HTMLElement): void {
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    const firstElement = focusableElements[0] as HTMLElement;
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

    container.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    });
  }

  // Skip link management
  static createSkipLink(targetId: string, text: string): HTMLAnchorElement {
    const skipLink = document.createElement('a');
    skipLink.href = `#${targetId}`;
    skipLink.textContent = text;
    skipLink.className = 'sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-blue-600 text-white px-4 py-2 rounded z-50';
    return skipLink;
  }

  // Announcements for screen readers
  static announceToScreenReader(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', priority);
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = message;
    
    document.body.appendChild(announcement);
    
    // Remove after announcement
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  }

  // Color contrast utilities
  static getContrastRatio(color1: string, color2: string): number {
    const getLuminance = (color: string): number => {
      const hex = color.replace('#', '');
      const r = parseInt(hex.substr(0, 2), 16) / 255;
      const g = parseInt(hex.substr(2, 2), 16) / 255;
      const b = parseInt(hex.substr(4, 2), 16) / 255;
      
      const [rs, gs, bs] = [r, g, b].map(c => {
        if (c <= 0.03928) {
          return c / 12.92;
        }
        return Math.pow((c + 0.055) / 1.055, 2.4);
      });
      
      return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    };

    const luminance1 = getLuminance(color1);
    const luminance2 = getLuminance(color2);
    
    const brightest = Math.max(luminance1, luminance2);
    const darkest = Math.min(luminance1, luminance2);
    
    return (brightest + 0.05) / (darkest + 0.05);
  }

  static isHighContrast(color1: string, color2: string): boolean {
    return this.getContrastRatio(color1, color2) >= 4.5;
  }

  // Keyboard navigation helpers
  static handleKeyNavigation(
    event: KeyboardEvent,
    onEnter?: () => void,
    onEscape?: () => void,
    onArrowUp?: () => void,
    onArrowDown?: () => void
  ): void {
    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        onEnter?.();
        break;
      case 'Escape':
        event.preventDefault();
        onEscape?.();
        break;
      case 'ArrowUp':
        event.preventDefault();
        onArrowUp?.();
        break;
      case 'ArrowDown':
        event.preventDefault();
        onArrowDown?.();
        break;
    }
  }

  // Form validation announcements
  static announceFormErrors(errors: Record<string, string>): void {
    const errorMessages = Object.values(errors).join(', ');
    if (errorMessages) {
      this.announceToScreenReader(`Form errors: ${errorMessages}`, 'assertive');
    }
  }

  static announceFormSuccess(message: string): void {
    this.announceToScreenReader(message, 'polite');
  }

  // Table accessibility
  static makeTableAccessible(table: HTMLTableElement): void {
    const headers = table.querySelectorAll('th');
    const cells = table.querySelectorAll('td');
    
    headers.forEach((header, index) => {
      const headerId = `header-${index}`;
      header.id = headerId;
      
      // Find all cells in this column
      const columnCells = Array.from(cells).filter((_, cellIndex) => 
        cellIndex % headers.length === index
      );
      
      columnCells.forEach(cell => {
        cell.setAttribute('headers', headerId);
      });
    });
  }

  // Loading states
  static announceLoadingState(isLoading: boolean, context: string): void {
    if (isLoading) {
      this.announceToScreenReader(`${context} is loading`, 'polite');
    } else {
      this.announceToScreenReader(`${context} has finished loading`, 'polite');
    }
  }

  // Error announcements
  static announceError(error: string): void {
    this.announceToScreenReader(`Error: ${error}`, 'assertive');
  }

  // Success announcements
  static announceSuccess(message: string): void {
    this.announceToScreenReader(message, 'polite');
  }
} 