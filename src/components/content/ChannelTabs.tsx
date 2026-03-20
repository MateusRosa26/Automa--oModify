'use client'

const CHANNELS = [
  { value: 'all', label: 'Todos' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'tiktok', label: 'TikTok' },
] as const

interface ChannelTabsProps {
  selected: string
  onChange: (channel: string) => void
}

export function ChannelTabs({ selected, onChange }: ChannelTabsProps) {
  return (
    <div className="flex gap-1 bg-secondary rounded-lg p-0.5">
      {CHANNELS.map(ch => (
        <button
          key={ch.value}
          onClick={() => onChange(ch.value)}
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
            selected === ch.value
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {ch.label}
        </button>
      ))}
    </div>
  )
}
