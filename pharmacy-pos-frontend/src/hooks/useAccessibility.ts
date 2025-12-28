import { useEffect, useRef, useState } from 'react';
import { AccessibilityService } from '../services/accessibilityService';

export const useAccessibility = () => {
  const [announcements, setAnnouncements] = useState<string[]>([]);

  const announce = (message: string, priority: 'polite' | 'assertive' = 'polite') => {
    AccessibilityService.announceToScreenReader(message, priority);
    setAnnouncements(prev => [...prev, message]);
  };

  const focusElement = (elementId: string) => {
    AccessibilityService.focusElement(elementId);
  };

  const trapFocus = (container: HTMLElement) => {
    AccessibilityService.trapFocus(container);
  };

  const handleKeyNavigation = (
    event: KeyboardEvent,
    onEnter?: () => void,
    onEscape?: () => void,
    onArrowUp?: () => void,
    onArrowDown?: () => void
  ) => {
    AccessibilityService.handleKeyNavigation(event, onEnter, onEscape, onArrowUp, onArrowDown);
  };

  const announceFormErrors = (errors: Record<string, string>) => {
    AccessibilityService.announceFormErrors(errors);
  };

  const announceFormSuccess = (message: string) => {
    AccessibilityService.announceFormSuccess(message);
  };

  const announceLoadingState = (isLoading: boolean, context: string) => {
    AccessibilityService.announceLoadingState(isLoading, context);
  };

  const announceError = (error: string) => {
    AccessibilityService.announceError(error);
  };

  const announceSuccess = (message: string) => {
    AccessibilityService.announceSuccess(message);
  };

  // Focus management hook
  const useFocusManagement = () => {
    const focusRef = useRef<HTMLElement>(null);

    const focusFirstElement = () => {
      if (focusRef.current) {
        const focusableElements = focusRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length > 0) {
          (focusableElements[0] as HTMLElement).focus();
        }
      }
    };

    const focusLastElement = () => {
      if (focusRef.current) {
        const focusableElements = focusRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length > 0) {
          (focusableElements[focusableElements.length - 1] as HTMLElement).focus();
        }
      }
    };

    return { focusRef, focusFirstElement, focusLastElement };
  };

  // Skip link hook
  const useSkipLink = (targetId: string, text: string) => {
    useEffect(() => {
      const skipLink = AccessibilityService.createSkipLink(targetId, text);
      document.body.appendChild(skipLink);

      return () => {
        if (document.body.contains(skipLink)) {
          document.body.removeChild(skipLink);
        }
      };
    }, [targetId, text]);
  };

  // Color contrast hook
  const useColorContrast = (color1: string, color2: string) => {
    const [isHighContrast, setIsHighContrast] = useState(false);

    useEffect(() => {
      setIsHighContrast(AccessibilityService.isHighContrast(color1, color2));
    }, [color1, color2]);

    return { isHighContrast };
  };

  // Table accessibility hook
  const useTableAccessibility = (tableRef: React.RefObject<HTMLTableElement>) => {
    useEffect(() => {
      if (tableRef.current) {
        AccessibilityService.makeTableAccessible(tableRef.current);
      }
    }, [tableRef]);
  };

  return {
    announce,
    focusElement,
    trapFocus,
    handleKeyNavigation,
    announceFormErrors,
    announceFormSuccess,
    announceLoadingState,
    announceError,
    announceSuccess,
    useFocusManagement,
    useSkipLink,
    useColorContrast,
    useTableAccessibility,
    announcements
  };
}; 