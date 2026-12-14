import Image from 'next/image';

export function BrandLogo({ variant = 'compact' }: { variant?: 'compact' | 'badge' }) {
  const size = variant === 'badge' ? 96 : 40;
  return (
    <Image src="/brand/atom.svg" alt="" width={size} height={size} className={variant === 'badge' ? 'brand-badge' : 'brand-symbol'} unoptimized />
  );
}
