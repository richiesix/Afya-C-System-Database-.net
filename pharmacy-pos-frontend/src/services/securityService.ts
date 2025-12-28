import { OfflineStorageService } from './offlineStorage';

export interface UserSession {
  userId: string;
  username: string;
  role: string;
  permissions: string[];
  lastActivity: Date;
  sessionId: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  username: string;
  action: string;
  resource: string;
  details: any;
  timestamp: Date;
  ipAddress?: string;
  userAgent?: string;
}

export interface SecurityConfig {
  sessionTimeout: number; // minutes
  maxLoginAttempts: number;
  lockoutDuration: number; // minutes
  passwordPolicy: {
    minLength: number;
    requireUppercase: boolean;
    requireLowercase: boolean;
    requireNumbers: boolean;
    requireSpecialChars: boolean;
  };
  mfaEnabled: boolean;
}

export class SecurityService {
  private static readonly SESSION_KEY = 'pharmacy_session';
  private static readonly AUDIT_KEY = 'pharmacy_audit';
  private static readonly LOGIN_ATTEMPTS_KEY = 'pharmacy_login_attempts';
  private static readonly LOCKOUT_KEY = 'pharmacy_lockout';

  private static config: SecurityConfig = {
    sessionTimeout: 30, // 30 minutes
    maxLoginAttempts: 5,
    lockoutDuration: 15, // 15 minutes
    passwordPolicy: {
      minLength: 8,
      requireUppercase: true,
      requireLowercase: true,
      requireNumbers: true,
      requireSpecialChars: true
    },
    mfaEnabled: false
  };

  // Session Management
  static createSession(user: any): UserSession {
    const session: UserSession = {
      userId: user.id,
      username: user.username,
      role: user.role,
      permissions: this.getPermissionsForRole(user.role),
      lastActivity: new Date(),
      sessionId: this.generateSessionId(),
      ipAddress: this.getClientIP(),
      userAgent: navigator.userAgent
    };

    localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
    this.logAudit('LOGIN', 'AUTH', { userId: user.id, username: user.username });
    return session;
  }

  static getCurrentSession(): UserSession | null {
    const sessionData = localStorage.getItem(this.SESSION_KEY);
    if (!sessionData) return null;

    const session: UserSession = JSON.parse(sessionData);
    
    // Check if session has expired
    const now = new Date();
    const lastActivity = new Date(session.lastActivity);
    const diffMinutes = (now.getTime() - lastActivity.getTime()) / (1000 * 60);

    if (diffMinutes > this.config.sessionTimeout) {
      this.logout();
      return null;
    }

    // Update last activity
    session.lastActivity = now;
    localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
    return session;
  }

  static updateSessionActivity(): void {
    const session = this.getCurrentSession();
    if (session) {
      session.lastActivity = new Date();
      localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
    }
  }

  static logout(): void {
    const session = this.getCurrentSession();
    if (session) {
      this.logAudit('LOGOUT', 'AUTH', { userId: session.userId, username: session.username });
    }
    localStorage.removeItem(this.SESSION_KEY);
  }

  // Role-based Access Control
  static hasPermission(permission: string): boolean {
    const session = this.getCurrentSession();
    if (!session) return false;
    return session.permissions.includes(permission);
  }

  static hasRole(role: string): boolean {
    const session = this.getCurrentSession();
    if (!session) return false;
    return session.role === role;
  }

  static canAccess(resource: string, action: string): boolean {
    const session = this.getCurrentSession();
    if (!session) return false;

    const requiredPermission = `${resource.toUpperCase()}_${action.toUpperCase()}`;
    return this.hasPermission(requiredPermission);
  }

  // Login Security
  static async validateLoginAttempt(username: string): Promise<{ allowed: boolean; remainingAttempts: number }> {
    const lockoutKey = `${this.LOCKOUT_KEY}_${username}`;
    const attemptsKey = `${this.LOGIN_ATTEMPTS_KEY}_${username}`;

    // Check if account is locked
    const lockoutData = localStorage.getItem(lockoutKey);
    if (lockoutData) {
      const lockout = JSON.parse(lockoutData);
      const now = new Date();
      const lockoutTime = new Date(lockout.timestamp);
      const diffMinutes = (now.getTime() - lockoutTime.getTime()) / (1000 * 60);

      if (diffMinutes < this.config.lockoutDuration) {
        return { allowed: false, remainingAttempts: 0 };
      } else {
        // Clear lockout
        localStorage.removeItem(lockoutKey);
        localStorage.removeItem(attemptsKey);
      }
    }

    // Check login attempts
    const attemptsData = localStorage.getItem(attemptsKey);
    const attempts = attemptsData ? JSON.parse(attemptsData).count : 0;
    const remainingAttempts = this.config.maxLoginAttempts - attempts;

    return { allowed: remainingAttempts > 0, remainingAttempts };
  }

  static recordFailedLogin(username: string): void {
    const attemptsKey = `${this.LOGIN_ATTEMPTS_KEY}_${username}`;
    const lockoutKey = `${this.LOCKOUT_KEY}_${username}`;

    const attemptsData = localStorage.getItem(attemptsKey);
    const attempts = attemptsData ? JSON.parse(attemptsData).count : 0;
    const newAttempts = attempts + 1;

    localStorage.setItem(attemptsKey, JSON.stringify({
      count: newAttempts,
      timestamp: new Date()
    }));

    this.logAudit('LOGIN_FAILED', 'AUTH', { username, attempts: newAttempts });

    // Lock account if max attempts reached
    if (newAttempts >= this.config.maxLoginAttempts) {
      localStorage.setItem(lockoutKey, JSON.stringify({
        timestamp: new Date()
      }));
      this.logAudit('ACCOUNT_LOCKED', 'AUTH', { username });
    }
  }

