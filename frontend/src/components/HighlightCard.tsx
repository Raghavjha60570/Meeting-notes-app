import { formatTranscriptTime } from '../utils/time';
import { Clock } from 'lucide-react';

interface Highlight {
  id: string;
  text: string;
  timestamp: number;
  type?: 'quote' | 'decision' | 'action';
}

interface HighlightCardProps {
  highlight: Highlight;
  onTimeClick?: (timestamp: number) => void;
}

export function HighlightCard({ highlight, onTimeClick }: HighlightCardProps) {
  return (
    <div className="bg-card border rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3">
        <button
          onClick={() => onTimeClick?.(highlight.timestamp)}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground flex-shrink-0"
        >
          <Clock className="h-4 w-4" />
          <span className="font-mono">{formatTranscriptTime(highlight.timestamp)}</span>
        </button>
        <p className="flex-1 text-sm leading-relaxed">{highlight.text}</p>
      </div>
      {highlight.type && (
        <div className="mt-2">
          <span className="inline-block px-2 py-1 text-xs rounded-full bg-accent">
            {highlight.type}
          </span>
        </div>
      )}
    </div>
  );
}

