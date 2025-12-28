import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { WarehouseProvider } from './contexts/WarehouseContext';
import Layout from './components/Layout';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Sales from './components/Sales';
import Inventory from './components/Inventory';
import Purchase from './components/Purchase';
import Customers from './components/Customers';
import Suppliers from './components/Suppliers';
import Reports from './components/Reports';
import AdvancedAnalytics from './components/AdvancedAnalytics';
import UserProfile from './components/UserProfile';
import Settings from './components/Settings';
import ExpenseManagement from './components/ExpenseManagement';
import WarehouseManagement from './components/WarehouseManagement';

// Accounting Components
import AccountingDashboard from './components/AccountingDashboard';
import ChartOfAccounts from './components/ChartOfAccounts';
import JournalEntries from './components/JournalEntries';
import GeneralLedger from './components/GeneralLedger';
import FinancialStatements from './components/FinancialStatements';
import TrialBalance from './components/TrialBalance';
import TaxReports from './components/TaxReports';
import AuditTrail from './components/AuditTrail';

import AdministrationPanel from './components/AdministrationPanel';
import ReturnManagement from './components/ReturnManagement';
import ReturnHistory from './components/ReturnHistory';
import ReturnReports from './components/ReturnReports';
import InventorySalesRelationship from './components/InventorySalesRelationship';

// Protected Route Component with Layout
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="text-sm text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Layout>
      {children}
    </Layout>
  );
};

// Main App Component
const AppContent: React.FC = () => {
  const { user } = useAuth();

  return (
    <Router>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/dashboard" replace /> : <Login />}
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sales"
          element={
            <ProtectedRoute>
              <Sales />
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory"
          element={
            <ProtectedRoute>
              <Inventory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/purchase"
          element={
            <ProtectedRoute>
              <Purchase />
            </ProtectedRoute>
          }
        />
        <Route
          path="/expenses"
          element={
            <ProtectedRoute>
              <ExpenseManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/warehouses"
          element={
            <ProtectedRoute>
              <WarehouseManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <ProtectedRoute>
              <Reports />
            </ProtectedRoute>
          }
        />
        <Route
          path="/advanced-dashboard"
          element={
            <ProtectedRoute>
              <AdvancedAnalytics />
            </ProtectedRoute>
          }
        />
        <Route
          path="/advanced-analytics"
          element={
            <ProtectedRoute>
              <AdvancedAnalytics />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <UserProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />

        <Route
          path="/administration-panel"
          element={
            <ProtectedRoute>
              <AdministrationPanel />
            </ProtectedRoute>
          }
        />
        <Route
          path="/customers"
          element={
            <ProtectedRoute>
              <Customers />
            </ProtectedRoute>
          }
        />
        <Route
          path="/suppliers"
          element={
            <ProtectedRoute>
              <Suppliers />
            </ProtectedRoute>
          }
        />

        <Route
          path="/returns"
          element={
            <ProtectedRoute>
              <ReturnManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/return-history"
          element={
            <ProtectedRoute>
              <ReturnHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/return-reports"
          element={
            <ProtectedRoute>
              <ReturnReports />
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory-sales-relationship"
          element={
            <ProtectedRoute>
              <InventorySalesRelationship />
            </ProtectedRoute>
          }
        />

        {/* Accounting Routes */}
        <Route
          path="/accounting"
          element={
            <ProtectedRoute>
              <AccountingDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/accounting/chart-of-accounts"
          element={
            <ProtectedRoute>
              <ChartOfAccounts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/accounting/journal-entries"
          element={
            <ProtectedRoute>
              <JournalEntries />
            </ProtectedRoute>
          }
        />
        <Route
          path="/accounting/general-ledger"
          element={
            <ProtectedRoute>
              <GeneralLedger />
            </ProtectedRoute>
          }
        />
        <Route
          path="/accounting/financial-statements"
          element={
            <ProtectedRoute>
              <FinancialStatements />
            </ProtectedRoute>
          }
        />
        <Route
          path="/accounting/trial-balance"
          element={
            <ProtectedRoute>
              <TrialBalance />
            </ProtectedRoute>
          }
        />
        <Route
          path="/accounting/tax-reports"
          element={
            <ProtectedRoute>
              <TaxReports />
            </ProtectedRoute>
          }
        />
        <Route
          path="/accounting/audit-trail"
          element={
            <ProtectedRoute>
              <AuditTrail />
            </ProtectedRoute>
          }
        />

        <Route
          path="/"
          element={<Navigate to="/dashboard" replace />}
        />
        <Route
          path="*"
          element={<Navigate to="/dashboard" replace />}
        />
      </Routes>
      <footer className="app-footer">
        <span>© {new Date().getFullYear()} Afya Club POS. All rights reserved.</span>
      </footer>
    </Router>
  );
};

// Root App Component with Providers
const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <WarehouseProvider>
          <AppContent />
        </WarehouseProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
