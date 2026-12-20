import Image from 'next/image'
import { cn } from '@/lib/utils'

/** 用户头像：设置过就显示自己的图片，没设置显示默认头像：火焰小悟空 */
export const DEFAULT_AVATAR = '/assets/avatars/default-monkey.webp'
export function Avatar({ src, size = 40, className }: { src?: string | null; size?: number; className?: string }) {
  if (src) return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} style={{ width: size, height: size }} className={cn('shrink-0 rounded-full border border-[#b0904b80] object-cover', className)} />
  )
  return <Image src={DEFAULT_AVATAR} alt="" width={size} height={size} style={{ width: size, height: size }} className={cn('shrink-0 rounded-full border border-[#b0904b80] object-cover', className)} />
}
