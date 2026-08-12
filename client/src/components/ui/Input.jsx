import { forwardRef } from 'react';

export const Input = forwardRef(
  ({ label, error, helper, type = 'text', className = '', id, rightElement, leftElement, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-medium text-slate-600 mb-1.5"
          >
            {label}
          </label>
        )}
        <div className="relative">
          {leftElement && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              {leftElement}
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            type={type}
            className={`w-full rounded-lg border text-sm py-2 transition-colors
              focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500
              placeholder:text-slate-400
              ${error
                ? 'border-rose-400 bg-rose-50/30 text-rose-900'
                : 'border-slate-300 bg-white text-slate-900 hover:border-slate-400'
              }
              ${leftElement ? 'pl-9' : 'pl-3'}
              ${rightElement ? 'pr-10' : 'pr-3'}
              ${className}`}
            {...props}
          />
          {rightElement && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
              {rightElement}
            </div>
          )}
        </div>
        {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
        {helper && !error && <p className="mt-1 text-xs text-slate-400">{helper}</p>}
      </div>
    );
  }
);

export const Textarea = forwardRef(
  ({ label, error, helper, className = '', id, rows = 4, ...props }, ref) => {
    const textareaId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={textareaId} className="block text-xs font-medium text-slate-600 mb-1.5">
            {label}
          </label>
        )}
        <textarea
          id={textareaId}
          ref={ref}
          rows={rows}
          className={`w-full rounded-lg border text-sm px-3 py-2 transition-colors resize-y
            focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500
            placeholder:text-slate-400
            ${error
              ? 'border-rose-400 bg-rose-50/30 text-rose-900'
              : 'border-slate-300 bg-white text-slate-900 hover:border-slate-400'
            }
            ${className}`}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
        {helper && !error && <p className="mt-1 text-xs text-slate-400">{helper}</p>}
      </div>
    );
  }
);

export const Select = forwardRef(
  ({ label, error, helper, className = '', id, children, ...props }, ref) => {
    const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={selectId} className="block text-xs font-medium text-slate-600 mb-1.5">
            {label}
          </label>
        )}
        <select
          id={selectId}
          ref={ref}
          className={`w-full rounded-lg border text-sm px-3 py-2 transition-colors bg-white
            focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500
            ${error
              ? 'border-rose-400 text-rose-900'
              : 'border-slate-300 text-slate-900 hover:border-slate-400'
            }
            ${className}`}
          {...props}
        >
          {children}
        </select>
        {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
        {helper && !error && <p className="mt-1 text-xs text-slate-400">{helper}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';
Textarea.displayName = 'Textarea';
Select.displayName = 'Select';