  static clearLoginAttempts(username: string): void {
    const attemptsKey = `${this.LOGIN_ATTEMPTS_KEY}_${username}`;
    const lockoutKey = `${this.LOCKOUT_KEY}_${username}`;
    localStorage.removeItem(attemptsKey);
    localStorage.removeItem(lockoutKey);
  }

  // Password Validation
  static validatePassword(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    const { passwordPolicy } = this.config;

    if (password.length < passwordPolicy.minLength) {
      errors.push(`Password must be at least ${passwordPolicy.minLength} characters long`);
    }

    if (passwordPolicy.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (passwordPolicy.requireLowercase && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (passwordPolicy.requireNumbers && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (passwordPolicy.requireSpecialChars && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    return { valid: errors.length === 0, errors };
  }

  // Audit Logging
  static logAudit(action: string, resource: string, details: any): void {
    const session = this.getCurrentSession();
    const auditLog: AuditLog = {
      id: Math.random().toString(36).substring(2),
      userId: session?.userId || 'anonymous',
      username: session?.username || 'anonymous',
      action,
      resource,
      details,
      timestamp: new Date(),
      ipAddress: this.getClientIP(),
      userAgent: navigator.userAgent
    };

    // Store in localStorage (in production, this would be sent to server)
    const existingLogs = localStorage.getItem(this.AUDIT_KEY);
    const logs: AuditLog[] = existingLogs ? JSON.parse(existingLogs) : [];
    logs.push(auditLog);

    // Keep only last 1000 logs
    if (logs.length > 1000) {
      logs.splice(0, logs.length - 1000);
    }

    localStorage.setItem(this.AUDIT_KEY, JSON.stringify(logs));

    // If online, send to server
    if (OfflineStorageService.isOnline()) {
      this.sendAuditToServer(auditLog);
    } else {
      // Store for later sync
      OfflineStorageService.saveOfflineData({
        url: '/api/audit',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(auditLog),
        retryCount: 0
      });
    }
  }

  static getAuditLogs(): AuditLog[] {
    const logs = localStorage.getItem(this.AUDIT_KEY);
    return logs ? JSON.parse(logs) : [];
  }

  // MFA Support
  static async generateMFAToken(): Promise<string> {
    // In a real implementation, this would generate a TOTP token
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  static async validateMFAToken(token: string, expectedToken: string): Promise<boolean> {
    return token === expectedToken;
  }

  // Data Encryption (for sensitive data)
  static encryptData(data: string): string {
    // In production, use proper encryption
    return btoa(data);
  }

  static decryptData(encryptedData: string): string {
    // In production, use proper decryption
    return atob(encryptedData);
  }

  // Utility Methods
  private static generateSessionId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }

  private static getClientIP(): string {
    // In production, this would be extracted from request headers
    return '127.0.0.1';
  }

  private static getPermissionsForRole(role: string): string[] {
    const permissions: Record<string, string[]> = {
      'Admin': [
        'PRODUCTS_CREATE', 'PRODUCTS_READ', 'PRODUCTS_UPDATE', 'PRODUCTS_DELETE',
        'SALES_CREATE', 'SALES_READ', 'SALES_UPDATE', 'SALES_DELETE',
        'PURCHASES_CREATE', 'PURCHASES_READ', 'PURCHASES_UPDATE', 'PURCHASES_DELETE',
        'CUSTOMERS_CREATE', 'CUSTOMERS_READ', 'CUSTOMERS_UPDATE', 'CUSTOMERS_DELETE',
        'SUPPLIERS_CREATE', 'SUPPLIERS_READ', 'SUPPLIERS_UPDATE', 'SUPPLIERS_DELETE',
        'REPORTS_READ', 'USERS_MANAGE', 'SYSTEM_CONFIG'
      ],
      'Pharmacist': [
        'PRODUCTS_CREATE', 'PRODUCTS_READ', 'PRODUCTS_UPDATE',
        'SALES_CREATE', 'SALES_READ', 'SALES_UPDATE',
        'PURCHASES_CREATE', 'PURCHASES_READ', 'PURCHASES_UPDATE',
        'CUSTOMERS_CREATE', 'CUSTOMERS_READ', 'CUSTOMERS_UPDATE',
        'SUPPLIERS_CREATE', 'SUPPLIERS_READ', 'SUPPLIERS_UPDATE',
        'REPORTS_READ'
      ],
      'Cashier': [
        'PRODUCTS_READ',
        'SALES_CREATE', 'SALES_READ',
        'CUSTOMERS_CREATE', 'CUSTOMERS_READ',
        'REPORTS_READ'
      ]
    };

    return permissions[role] || [];
  }

  private static async sendAuditToServer(auditLog: AuditLog): Promise<void> {
    try {
      await fetch('/api/audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(auditLog)
      });
    } catch (error) {
      console.error('Failed to send audit log to server:', error);
    }
  }

  // Configuration
  static updateConfig(newConfig: Partial<SecurityConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  static getConfig(): SecurityConfig {
    return { ...this.config };
  }
} 