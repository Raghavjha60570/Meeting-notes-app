import { Transcript } from '../api/meetings';
import { formatTranscriptTime } from '../utils/time';
import { cn } from '../lib/utils';

interface TranscriptViewerProps {
  transcripts: Transcript[];
  currentTime?: number;
  onTimeClick?: (timestamp: number) => void;
}

export function TranscriptViewer({
  transcripts,
  currentTime = 0,
  onTimeClick,
}: TranscriptViewerProps) {
  return (
    <div className="bg-card border rounded-lg p-6 max-h-[600px] overflow-y-auto">
      <h3 className="text-lg font-semibold mb-4">Transcript</h3>
      <div className="space-y-4">
        {transcripts.map((transcript) => {
          const isActive = Math.abs(transcript.timestamp - currentTime) < 2;
          return (
            <div
              key={transcript.id}
              className={cn(
                'flex gap-4 p-3 rounded-md transition-colors',
                isActive && 'bg-accent'
              )}
            >
              <button
                onClick={() => onTimeClick?.(transcript.timestamp)}
                className="text-sm text-muted-foreground hover:text-foreground font-mono flex-shrink-0"
              >
                {formatTranscriptTime(transcript.timestamp)}
              </button>
              <p className="flex-1 text-sm leading-relaxed">{transcript.text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

