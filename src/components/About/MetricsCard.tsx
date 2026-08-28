import { useEffect, useState } from 'react';

interface MetricsCardProps {
  value: number;
  label: string;
  loading: boolean;
  prefix?: string;
  suffix?: string;
  aspirationalText?: string;
}

export function MetricsCard({ value, label, loading, prefix = '', suffix = '', aspirationalText }: MetricsCardProps) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!loading && value > 0) {
      let start = 0;
      const duration = 1500;
      const increment = value / (duration / 16);

      const timer = setInterval(() => {
        start += increment;
        if (start >= value) {
          setDisplayValue(value);
          clearInterval(timer);
        } else {
          setDisplayValue(Math.floor(start));
        }
      }, 16);

      return () => clearInterval(timer);
    }
  }, [value, loading]);

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toString();
  };

  return (
    <div className="p-8 border border-[rgba(245,240,232,0.08)] hover:border-fire transition-all hover:bg-[rgba(255,59,31,0.02)]">
      {loading ? (
        <div className="animate-pulse">
          <div className="h-12 bg-[rgba(245,240,232,0.1)] mb-3 rounded"></div>
          <div className="h-4 bg-[rgba(245,240,232,0.05)] rounded w-3/4"></div>
        </div>
      ) : value === 0 && aspirationalText ? (
        <>
          <span className="font-barlow-condensed font-bold text-5xl text-mist leading-none block mb-2">
            {aspirationalText}
          </span>
          <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-mist block">
            {label}
          </span>
        </>
      ) : (
        <>
          <span className="font-barlow-condensed font-bold text-5xl text-fire leading-none block mb-2">
            {prefix}{formatNumber(displayValue)}{suffix}
          </span>
          <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-mist block">
            {label}
          </span>
        </>
      )}
    </div>
  );
}
