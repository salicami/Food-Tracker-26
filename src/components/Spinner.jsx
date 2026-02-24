export default function Spinner({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  };

  return (
    <div
      className={`${sizes[size]} border-cream-300 border-t-brand-500 rounded-full animate-spin ${className}`}
    />
  );
}

export function FullPageSpinner() {
  return (
    <div className="flex items-center justify-center h-64">
      <Spinner size="lg" />
    </div>
  );
}

export function InlineSpinner({ text = 'Cargando...' }) {
  return (
    <div className="flex items-center gap-2 text-sm text-gray-400">
      <Spinner size="sm" />
      {text}
    </div>
  );
}
