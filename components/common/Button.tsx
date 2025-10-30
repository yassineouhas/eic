
import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'warning' | 'cyan';
  children: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({ children, variant = 'primary', className = '', ...props }) => {
  const baseClasses = 'px-4 py-2 rounded-md font-semibold text-white transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
  
  const variantClasses = {
    primary: 'bg-primary-blue hover:bg-blue-600 focus:ring-blue-500',
    secondary: 'bg-gray-action text-white hover:bg-gray-700 focus:ring-gray-600',
    danger: 'bg-red-action hover:bg-red-600 focus:ring-red-500',
    warning: 'bg-yellow-400 text-gray-800 hover:bg-yellow-500 focus:ring-yellow-400',
    cyan: 'bg-cyan hover:bg-cyan-600 focus:ring-cyan-500',
  };

  return (
    <button className={`${baseClasses} ${variantClasses[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

export default Button;
