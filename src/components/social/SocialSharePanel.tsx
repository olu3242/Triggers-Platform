import { useState } from 'react';
import { Share2, Copy, Check } from 'lucide-react';
import { SocialChannelButtonRow } from './SocialChannelButtonRow';
import { SharePreviewCard } from './SharePreviewCard';
import { SocialGuardrailNotice } from './SocialGuardrailNotice';
import { supabase } from '../../lib/supabase';

interface SocialSharePanelProps {
  ideaId: string;
  ideaTitle: string;
  ideaDescription: string;
  shareType?: string;
}

export function SocialSharePanel({
  ideaId,
  ideaTitle,
  ideaDescription,
  shareType = 'trigger_launch',
}: SocialSharePanelProps) {
  const [shareText, setShareText] = useState('');
  const [copied, setCopied] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<string | null>(null);

  const generateShareText = (channel: string) => {
    const baseUrl = window.location.origin;
    const ideaUrl = `${baseUrl}/ideas/${ideaId}`;

    let text = '';

    if (shareType === 'trigger_launch') {
      text = `A new Trigger is live on TRIGGERS\n\n${ideaTitle}\n\nThis lawful, constructive initiative is now active. Explore the idea, follow its progress, and support meaningful coordinated action.\n\n${ideaUrl}`;
    } else if (shareType === 'community_support') {
      text = `Join the movement\n\n${ideaTitle}\n\nSupport this lawful, constructive initiative by following its progress, contributing expertise, or spreading the word responsibly.\n\n${ideaUrl}`;
    } else {
      text = `${ideaTitle}\n\n${ideaDescription.substring(0, 200)}${ideaDescription.length > 200 ? '...' : ''}\n\n${ideaUrl}`;
    }

    return text;
  };

  const handleChannelSelect = async (channel: string) => {
    setSelectedChannel(channel);
    const text = generateShareText(channel);
    setShareText(text);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/log-social-share`;

        await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${await (await supabase.auth.getSession()).data.session?.access_token}`,
          },
          body: JSON.stringify({
            idea_id: ideaId,
            channel_key: channel,
            share_type: shareType,
            message_snapshot: {
              title: ideaTitle,
              text: text,
            },
          }),
        });
      }
    } catch (error) {
      console.error('Error logging share:', error);
    }
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Share2 className="w-5 h-5 text-blue-400" />
        <h3 className="text-lg font-semibold text-white">Share this Trigger</h3>
      </div>

      <SocialGuardrailNotice />

      <div>
        <p className="text-sm text-slate-400 mb-3">Select a platform to share:</p>
        <SocialChannelButtonRow
          onChannelSelect={handleChannelSelect}
          selectedChannel={selectedChannel}
        />
      </div>

      {shareText && (
        <div className="space-y-3">
          <SharePreviewCard
            title={ideaTitle}
            text={shareText}
            channel={selectedChannel || ''}
          />

          <button
            onClick={handleCopyText}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors border border-slate-600"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy Share Text
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}