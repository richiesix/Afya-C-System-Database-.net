export interface BackupMetadata {
  id: string;
  timestamp: Date;
  createdAt: Date;
  type: BackupType;
  size: number;
  recordCount: number;
  version: string;
  description?: string;
  encrypted: boolean;
  checksum: string;
  status: BackupStatus;
  errorMessage?: string;
}

export interface BackupConfig {
  autoBackup: boolean;
  backupInterval: number; // hours
  autoBackupFrequency: string;
  retentionDays: number;
  encryptBackups: boolean;
  backupTypes: BackupType[];
  maxBackupSize: number; // MB
  compressionEnabled: boolean;
  compressBackups: boolean;
}

export type BackupType = 
  | 'full'
  | 'incremental'
  | 'products'
  | 'sales'
  | 'purchases'
  | 'users'
  | 'settings'
  | 'audit_logs';

export type BackupStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'restored';

export interface RestoreOptions {
  backupId: string;
  restoreTypes: BackupType[];
  overwriteExisting: boolean;
  validateBeforeRestore: boolean;
}

export interface BackupStats {
  totalBackups: number;
  totalSize: number;
  lastBackupDate?: Date;
  nextScheduledBackup?: Date;
  failedBackups: number;
  successfulBackups: number;
  averageBackupSize: number;
  successRate: number;
}

export class DataBackupService {
  private static readonly BACKUP_STORAGE_KEY = 'pharmacy_backups';
  private static readonly BACKUP_CONFIG_KEY = 'backup_config';
  private static readonly DEFAULT_CONFIG: BackupConfig = {
    autoBackup: true,
    backupInterval: 24, // 24 hours
    autoBackupFrequency: 'daily',
    retentionDays: 30,
    encryptBackups: true,
    backupTypes: ['full'],
    maxBackupSize: 100, // 100 MB
    compressionEnabled: true,
    compressBackups: true
  };

  // Get backup configuration
  static getBackupConfig(): BackupConfig {
    try {
      const stored = localStorage.getItem(this.BACKUP_CONFIG_KEY);
      if (stored) {
        return { ...this.DEFAULT_CONFIG, ...JSON.parse(stored) };
      }
    } catch (error) {
      console.error('Error loading backup config:', error);
    }
    return { ...this.DEFAULT_CONFIG };
  }

  // Save backup configuration
  static saveBackupConfig(config: Partial<BackupConfig>): void {
    try {
      const current = this.getBackupConfig();
      const updated = { ...current, ...config };
      localStorage.setItem(this.BACKUP_CONFIG_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error('Error saving backup config:', error);
    }
  }

  // Create a new backup
  static async createBackup(type: BackupType, description?: string): Promise<BackupMetadata> {
    const config = this.getBackupConfig();
    const backupId = this.generateBackupId();
    const timestamp = new Date();
    
    const metadata: BackupMetadata = {
      id: backupId,
      timestamp,
      createdAt: timestamp,
      type,
      size: 0,
      recordCount: 0,
      version: '1.0.0',
      description,
      encrypted: config.encryptBackups,
      checksum: '',
      status: 'pending'
    };

    try {
      // Update status to in progress
      metadata.status = 'in_progress';
      this.saveBackupMetadata(metadata);

      // Collect data based on backup type
      const backupData = await this.collectBackupData(type);
      
      // Compress data if enabled
      let processedData = backupData;
      if (config.compressionEnabled) {
        processedData = await this.compressData(backupData);
      }

      // Encrypt data if enabled
      if (config.encryptBackups) {
        processedData = await this.encryptData(processedData);
      }

      // Calculate size and checksum
      const dataString = JSON.stringify(processedData);
      metadata.size = new Blob([dataString]).size;
      metadata.checksum = await this.calculateChecksum(dataString);
      metadata.recordCount = this.countRecords(backupData);

      // Store backup data
      await this.storeBackupData(backupId, processedData);
      
      // Update metadata
      metadata.status = 'completed';
      this.saveBackupMetadata(metadata);

      return metadata;
    } catch (error) {
      metadata.status = 'failed';
      metadata.errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.saveBackupMetadata(metadata);
      throw error;
    }
  }

  // Get all backup metadata
  static getBackupMetadata(): BackupMetadata[] {
    try {
      const stored = localStorage.getItem(this.BACKUP_STORAGE_KEY);
      if (stored) {
        const backups = JSON.parse(stored);
        return backups.map((backup: any) => ({
          ...backup,
          timestamp: new Date(backup.timestamp),
          createdAt: backup.createdAt ? new Date(backup.createdAt) : new Date(backup.timestamp)
        }));
      }
    } catch (error) {
      console.error('Error loading backup metadata:', error);
    }
    return [];
  }

  // Get backup statistics
  static getBackupStats(): BackupStats {
    const backups = this.getBackupMetadata();
    const config = this.getBackupConfig();
    
    const completedBackups = backups.filter(b => b.status === 'completed');
    const failedBackups = backups.filter(b => b.status === 'failed');
    const totalSize = completedBackups.reduce((sum, b) => sum + b.size, 0);
    const averageSize = completedBackups.length > 0 ? totalSize / completedBackups.length : 0;

    // Calculate next scheduled backup
    const lastBackup = backups
      .filter(b => b.status === 'completed')
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0];
    
    const nextScheduledBackup = lastBackup 
      ? new Date(lastBackup.timestamp.getTime() + (config.backupInterval * 60 * 60 * 1000))
      : new Date(Date.now() + (config.backupInterval * 60 * 60 * 1000));

    const successRate = backups.length > 0 ? Math.round((completedBackups.length / backups.length) * 100) : 0;

    return {
      totalBackups: backups.length,
      totalSize,
      lastBackupDate: lastBackup?.timestamp,
      nextScheduledBackup,
      failedBackups: failedBackups.length,
      successfulBackups: completedBackups.length,
      averageBackupSize: averageSize,
      successRate
    };
  }

