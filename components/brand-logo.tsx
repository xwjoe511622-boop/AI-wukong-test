import Image from 'next/image'
import { cn } from '@/lib/utils'

export const BRAND_LOGO_SRC = '/assets/ai-wukong-logo.webp'

export function BrandLogo({ className, preload = false }: { className?: string; preload?: boolean }) {
  return <Image src={BRAND_LOGO_SRC} alt="AI悟空" width={1875} height={839} unoptimized preload={preload} className={cn('block h-auto max-w-full object-contain', className)} />
}
