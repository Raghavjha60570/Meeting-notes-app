import { Link } from 'react-router-dom';
import { Meeting } from '../api/meetings';
import { formatDate, formatDuration, getRelativeTime } from '../utils/time';
import { Clock, FileText, CheckCircle, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface MeetingCardProps {
  meeting: Meeting;
}

export function MeetingCard({ meeting }: MeetingCardProps) {
  const duration = meeting.endedAt && meeting.startedAt
    ? Math.floor((new Date(meeting.endedAt).getTime() - new Date(meeting.startedAt).getTime()) / 1000)
    : 0;

  const transcriptCount = meeting.transcripts?.length || 0;
  const summary = meeting.summaries?.find((s) => s.type === 'summary');
  const preview = summary?.content?.summary || summary?.content || 'No summary available yet';

  const isProcessing = meeting.status === 'active' || transcriptCount === 0;

  return (
    <Link
      to={`/meetings/${meeting.id}`}
      className="block p-6 bg-card border rounded-lg hover:shadow-lg transition-shadow"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold mb-1">
            Meeting {meeting.zoomMeetingId}
          </h3>
          <p className="text-sm text-muted-foreground">
            {formatDate(meeting.startedAt)} • {getRelativeTime(meeting.startedAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isProcessing ? (
            <Loader2 className="h-5 w-5 text-muted-foreground animate-spin" />
          ) : (
            <CheckCircle className="h-5 w-5 text-green-500" />
          )}
        </div>
      </div>

      <div className="flex items-center gap-4 mb-4 text-sm text-muted-foreground">
        {duration > 0 && (
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            <span>{formatDuration(duration)}</span>
          </div>
        )}
        <div className="flex items-center gap-1">
          <FileText className="h-4 w-4" />
          <span>{transcriptCount} segments</span>
        </div>
      </div>

      <p className="text-sm text-muted-foreground line-clamp-2">{preview}</p>

      <div className="mt-4">
        <span
          className={cn(
            'inline-block px-2 py-1 text-xs rounded-full',
            isProcessing
              ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
              : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
          )}
        >
          {isProcessing ? 'Processing' : 'Completed'}
        </span>
      </div>
    </Link>
  );
}

