import React from 'react';

interface LivesProps {
  current: number;
  max: number;
}

export const Lives: React.FC<LivesProps> = ({ current, max }) => {
  return (
    <div className="flex gap-0.5 md:gap-1 items-center bg-dino-dark/50 px-2 py-1 md:px-4 md:py-2 rounded-full border border-dino-brown transition-all">
      {Array.from({ length: max }).map((_, i) => (
        <span 
          key={i} 
          className={`text-sm md:text-2xl transition-all duration-500 ${i < current ? 'opacity-100 scale-100' : 'opacity-20 grayscale scale-75'}`}
        >
          ❤️
        </span>
      ))}
    </div>
  );
};