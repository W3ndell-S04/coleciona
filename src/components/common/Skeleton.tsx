import React from 'react';

export const CardSkeleton: React.FC = () => {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden animate-pulse">
      <div className="w-full h-52 bg-zinc-200 dark:bg-zinc-800" />
      <div className="p-4 space-y-3">
        <div className="flex justify-between items-center">
          <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-20" />
          <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-16" />
        </div>
        <div className="h-6 bg-zinc-200 dark:bg-zinc-800 rounded w-3/4" />
        <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-1/2" />
        <div className="pt-2 flex justify-between items-center border-t border-zinc-100 dark:border-zinc-800">
          <div className="h-5 bg-zinc-200 dark:bg-zinc-800 rounded w-24" />
          <div className="h-8 bg-zinc-200 dark:bg-zinc-800 rounded-lg w-8" />
        </div>
      </div>
    </div>
  );
};

export const TableSkeleton: React.FC = () => {
  return (
    <div className="space-y-3 animate-pulse">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="h-16 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl" />
      ))}
    </div>
  );
};
