import React, { useState, useEffect } from 'react';
import { useAccessibility } from '../hooks/useAccessibility';
import AccessibleButton from './AccessibleButton';

interface FormField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'password' | 'number' | 'tel' | 'textarea' | 'select';
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  value?: string | number;
  onChange?: (value: string) => void;
  error?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
}

interface AccessibleFormProps {
  fields: FormField[];
  onSubmit: (data: Record<string, any>) => void;
  submitLabel?: string;
  loading?: boolean;
  className?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
  initialValues?: Record<string, any>;
}

const AccessibleForm: React.FC<AccessibleFormProps> = ({
  fields,
  onSubmit,
  submitLabel = 'Submit',
  loading = false,
  className = '',
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedby,
  initialValues
}) => {
  const { announceFormErrors, announceFormSuccess, announceError } = useAccessibility();
  const [formData, setFormData] = useState<Record<string, any>>(initialValues || {});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Update form data when initialValues change
  useEffect(() => {
    if (initialValues) {
      setFormData(initialValues);
      setErrors({});
      setTouched({});
    }
  }, [initialValues]);

  const handleInputChange = (name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleBlur = (name: string) => {
    setTouched(prev => ({ ...prev, [name]: true }));
  };

  const validateField = (name: string, value: any): string => {
    const field = fields.find(f => f.name === name);
    if (!field) return '';

    if (field.required && !value) {
      return `${field.label} is required`;
    }

    if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return 'Please enter a valid email address';
    }

    if (field.type === 'number' && value && isNaN(Number(value))) {
      return 'Please enter a valid number';
    }

    return '';
  };

  const validateForm = (): Record<string, string> => {
    const newErrors: Record<string, string> = {};
    
    fields.forEach(field => {
      const error = validateField(field.name, formData[field.name]);
      if (error) {
        newErrors[field.name] = error;
      }
    });

    return newErrors;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const newErrors = validateForm();
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      announceFormErrors(newErrors);
      return;
    }

    try {
      onSubmit(formData);
      announceFormSuccess('Form submitted successfully');
    } catch (error) {
      announceError('Failed to submit form');
    }
  };

  const renderField = (field: FormField) => {
    const fieldId = `field-${field.name}`;
    const errorId = `error-${field.name}`;
    const hasError = !!errors[field.name];

    const commonClasses = "w-full px-4 py-3 border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400";
    const errorClasses = hasError ? "border-red-300 dark:border-red-500 focus:ring-red-500 focus:border-red-500" : "border-gray-300 dark:border-gray-600";

    const ariaAttributes = {
      'aria-describedby': hasError ? errorId : field['aria-describedby'],
      'aria-invalid': hasError,
      'aria-required': field.required
    };

    switch (field.type) {
      case 'textarea':
        return (
          <textarea
            id={fieldId}
            name={field.name}
            placeholder={field.placeholder}
            value={formData[field.name] || ''}
            onChange={(e) => handleInputChange(field.name, e.target.value)}
            onBlur={() => handleBlur(field.name)}
            className={`${commonClasses} ${errorClasses} resize-none`}
            rows={4}
            required={field.required}
            {...ariaAttributes}
          />
        );

      case 'select':
        return (
          <select
            id={fieldId}
            name={field.name}
            value={formData[field.name] || ''}
            onChange={(e) => handleInputChange(field.name, e.target.value)}
            onBlur={() => handleBlur(field.name)}
            className={`${commonClasses} ${errorClasses}`}
            required={field.required}
            {...ariaAttributes}
          >
            <option value="">{field.placeholder || `Select ${field.label}`}</option>
            {field.options?.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );

      default:
        return (
          <input
            id={fieldId}
            type={field.type}
            name={field.name}
            placeholder={field.placeholder}
            value={formData[field.name] || ''}
            onChange={(e) => handleInputChange(field.name, e.target.value)}
            onBlur={() => handleBlur(field.name)}
            className={`${commonClasses} ${errorClasses}`}
            required={field.required}
            {...ariaAttributes}
          />
        );
    }
  };

  return (
    <form 
      onSubmit={handleSubmit} 
      className={`space-y-6 ${className}`}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedby}
      noValidate
    >
      {fields.map((field) => {
        const fieldId = `field-${field.name}`;
        const errorId = `error-${field.name}`;
        const hasError = !!errors[field.name];

        return (
          <div key={field.name} className="space-y-2">
            <label 
              htmlFor={fieldId} 
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              {field.label}
              {field.required && <span className="text-red-500 ml-1" aria-label="required">*</span>}
            </label>
            
            {renderField(field)}
            
            {hasError && touched[field.name] && (
              <p 
                id={errorId}
                className="text-sm text-red-600 dark:text-red-400" 
                role="alert"
                aria-live="polite"
              >
                {errors[field.name]}
              </p>
            )}
          </div>
        );
      })}

      <AccessibleButton
        type="submit"
        disabled={loading}
        loading={loading}
        variant="primary"
        size="lg"
        className="w-full"
        aria-label={loading ? 'Submitting form...' : submitLabel}
      >
        {submitLabel}
      </AccessibleButton>
    </form>
  );
};

export default AccessibleForm; 