import Image from 'next/image';

export function BrandLogo({ variant = 'compact' }: { variant?: 'compact' | 'badge' }) {
  if (variant === 'badge') {
    return (
      <Image
        src="/brand/manager-social-badge-256.webp"
        alt="Tâm Việt Taekwondo"
        width={96}
        height={96}
        className="brand-badge"
        unoptimized
      />
    );
  }

  return <Image src="/brand/manager-social-mark-128.png" alt="" width={40} height={40} className="brand-symbol" unoptimized />;
}
