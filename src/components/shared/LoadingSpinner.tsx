interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  showBrand?: boolean;
}

export function LoadingSpinner({ size = 'md', showBrand = true }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'h-8 w-8',
    md: 'h-12 w-12',
    lg: 'h-16 w-16',
  };

  const brandSizeClasses = {
    sm: 'h-8',
    md: 'h-12',
    lg: 'h-16',
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-4">
      {showBrand && (
        <img src="/image.png" alt="TRIGGERS" className={brandSizeClasses[size]} />
      )}
      <div className={`animate-spin border-2 border-fire border-t-transparent rounded-full ${sizeClasses[size]}`}></div>
    </div>
  );
}
