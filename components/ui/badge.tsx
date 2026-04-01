// Status Badge Component
// A small colored pill that shows status like "Pending", "Approved", etc.

import { cn } from '@/lib/utils'
import { STATUS_CONFIG } from '@/lib/constants'

interface BadgeProps {
  status: string
  className?: string
}

export function Badge({ status, className }: BadgeProps) {
  const config = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] ?? {
    label: status,
    bg: 'bg-gray-100',
    text: 'text-gray-800',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold',
        config.bg,
        config.text,
        className
      )}
    >
      {config.label}
    </span>
  )
}
