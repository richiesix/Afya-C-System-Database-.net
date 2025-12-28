import axios from 'axios';

// Types
export interface ChartOfAccounts {
  id: string;
  accountCode: string;
  accountName: string;
  accountType: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';
  parentAccount?: string;
  description?: string;
  isActive: boolean;
  balance: number;
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  entryNumber: string;
  date: string;
  description: string;
  reference: string;
  totalDebit: number;
  totalCredit: number;
  status: 'Draft' | 'Posted' | 'Void';
  entries: JournalEntryLine[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntryLine {
  id: string;
  accountId: string;
  accountName: string;
  debit: number;
  credit: number;
  description: string;
}

export interface GeneralLedger {
  id: string;
  accountId: string;
  accountName: string;
  accountCode: string;
  date: string;
  reference: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
  entryType: 'Journal' | 'Invoice' | 'Payment' | 'Adjustment';
}

export interface TrialBalance {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  debitBalance: number;
  creditBalance: number;
  netBalance: number;
}

export interface FinancialStatement {
  period: string;
  revenue: number;
  expenses: number;
  grossProfit: number;
  netIncome: number;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  cashFlow: {
    operating: number;
    investing: number;
    financing: number;
    netChange: number;
  };
}

export interface AccountReconciliation {
  id: string;
  accountId: string;
  accountName: string;
  statementDate: string;
  statementBalance: number;
  bookBalance: number;
  difference: number;
  status: 'Pending' | 'Reconciled' | 'Discrepancy';
  notes: string;
  reconciledBy: string;
  reconciledAt: string;
}

export interface TaxReport {
  period: string;
  totalRevenue: number;
  totalExpenses: number;
  taxableIncome: number;
  taxRate: number;
  taxAmount: number;
  deductions: number;
  netTax: number;
}

// Service
class AccountingService {
  private baseURL = '/api/accounting';

  // Chart of Accounts
  async getChartOfAccounts(): Promise<ChartOfAccounts[]> {
    const response = await axios.get(`${this.baseURL}/chart-of-accounts`);
    return response.data;
  }

  async createAccount(account: Partial<ChartOfAccounts>): Promise<ChartOfAccounts> {
    const response = await axios.post(`${this.baseURL}/chart-of-accounts`, account);
    return response.data;
  }

  async updateAccount(id: string, account: Partial<ChartOfAccounts>): Promise<ChartOfAccounts> {
    const response = await axios.put(`${this.baseURL}/chart-of-accounts/${id}`, account);
    return response.data;
  }

  async deleteAccount(id: string): Promise<void> {
    await axios.delete(`${this.baseURL}/chart-of-accounts/${id}`);
  }

  // Journal Entries
  async getJournalEntries(filters?: {
    startDate?: string;
    endDate?: string;
    status?: string;
    accountId?: string;
  }): Promise<JournalEntry[]> {
    const response = await axios.get(`${this.baseURL}/journal-entries`, { params: filters });
    return response.data;
  }

  async getJournalEntry(id: string): Promise<JournalEntry> {
    const response = await axios.get(`${this.baseURL}/journal-entries/${id}`);
    return response.data;
  }

  async createJournalEntry(entry: Partial<JournalEntry>): Promise<JournalEntry> {
    const response = await axios.post(`${this.baseURL}/journal-entries`, entry);
    return response.data;
  }

  async updateJournalEntry(id: string, entry: Partial<JournalEntry>): Promise<JournalEntry> {
    const response = await axios.put(`${this.baseURL}/journal-entries/${id}`, entry);
    return response.data;
  }

  async postJournalEntry(id: string): Promise<void> {
    await axios.post(`${this.baseURL}/journal-entries/${id}/post`);
  }

  async voidJournalEntry(id: string): Promise<void> {
    await axios.post(`${this.baseURL}/journal-entries/${id}/void`);
  }

  // General Ledger
  async getGeneralLedger(filters?: {
    startDate?: string;
    endDate?: string;
    accountId?: string;
    entryType?: string;
  }): Promise<GeneralLedger[]> {
    const response = await axios.get(`${this.baseURL}/general-ledger`, { params: filters });
    return response.data;
  }

  async getAccountLedger(accountId: string, startDate?: string, endDate?: string): Promise<GeneralLedger[]> {
    const response = await axios.get(`${this.baseURL}/general-ledger/account/${accountId}`, {
      params: { startDate, endDate }
    });
    return response.data;
  }

  // Trial Balance
  async getTrialBalance(date?: string): Promise<TrialBalance[]> {
    const response = await axios.get(`${this.baseURL}/trial-balance`, { params: { date } });
    return response.data;
  }

  // Financial Statements
  async getIncomeStatement(startDate: string, endDate: string): Promise<FinancialStatement> {
    const response = await axios.get(`${this.baseURL}/financial-statements/income`, {
      params: { startDate, endDate }
    });
    return response.data;
  }

  async getBalanceSheet(date: string): Promise<FinancialStatement> {
    const response = await axios.get(`${this.baseURL}/financial-statements/balance-sheet`, {
      params: { date }
    });
    return response.data;
  }

  async getCashFlowStatement(startDate: string, endDate: string): Promise<FinancialStatement> {
    const response = await axios.get(`${this.baseURL}/financial-statements/cash-flow`, {
      params: { startDate, endDate }
    });
    return response.data;
  }

  // Account Reconciliation
  async getAccountReconciliations(accountId?: string): Promise<AccountReconciliation[]> {
    const response = await axios.get(`${this.baseURL}/reconciliations`, { params: { accountId } });
    return response.data;
  }

  async createReconciliation(reconciliation: Partial<AccountReconciliation>): Promise<AccountReconciliation> {
    const response = await axios.post(`${this.baseURL}/reconciliations`, reconciliation);
    return response.data;
  }

  async updateReconciliation(id: string, reconciliation: Partial<AccountReconciliation>): Promise<AccountReconciliation> {
    const response = await axios.put(`${this.baseURL}/reconciliations/${id}`, reconciliation);
    return response.data;
  }

  // Tax Reports
  async getTaxReport(period: string): Promise<TaxReport> {
    const response = await axios.get(`${this.baseURL}/tax-reports`, { params: { period } });
    return response.data;
  }

  // Analytics and Reports
  async getAccountingAnalytics(period: string): Promise<any> {
    const response = await axios.get(`${this.baseURL}/analytics`, { params: { period } });
    return response.data;
  }

  async exportReport(reportType: string, format: 'pdf' | 'excel' | 'csv', filters?: any): Promise<Blob> {
    const response = await axios.get(`${this.baseURL}/export/${reportType}`, {
      params: { format, ...filters },
      responseType: 'blob'
    });
    return response.data;
  }

  // Audit Trail
  async getAuditTrail(filters?: {
    startDate?: string;
    endDate?: string;
    userId?: string;
    action?: string;
  }): Promise<any[]> {
    const response = await axios.get(`${this.baseURL}/audit-trail`, { params: filters });
    return response.data;
  }
}

export default new AccountingService(); 