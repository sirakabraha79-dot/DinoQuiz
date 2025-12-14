import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  className = '', 
  ...props 
}) => {
  const baseStyles = "font-bold py-3 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shadow-lg";
  
  const variants = {
    primary: "bg-dino-accent text-dino-dark hover:bg-orange-400 border-b-4 border-orange-700",
    secondary: "bg-dino-green text-white hover:bg-green-700 border-b-4 border-green-900",
    danger: "bg-red-600 text-white hover:bg-red-500 border-b-4 border-red-800",
    outline: "bg-transparent border-2 border-dino-light text-dino-light hover:bg-dino-light/10"
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};