import React, { useState, useEffect, useCallback } from 'react';
import { ReturnService } from '../services/returnService';
import { Return, ReturnFilter, ReturnReason } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
const ReturnHistory: React.FC = () => {
  const [returns, setReturns] = useState<Return[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ReturnFilter>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'customer' | 'amount' | 'status'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedReturn, setSelectedReturn] = useState<Return | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  // Load returns
  const loadReturns = useCallback(async () => {
    try {
      setLoading(true);
      const returnsData = await ReturnService.getReturns(filter);
      setReturns(returnsData);
    } catch (error) {
      console.error('Error loading returns:', error);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadReturns();
  }, [loadReturns]);

  // Filter and sort returns
  const filteredAndSortedReturns = returns
    .filter(ret => {
      if (!searchTerm) return true;
      return (
        ret.returnNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ret.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ret.status.toLowerCase().includes(searchTerm.toLowerCase())
      );
    })
    .sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'date':
          comparison = new Date(a.returnDate).getTime() - new Date(b.returnDate).getTime();
          break;
        case 'customer':
          comparison = a.customerName.localeCompare(b.customerName);
          break;
        case 'amount':
          comparison = a.refundAmount - b.refundAmount;
          break;
        case 'status':
          comparison = a.status.localeCompare(b.status);
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  // Get status badge
  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { color: 'bg-yellow-100 text-yellow-800', label: 'Pending' },
      approved: { color: 'bg-green-100 text-green-800', label: 'Approved' },
      rejected: { color: 'bg-red-100 text-red-800', label: 'Rejected' },
      completed: { color: 'bg-blue-100 text-blue-800', label: 'Completed' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    );
  };

  // Get reason label
  const getReasonLabel = (reason: ReturnReason) => {
    const reasonLabels: Record<ReturnReason, string> = {
      defective_product: 'Defective Product',
      wrong_item: 'Wrong Item',
      expired_product: 'Expired Product',
      damaged_during_transport: 'Damaged During Transport',
      customer_change_of_mind: 'Customer Change of Mind',
      allergic_reaction: 'Allergic Reaction',
      side_effects: 'Side Effects',
      quality_issue: 'Quality Issue',
      other: 'Other'
    };
    return reasonLabels[reason];
  };

  // Export returns
  const handleExport = async (format: 'json' | 'csv') => {
    try {
      const data = await ReturnService.exportReturns(filter, format);
      const blob = new Blob([data], {
        type: format === 'csv' ? 'text/csv' : 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `returns-${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting returns:', error);
      alert('Failed to export returns. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Return History</h1>
          <p className="text-slate-600">View and manage all customer returns with detailed history</p>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                value={filter.startDate || ''}
                onChange={(e) => setFilter(prev => ({ ...prev, startDate: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">End Date</label>
              <input
                type="date"
                value={filter.endDate || ''}
                onChange={(e) => setFilter(prev => ({ ...prev, endDate: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select
                value={filter.status || ''}
                onChange={(e) => setFilter(prev => ({ ...prev, status: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-500"
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Return Reason</label>
              <select
                value={filter.returnReason || ''}
                onChange={(e) => setFilter(prev => ({ ...prev, returnReason: e.target.value as ReturnReason }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-500"
              >
                <option value="">All Reasons</option>
                <option value="defective_product">Defective Product</option>
                <option value="wrong_item">Wrong Item</option>
                <option value="expired_product">Expired Product</option>
                <option value="damaged_during_transport">Damaged During Transport</option>
                <option value="customer_change_of_mind">Customer Change of Mind</option>
                <option value="allergic_reaction">Allergic Reaction</option>
                <option value="side_effects">Side Effects</option>
                <option value="quality_issue">Quality Issue</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex-1 max-w-md">
              <label className="block text-sm font-medium text-slate-700 mb-1">Search</label>
              <input
                type="text"
                placeholder="Search by return number, customer, or status..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-500"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setFilter({})}
                className="px-4 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-700 transition-colors"
              >
                Clear Filters
              </button>
              <div className="relative">
                <select
                  value={`${sortBy}-${sortOrder}`}
                  onChange={(e) => {
                    const [newSortBy, newSortOrder] = e.target.value.split('-') as [any, any];
                    setSortBy(newSortBy);
                    setSortOrder(newSortOrder);
                  }}
                  className="px-4 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-500"
                >
                  <option value="date-desc">Date (Newest)</option>
                  <option value="date-asc">Date (Oldest)</option>
                  <option value="customer-asc">Customer (A-Z)</option>
                  <option value="customer-desc">Customer (Z-A)</option>
                  <option value="amount-desc">Amount (High-Low)</option>
                  <option value="amount-asc">Amount (Low-High)</option>
                  <option value="status-asc">Status (A-Z)</option>
                  <option value="status-desc">Status (Z-A)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Export Controls */}
        <div className="mb-6 flex justify-between items-center">
          <div className="text-sm text-slate-600">
            Showing {filteredAndSortedReturns.length} of {returns.length} returns
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handleExport('csv')}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
            >
              Export CSV
            </button>
            <button
              onClick={() => handleExport('json')}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Export JSON
            </button>
          </div>
        </div>

        {/* Returns Table */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Return #
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Items
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Processed By
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {filteredAndSortedReturns.map((ret) => (
                  <tr key={ret.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                      {ret.returnNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                      {ret.customerName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                      {formatDate(ret.returnDate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(ret.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                      {ret.items.length} item{ret.items.length !== 1 ? 's' : ''}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                      {formatCurrency(ret.refundAmount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                      {ret.processedBy || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => {
                          setSelectedReturn(ret);
                          setShowDetailsModal(true);
                        }}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredAndSortedReturns.length === 0 && (
            <div className="text-center py-12">
              <p className="text-slate-500">No returns found matching your criteria</p>
            </div>
          )}
        </div>
      </div>

      {/* Return Details Modal */}
      {showDetailsModal && selectedReturn && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-slate-800">Return Details</h2>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div className="space-y-6">
              {/* Return Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-medium text-slate-800 mb-4">Return Information</h3>
                  <div className="space-y-3">
                    <div>
                      <span className="text-sm font-medium text-slate-600">Return Number:</span>
                      <p className="text-slate-800">{selectedReturn.returnNumber}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-slate-600">Customer:</span>
                      <p className="text-slate-800">{selectedReturn.customerName}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-slate-600">Original Sale ID:</span>
                      <p className="text-slate-800">#{selectedReturn.originalSaleId}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-slate-600">Date:</span>
                      <p className="text-slate-800">{formatDate(selectedReturn.returnDate)}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-slate-600">Status:</span>
                      <div className="mt-1">{getStatusBadge(selectedReturn.status)}</div>
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-medium text-slate-800 mb-4">Financial Information</h3>
                  <div className="space-y-3">
                    <div>
                      <span className="text-sm font-medium text-slate-600">Total Amount:</span>
                      <p className="text-slate-800">{formatCurrency(selectedReturn.totalAmount)}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-slate-600">Refund Amount:</span>
                      <p className="text-slate-800">{formatCurrency(selectedReturn.refundAmount)}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-slate-600">Refund Method:</span>
                      <p className="text-slate-800 capitalize">{selectedReturn.refundMethod}</p>
                    </div>
                    {selectedReturn.processedBy && (
                      <div>
                        <span className="text-sm font-medium text-slate-600">Processed By:</span>
                        <p className="text-slate-800">{selectedReturn.processedBy}</p>
                      </div>
                    )}
                    {selectedReturn.processedDate && (
                      <div>
                        <span className="text-sm font-medium text-slate-600">Processed Date:</span>
                        <p className="text-slate-800">{formatDate(selectedReturn.processedDate)}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Return Items */}
              <div>
                <h3 className="text-lg font-medium text-slate-800 mb-4">Return Items</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                          Product
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                          Quantity
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                          Price
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                          Reason
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                          Condition
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                          Notes
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                      {selectedReturn.items.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-900">
                            {item.productName}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-900">
                            {item.quantity}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-900">
                            {formatCurrency(item.originalPrice)}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-900">
                            {getReasonLabel(item.returnReason)}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-900 capitalize">
                            {item.condition}
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-900">
                            {item.notes || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Notes */}
              {selectedReturn.notes && (
                <div>
                  <h3 className="text-lg font-medium text-slate-800 mb-4">General Notes</h3>
                  <p className="text-slate-700 bg-slate-50 p-4 rounded-md">
                    {selectedReturn.notes}
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-4 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-700 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReturnHistory; 