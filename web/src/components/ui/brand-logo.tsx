import Image from 'next/image';

export function BrandLogo({ variant = 'compact', inverse = false }: { variant?: 'compact' | 'badge'; inverse?: boolean }) {
  const size = variant === 'badge' ? 96 : 40;
  return (
    <Image
      src={inverse ? '/brand/logo-inverse.svg' : '/brand/logo-primary.svg'}
      alt=""
      width={size}
      height={size}
      className={variant === 'badge' ? 'brand-badge' : 'brand-symbol'}
      unoptimized
    />
  );
}
