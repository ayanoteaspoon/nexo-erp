import { cn } from '@/lib/utils'
import { PROFILE } from '@/data/profile'

/** The signed-in user's avatar (placeholder image until auth exists). */
export function ProfileAvatar({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <img
      src={PROFILE.avatarUrl}
      alt=""
      width={size}
      height={size}
      className={cn('shrink-0 rounded-full object-cover ring-2 ring-surface-dim', className)}
      style={{ width: size, height: size }}
    />
  )
}
