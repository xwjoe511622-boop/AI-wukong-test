'use client'

import { DEFAULT_NAME, nameFor } from '@/lib/names'

/** 用户名：自己起的名字原样显示（不翻译）；没起名显示默认的「悟空召唤者」，颜色淡一点 */
export function UserName({ address, nickname, className = '' }: { address: string; nickname?: string | null; className?: string }) {
  const name = nameFor(address, nickname)
  return name ? <span className={`user-name ${className}`} title={name} data-no-i18n>{name}</span> : <span className={`user-name is-default ${className}`}>{DEFAULT_NAME}</span>
}
