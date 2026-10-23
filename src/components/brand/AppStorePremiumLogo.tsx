import React from 'react';

interface AppStorePremiumLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  className?: string;
}

export const AppStorePremiumLogo: React.FC<AppStorePremiumLogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = '',
}) => {
  const sizeMap = {
    xs: { icon: 'w-6 h-6', text: 'text-xs', sub: 'text-[7px]' },
    sm: { icon: 'w-8 h-8', text: 'text-sm', sub: 'text-[8px]' },
    md: { icon: 'w-10 h-10', text: 'text-base', sub: 'text-[9px]' },
    lg: { icon: 'w-14 h-14', text: 'text-xl', sub: 'text-[10px]' },
    xl: { icon: 'w-20 h-20', text: 'text-2xl', sub: 'text-xs' },
  };

  const { icon, text, sub } = sizeMap[size] || sizeMap.md;

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Premium Original Emblem */}
      <div className={`relative ${icon} shrink-0 rounded-2xl overflow-hidden shadow-md shadow-amber-500/10 border border-amber-500/30 bg-slate-950 transition-transform duration-200 group-hover:scale-105`}>
        <img
          src="/icon.svg"
          alt="App Store Premium"
          className="w-full h-full object-cover"
        />
        {/* Glow ambient highlight */}
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-amber-400/10 to-transparent pointer-events-none" />
      </div>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className={`font-extrabold ${text} tracking-tight text-slate-900 dark:text-white`}>
              App Store
            </span>
            <span className={`font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 text-slate-950 font-sans shadow-xs ${sub}`}>
              Premium
            </span>
          </div>
          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium tracking-wide mt-0.5 hidden sm:block">
            Marketplace Digital
          </span>
        </div>
      )}
    </div>
  );
};
