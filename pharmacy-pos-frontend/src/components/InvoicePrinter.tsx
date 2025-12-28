import React from 'react';
import { Sale, Product } from '../types';

interface InvoicePrinterProps {
  sale: Sale;
  products: Product[];
  customer?: { name: string; phone?: string };
  onClose: () => void;
  isOpen: boolean;
}

const InvoicePrinter: React.FC<InvoicePrinterProps> = ({ 
  sale, 
  products, 
  customer, 
  onClose, 
  isOpen 
}) => {
  const formatCurrency = (amount: number) => {
  const formattedNumber = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(Math.round(amount));
  
  return `Tsh ${formattedNumber}`;
};

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const printInvoice = () => {
    const printContent = document.getElementById('invoice-content');
    if (printContent) {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Invoice #${sale.saleID}</title>
              <style>
                body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
                .header { text-align: center; margin-bottom: 30px; }
                .invoice-title { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
                .invoice-details { margin-bottom: 20px; }
                .customer-info { margin-bottom: 20px; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background-color: #f8f9fa; }
                .total-row { font-weight: bold; }
                .footer { margin-top: 30px; text-align: center; font-size: 12px; }
                @media print { body { margin: 0; } }
              </style>
            </head>
            <body>
              ${printContent.innerHTML}
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Invoice Preview</h2>
          <div className="flex gap-2">
            <button
              onClick={printInvoice}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              🖨️ Print Invoice
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
            >
              Close
            </button>
          </div>
        </div>

        <div id="invoice-content" className="bg-white p-6 border rounded-lg">
          {/* Header */}
          <div className="header">
            <div className="invoice-title">Afya Club POS</div>
            <div>123 Main Street, City, State 12345</div>
            <div>Phone: (555) 123-4567</div>
            <div>Email: info@pharmacypos.com</div>
          </div>

          {/* Invoice Details */}
          <div className="invoice-details">
            <div className="flex justify-between">
              <div>
                <strong>Invoice #:</strong> {sale.saleID}
              </div>
              <div>
                <strong>Date:</strong> {formatDate(sale.date)}
              </div>
            </div>
          </div>

          {/* Customer Info */}
          {customer && (
            <div className="customer-info">
              <strong>Customer:</strong> {customer.name}
              {customer.phone && <div>Phone: {customer.phone}</div>}
            </div>
          )}

          {/* Items Table */}
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {sale.saleItems.map((item, index) => (
                <tr key={index}>
                  <td>{item.productName}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCurrency(item.unitPrice)}</td>
                  <td>{formatCurrency(item.totalPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="text-right">
            <div className="mb-2">
              <strong>Subtotal:</strong> {formatCurrency(sale.saleItems.reduce((sum, item) => sum + item.totalPrice, 0))}
            </div>
            {sale.discount > 0 && (
              <div className="mb-2 text-red-600">
                <strong>Discount ({sale.discount}%):</strong> -{formatCurrency((sale.saleItems.reduce((sum, item) => sum + item.totalPrice, 0) * sale.discount) / 100)}
              </div>
            )}
            <div className="text-lg font-bold">
              <strong>Total:</strong> {formatCurrency(sale.totalAmount)}
            </div>
          </div>

          {/* Footer */}
          <div className="footer">
            <p>Thank you for your purchase!</p>
            <p>Please keep this receipt for your records.</p>
            <p>For questions or concerns, please contact us.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoicePrinter; 