  // Restore from backup
  static async restoreBackup(options: RestoreOptions): Promise<void> {
    const backup = this.getBackupMetadata().find(b => b.id === options.backupId);
    if (!backup) {
      throw new Error('Backup not found');
    }

    try {
      // Load backup data
      const backupData = await this.loadBackupData(options.backupId);
      
      // Decrypt if necessary
      let processedData = backupData;
      if (backup.encrypted) {
        processedData = await this.decryptData(processedData);
      }

      // Decompress if necessary
      const config = this.getBackupConfig();
      if (config.compressionEnabled) {
        processedData = await this.decompressData(processedData);
      }

      // Validate data if requested
      if (options.validateBeforeRestore) {
        const isValid = await this.validateBackupData(processedData);
        if (!isValid) {
          throw new Error('Backup data validation failed');
        }
      }

      // Restore data based on types
      for (const type of options.restoreTypes) {
        await this.restoreDataByType(type, processedData, options.overwriteExisting);
      }

      // Update backup status
      backup.status = 'restored';
      this.saveBackupMetadata(backup);
    } catch (error) {
      console.error('Error restoring backup:', error);
      throw error;
    }
  }

  // Delete backup
  static async deleteBackup(backupId: string): Promise<void> {
    try {
      // Remove backup data
      localStorage.removeItem(`backup_data_${backupId}`);
      
      // Remove from metadata
      const backups = this.getBackupMetadata();
      const filteredBackups = backups.filter(b => b.id !== backupId);
      localStorage.setItem(this.BACKUP_STORAGE_KEY, JSON.stringify(filteredBackups));
    } catch (error) {
      console.error('Error deleting backup:', error);
      throw error;
    }
  }

  // Clean up old backups
  static async cleanupOldBackups(): Promise<void> {
    const config = this.getBackupConfig();
    const backups = this.getBackupMetadata();
    const cutoffDate = new Date(Date.now() - (config.retentionDays * 24 * 60 * 60 * 1000));

    const oldBackups = backups.filter(b => b.timestamp < cutoffDate);
    
    for (const backup of oldBackups) {
      await this.deleteBackup(backup.id);
    }
  }

  // Schedule automatic backups
  static scheduleAutomaticBackups(): void {
    const config = this.getBackupConfig();
    if (!config.autoBackup) return;

    // Check if backup is due
    const stats = this.getBackupStats();
    if (stats.nextScheduledBackup && stats.nextScheduledBackup <= new Date()) {
      this.createBackup('full', 'Automatic backup');
    }
  }

