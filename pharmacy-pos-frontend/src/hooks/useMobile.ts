import { useState, useEffect } from 'react';

interface MobileState {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  orientation: 'portrait' | 'landscape';
  screenWidth: number;
  screenHeight: number;
  isTouchDevice: boolean;
  isIOS: boolean;
  isAndroid: boolean;
}

export const useMobile = (): MobileState => {
  const [mobileState, setMobileState] = useState<MobileState>({
    isMobile: false,
    isTablet: false,
    isDesktop: false,
    orientation: 'portrait',
    screenWidth: 0,
    screenHeight: 0,
    isTouchDevice: false,
    isIOS: false,
    isAndroid: false,
  });

  useEffect(() => {
    const updateMobileState = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      // Detect device type
      const isMobile = width < 768;
      const isTablet = width >= 768 && width < 1024;
      const isDesktop = width >= 1024;
      
      // Detect orientation
      const orientation = width > height ? 'landscape' : 'portrait';
      
      // Detect touch device
      const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      
      // Detect platform
      const userAgent = navigator.userAgent.toLowerCase();
      const isIOS = /iphone|ipad|ipod/.test(userAgent);
      const isAndroid = /android/.test(userAgent);

      setMobileState({
        isMobile,
        isTablet,
        isDesktop,
        orientation,
        screenWidth: width,
        screenHeight: height,
        isTouchDevice,
        isIOS,
        isAndroid,
      });
    };

    // Initial detection
    updateMobileState();

    // Listen for resize and orientation changes
    window.addEventListener('resize', updateMobileState);
    window.addEventListener('orientationchange', updateMobileState);

    return () => {
      window.removeEventListener('resize', updateMobileState);
      window.removeEventListener('orientationchange', updateMobileState);
    };
  }, []);

  return mobileState;
};

// Hook for mobile gestures
export const useMobileGestures = () => {
  const [gestureState, setGestureState] = useState({
    isSwiping: false,
    swipeDirection: null as 'left' | 'right' | 'up' | 'down' | null,
    swipeDistance: 0,
  });

  const handleTouchStart = (e: TouchEvent) => {
    const touch = e.touches[0];
    setGestureState(prev => ({
      ...prev,
      isSwiping: true,
      swipeDistance: 0,
    }));
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (!gestureState.isSwiping) return;
    
    const touch = e.touches[0];
    const deltaX = touch.clientX - (e.target as any).startX;
    const deltaY = touch.clientY - (e.target as any).startY;
    
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    const direction = Math.abs(deltaX) > Math.abs(deltaY) 
      ? (deltaX > 0 ? 'right' : 'left')
      : (deltaY > 0 ? 'down' : 'up');

    setGestureState(prev => ({
      ...prev,
      swipeDirection: direction,
      swipeDistance: distance,
    }));
  };

  const handleTouchEnd = () => {
    setGestureState(prev => ({
      ...prev,
      isSwiping: false,
      swipeDirection: null,
      swipeDistance: 0,
    }));
  };

  return {
    gestureState,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  };
};

// Hook for mobile keyboard handling
export const useMobileKeyboard = () => {
  const [keyboardState, setKeyboardState] = useState({
    isVisible: false,
    height: 0,
  });

  useEffect(() => {
    const handleResize = () => {
      const visualViewport = (window as any).visualViewport;
      if (visualViewport) {
        const keyboardHeight = window.innerHeight - visualViewport.height;
        setKeyboardState({
          isVisible: keyboardHeight > 150,
          height: keyboardHeight,
        });
      }
    };

    window.addEventListener('resize', handleResize);
    if ((window as any).visualViewport) {
      (window as any).visualViewport.addEventListener('resize', handleResize);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if ((window as any).visualViewport) {
        (window as any).visualViewport.removeEventListener('resize', handleResize);
      }
    };
  }, []);

  return keyboardState;
};

// Hook for mobile scroll handling
export const useMobileScroll = () => {
  const [scrollState, setScrollState] = useState({
    isScrolling: false,
    scrollTop: 0,
    scrollDirection: 'down' as 'up' | 'down',
  });

  useEffect(() => {
    let scrollTimeout: NodeJS.Timeout;

    const handleScroll = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      
      setScrollState(prev => ({
        isScrolling: true,
        scrollTop,
        scrollDirection: scrollTop > prev.scrollTop ? 'down' : 'up',
      }));

      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        setScrollState(prev => ({
          ...prev,
          isScrolling: false,
        }));
      }, 150);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(scrollTimeout);
    };
  }, []);

  return scrollState;
};

// Utility functions for mobile
export const mobileUtils = {
  // Prevent zoom on input focus (iOS)
  preventZoom: () => {
    const viewport = document.querySelector('meta[name=viewport]');
    if (viewport) {
      viewport.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no');
    }
  },

  // Allow zoom after input blur
  allowZoom: () => {
    const viewport = document.querySelector('meta[name=viewport]');
    if (viewport) {
      viewport.setAttribute('content', 'width=device-width, initial-scale=1');
    }
  },

  // Vibrate on mobile devices
  vibrate: (pattern: number | number[] = 50) => {
    if ('vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  },

  // Share content on mobile
  share: async (data: { title?: string; text?: string; url?: string }) => {
    if ('share' in navigator) {
      try {
        await navigator.share(data);
        return true;
      } catch (error) {
        console.log('Share cancelled or failed:', error);
        return false;
      }
    }
    return false;
  },

  // Copy to clipboard
  copyToClipboard: async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      return false;
    }
  },

  // Get device pixel ratio
  getPixelRatio: () => {
    return window.devicePixelRatio || 1;
  },

  // Check if device supports hover
  supportsHover: () => {
    return window.matchMedia('(hover: hover)').matches;
  },

  // Check if device prefers reduced motion
  prefersReducedMotion: () => {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  },

  // Check if device is in dark mode
  prefersDarkMode: () => {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  },
}; 