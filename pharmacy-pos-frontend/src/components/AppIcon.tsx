import React, { useState } from 'react';

interface AppIconProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const AppIcon: React.FC<AppIconProps> = ({ size = 'md', className = '' }) => {
  const [imageError, setImageError] = useState(false);

  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-7 h-7 lg:w-8 lg:h-8',
    lg: 'w-10 h-10 lg:w-12 lg:h-12'
  };

  const textSizes = {
    sm: 'text-xs',
    md: 'text-xs lg:text-sm',
    lg: 'text-sm lg:text-base'
  };

  return (
    <div className={`${sizeClasses[size]} bg-blue-600 rounded-lg flex items-center justify-center overflow-hidden ${className}`}>
      {!imageError ? (
        <img 
          src={process.env.PUBLIC_URL + '/AFYAC sysstem database.ico'} 
          alt="Afya Club POS" 
          className="w-full h-full object-contain"
          onError={() => setImageError(true)}
        />
      ) : (
        <span className={`text-white font-bold ${textSizes[size]}`}>A</span>
      )}
    </div>
  );
};

export default AppIcon; 