  // Export backup
  static async exportBackup(backupId: string): Promise<void> {
    const backup = this.getBackupMetadata().find(b => b.id === backupId);
    if (!backup) {
      throw new Error('Backup not found');
    }

    try {
      const backupData = await this.loadBackupData(backupId);
      const exportData = {
        metadata: backup,
        data: backupData
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { 
        type: 'application/json' 
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pharmacy-backup-${backupId}-${backup.timestamp.toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting backup:', error);
      throw error;
    }
  }

  // Import backup
  static async importBackup(file: File): Promise<BackupMetadata> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const importData = JSON.parse(e.target?.result as string);
          const { metadata, data } = importData;

          // Validate imported data
          if (!metadata || !data) {
            throw new Error('Invalid backup file format');
          }

          // Store imported backup
          const backupId = this.generateBackupId();
          await this.storeBackupData(backupId, data);
          
          const importedMetadata: BackupMetadata = {
            ...metadata,
            id: backupId,
            timestamp: new Date(),
            status: 'completed' as BackupStatus
          };

          this.saveBackupMetadata(importedMetadata);
          resolve(importedMetadata);
        } catch (error) {
          reject(error);
        }
      };
      reader.readAsText(file);
    });
  }

  // Private helper methods
  private static generateBackupId(): string {
    return `backup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private static async collectBackupData(type: BackupType): Promise<any> {
    const data: any = {};

    switch (type) {
      case 'full':
        data.products = JSON.parse(localStorage.getItem('products') || '[]');
        data.sales = JSON.parse(localStorage.getItem('sales') || '[]');
        data.purchases = JSON.parse(localStorage.getItem('purchases') || '[]');
        data.users = JSON.parse(localStorage.getItem('users') || '[]');
        data.settings = JSON.parse(localStorage.getItem('user_preferences') || '{}');
        data.auditLogs = JSON.parse(localStorage.getItem('audit_logs') || '[]');
        break;
      case 'products':
        data.products = JSON.parse(localStorage.getItem('products') || '[]');
        break;
      case 'sales':
        data.sales = JSON.parse(localStorage.getItem('sales') || '[]');
        break;
      case 'purchases':
        data.purchases = JSON.parse(localStorage.getItem('purchases') || '[]');
        break;
      case 'users':
        data.users = JSON.parse(localStorage.getItem('users') || '[]');
        break;
      case 'settings':
        data.settings = JSON.parse(localStorage.getItem('user_preferences') || '{}');
        break;
      case 'audit_logs':
        data.auditLogs = JSON.parse(localStorage.getItem('audit_logs') || '[]');
        break;
    }

    return data;
  }

  private static async compressData(data: any): Promise<any> {
    // Simple compression - in a real implementation, use a proper compression library
    return { compressed: true, data: JSON.stringify(data) };
  }

  private static async decompressData(data: any): Promise<any> {
    if (data.compressed) {
      return JSON.parse(data.data);
    }
    return data;
  }

  private static async encryptData(data: any): Promise<any> {
    // Simple encryption - in a real implementation, use proper encryption
    const dataString = JSON.stringify(data);
    return { encrypted: true, data: btoa(dataString) };
  }

  private static async decryptData(data: any): Promise<any> {
    if (data.encrypted) {
      return JSON.parse(atob(data.data));
    }
    return data;
  }

  private static async calculateChecksum(data: string): Promise<string> {
    // Simple checksum - in a real implementation, use a proper hash function
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString();
  }

  private static countRecords(data: any): number {
    let count = 0;
    for (const key in data) {
      if (Array.isArray(data[key])) {
        count += data[key].length;
      }
    }
    return count;
  }

  private static async storeBackupData(backupId: string, data: any): Promise<void> {
    localStorage.setItem(`backup_data_${backupId}`, JSON.stringify(data));
  }

  private static async loadBackupData(backupId: string): Promise<any> {
    const data = localStorage.getItem(`backup_data_${backupId}`);
    if (!data) {
      throw new Error('Backup data not found');
    }
    return JSON.parse(data);
  }

  private static saveBackupMetadata(metadata: BackupMetadata): void {
    const backups = this.getBackupMetadata();
    const existingIndex = backups.findIndex(b => b.id === metadata.id);
    
    if (existingIndex >= 0) {
      backups[existingIndex] = metadata;
    } else {
      backups.push(metadata);
    }

    localStorage.setItem(this.BACKUP_STORAGE_KEY, JSON.stringify(backups));
  }

  private static async validateBackupData(data: any): Promise<boolean> {
    // Basic validation - check if data has expected structure
    return data && typeof data === 'object';
  }

  private static async restoreDataByType(type: BackupType, data: any, overwrite: boolean): Promise<void> {
    switch (type) {
      case 'products':
        if (data.products) {
          localStorage.setItem('products', JSON.stringify(data.products));
        }
        break;
      case 'sales':
        if (data.sales) {
          localStorage.setItem('sales', JSON.stringify(data.sales));
        }
        break;
      case 'purchases':
        if (data.purchases) {
          localStorage.setItem('purchases', JSON.stringify(data.purchases));
        }
        break;
      case 'users':
        if (data.users) {
          localStorage.setItem('users', JSON.stringify(data.users));
        }
        break;
      case 'settings':
        if (data.settings) {
          localStorage.setItem('user_preferences', JSON.stringify(data.settings));
        }
        break;
      case 'audit_logs':
        if (data.auditLogs) {
          localStorage.setItem('audit_logs', JSON.stringify(data.auditLogs));
        }
        break;
      case 'full':
        // Restore all data types
        for (const key in data) {
          localStorage.setItem(key, JSON.stringify(data[key]));
        }
        break;
    }
  }
} 