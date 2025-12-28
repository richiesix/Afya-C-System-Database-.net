export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: 'en' | 'fr';
  notifications: {
    email: boolean;
    push: boolean;
    sms: boolean;
    lowStock: boolean;
    expiringProducts: boolean;
    salesReports: boolean;
  };
  display: {
    compactMode: boolean;
    showImages: boolean;
    autoRefresh: boolean;
    refreshInterval: number; // minutes
  };
  security: {
    twoFactorEnabled: boolean;
    sessionTimeout: number; // minutes
    requirePasswordChange: boolean;
  };
  accessibility: {
    highContrast: boolean;
    largeText: boolean;
    reduceMotion: boolean;
    screenReader: boolean;
    keyboardNav: boolean;
  };
}

export class UserPreferencesService {
  private static readonly PREFERENCES_KEY = 'user_preferences';
  private static readonly DEFAULT_PREFERENCES: UserPreferences = {
    theme: 'light',
    language: 'en',
    notifications: {
      email: true,
      push: true,
      sms: false,
      lowStock: true,
      expiringProducts: true,
      salesReports: false
    },
    display: {
      compactMode: false,
      showImages: true,
      autoRefresh: true,
      refreshInterval: 5
    },
    security: {
      twoFactorEnabled: false,
      sessionTimeout: 30,
      requirePasswordChange: false
    },
    accessibility: {
      highContrast: false,
      largeText: false,
      reduceMotion: false,
      screenReader: false,
      keyboardNav: false
    }
  };

  static getPreferences(): UserPreferences {
    try {
      const stored = localStorage.getItem(this.PREFERENCES_KEY);
      if (stored) {
        const preferences = JSON.parse(stored);
        return { ...this.DEFAULT_PREFERENCES, ...preferences };
      }
    } catch (error) {
      console.error('Error loading user preferences:', error);
    }
    return { ...this.DEFAULT_PREFERENCES };
  }

  static savePreferences(preferences: Partial<UserPreferences>): void {
    try {
      const current = this.getPreferences();
      const updated = { ...current, ...preferences };
      localStorage.setItem(this.PREFERENCES_KEY, JSON.stringify(updated));
      
      // Apply theme immediately
      if (preferences.theme) {
        this.applyTheme(preferences.theme);
      }
      
      // Apply accessibility settings
      if (preferences.accessibility) {
        this.applyAccessibilitySettings(preferences.accessibility);
      }
    } catch (error) {
      console.error('Error saving user preferences:', error);
    }
  }

  static updatePreference<K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ): void {
    const current = this.getPreferences();
    const updated = { ...current, [key]: value };
    this.savePreferences(updated);
  }

  static updateNestedPreference<K extends keyof UserPreferences>(
    section: K,
    key: string,
    value: any
  ): void {
    const current = this.getPreferences();
    const sectionData = current[section] as Record<string, any>;
    const updatedSection = { ...sectionData, [key]: value };
    const updated = { ...current, [section]: updatedSection };
    this.savePreferences(updated);
  }

  static resetPreferences(): void {
    try {
      localStorage.removeItem(this.PREFERENCES_KEY);
      this.applyTheme(this.DEFAULT_PREFERENCES.theme);
      this.applyAccessibilitySettings(this.DEFAULT_PREFERENCES.accessibility);
    } catch (error) {
      console.error('Error resetting user preferences:', error);
    }
  }

  static applyTheme(theme: 'light' | 'dark' | 'auto'): void {
    const root = document.documentElement;
    
    // Remove existing theme classes
    root.classList.remove('light', 'dark');
    
    if (theme === 'auto') {
      // Check system preference
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.add(prefersDark ? 'dark' : 'light');
    } else {
      root.classList.add(theme);
    }
  }

  static applyAccessibilitySettings(settings: UserPreferences['accessibility']): void {
    const root = document.documentElement;
    
    if (settings.highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }
    
    if (settings.largeText) {
      root.classList.add('large-text');
    } else {
      root.classList.remove('large-text');
    }
    
    if (settings.reduceMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }
  }

  static getTheme(): 'light' | 'dark' | 'auto' {
    return this.getPreferences().theme;
  }

  static getLanguage(): 'en' | 'fr' {
    return this.getPreferences().language;
  }

  static getNotificationSettings() {
    return this.getPreferences().notifications;
  }

  static getDisplaySettings() {
    return this.getPreferences().display;
  }

  static getSecuritySettings() {
    return this.getPreferences().security;
  }

  static getAccessibilitySettings() {
    return this.getPreferences().accessibility;
  }

  // Export preferences for backup
  static exportPreferences(): string {
    return JSON.stringify(this.getPreferences(), null, 2);
  }

  // Import preferences from backup
  static importPreferences(jsonString: string): boolean {
    try {
      const preferences = JSON.parse(jsonString);
      this.savePreferences(preferences);
      return true;
    } catch (error) {
      console.error('Error importing preferences:', error);
      return false;
    }
  }

  // Validate preferences
  static validatePreferences(preferences: any): boolean {
    const requiredKeys = ['theme', 'language', 'notifications', 'display', 'security', 'accessibility'];
    
    for (const key of requiredKeys) {
      if (!(key in preferences)) {
        return false;
      }
    }
    
    return true;
  }

  // Get preferences for specific user
  static getUserPreferences(userId: string): UserPreferences {
    try {
      const key = `${this.PREFERENCES_KEY}_${userId}`;
      const stored = localStorage.getItem(key);
      if (stored) {
        const preferences = JSON.parse(stored);
        return { ...this.DEFAULT_PREFERENCES, ...preferences };
      }
    } catch (error) {
      console.error('Error loading user preferences:', error);
    }
    return { ...this.DEFAULT_PREFERENCES };
  }

  // Save preferences for specific user
  static saveUserPreferences(userId: string, preferences: Partial<UserPreferences>): void {
    try {
      const key = `${this.PREFERENCES_KEY}_${userId}`;
      const current = this.getUserPreferences(userId);
      const updated = { ...current, ...preferences };
      localStorage.setItem(key, JSON.stringify(updated));
    } catch (error) {
      console.error('Error saving user preferences:', error);
    }
  }
} 