import { Share2, Facebook, Linkedin, Instagram, MessageCircle, Send, Mail } from 'lucide-react';

interface SocialChannelButtonRowProps {
  onChannelSelect: (channel: string) => void;
  selectedChannel: string | null;
}

const CHANNELS = [
  { key: 'x', name: 'X', icon: Share2, color: 'text-slate-400' },
  { key: 'linkedin', name: 'LinkedIn', icon: Linkedin, color: 'text-blue-400' },
  { key: 'facebook', name: 'Facebook', icon: Facebook, color: 'text-blue-500' },
  { key: 'instagram', name: 'Instagram', icon: Instagram, color: 'text-pink-400' },
  { key: 'whatsapp', name: 'WhatsApp', icon: MessageCircle, color: 'text-green-400' },
  { key: 'telegram', name: 'Telegram', icon: Send, color: 'text-blue-400' },
  { key: 'email_copy', name: 'Email', icon: Mail, color: 'text-slate-400' },
];

export function SocialChannelButtonRow({
  onChannelSelect,
  selectedChannel,
}: SocialChannelButtonRowProps) {
  return (
    <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
      {CHANNELS.map((channel) => {
        const Icon = channel.icon;
        const isSelected = selectedChannel === channel.key;

        return (
          <button
            key={channel.key}
            onClick={() => onChannelSelect(channel.key)}
            className={`flex flex-col items-center gap-2 p-3 rounded-lg border transition-all ${
              isSelected
                ? 'border-blue-500 bg-blue-900/20'
                : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
            }`}
          >
            <Icon className={`w-6 h-6 ${isSelected ? 'text-blue-400' : channel.color}`} />
            <span className="text-xs text-slate-300">{channel.name}</span>
          </button>
        );
      })}
    </div>
  );
}