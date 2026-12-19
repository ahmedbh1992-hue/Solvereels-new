import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface MediaImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackClassName?: string;
}

export function MediaImage({ src, alt, className = '', fallbackClassName = '' }: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#1B1B22] via-[#131317] to-[#0A0A0C] text-zinc-500 ${className} ${fallbackClassName}`}
        aria-label={alt}
      >
        <ImageIcon className="w-6 h-6 opacity-50" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
