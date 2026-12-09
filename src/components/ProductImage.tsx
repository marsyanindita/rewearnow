import { useState } from 'react';
import { Shirt } from 'lucide-react';
import { GENERATED_IMAGES } from '../data/catalogMeta';

interface ProductImageProps {
  src?: string;
  preset?: string;
  alt: string;
  className?: string;
}

export function ProductImage({ src, preset, alt, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  const fallbackByPreset =
    (preset && GENERATED_IMAGES[preset as keyof typeof GENERATED_IMAGES]) || GENERATED_IMAGES.kemeja;
  const resolvedSrc = src && src.trim().length > 0 ? src : fallbackByPreset;

  if (failed || !resolvedSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F3F2EC] text-[#5C635A] p-6 text-center ${className}`}
      >
        <Shirt className="w-8 h-8 mb-2 opacity-60" strokeWidth={1.5} />
        <span className="text-xs font-medium text-[#5C635A] line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
