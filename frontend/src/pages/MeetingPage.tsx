import { useParams } from 'react-router-dom';
import { useMeeting } from '../hooks/useMeetings';
import { useTranscript } from '../hooks/useTranscript';
import { useSummary } from '../hooks/useSummary';
import { Loader } from '../components/Loader';
import { SummaryCard } from '../components/SummaryCard';
import { TranscriptViewer } from '../components/TranscriptViewer';
import { AudioPlayer } from '../components/AudioPlayer';
import { HighlightCard } from '../components/HighlightCard';
import { useState } from 'react';

export function MeetingPage() {
  const { id } = useParams<{ id: string }>();
  const { data: meetingData, isLoading: meetingLoading } = useMeeting(id || '');
  const { data: transcriptData, isLoading: transcriptLoading } = useTranscript(id || '');
  const { data: summaryData, isLoading: summaryLoading } = useSummary(id || '');

  const [currentTime, setCurrentTime] = useState(0);

  const meeting = meetingData?.meeting;
  const transcripts = transcriptData?.transcripts || [];
  const summaries = summaryData?.summaries || [];

  const isLoading = meetingLoading || transcriptLoading || summaryLoading;

  if (isLoading) {
    return <Loader />;
  }

  if (!meeting) {
    return (
      <div className="p-8 text-center">
        <p className="text-destructive">Meeting not found</p>
      </div>
    );
  }

  const handleTimeClick = (timestamp: number) => {
    setCurrentTime(timestamp);
  };

  const handleCopy = (content: any) => {
    const text = typeof content === 'string' ? content : JSON.stringify(content, null, 2);
    navigator.clipboard.writeText(text);
  };

  const executiveSummary = summaries.find((s) => s.type === 'summary');
  const actionItems = summaries.find((s) => s.type === 'action_items');
  const topics = summaries.find((s) => s.type === 'topics');

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold mb-2">Meeting {meeting.zoomMeetingId}</h1>
        <p className="text-muted-foreground">
          {new Date(meeting.startedAt).toLocaleString()}
        </p>
      </div>

      {/* Summary Section */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Summary</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {executiveSummary && (
            <SummaryCard
              summary={executiveSummary}
              onCopy={() => handleCopy(executiveSummary.content)}
            />
          )}
          {actionItems && (
            <SummaryCard
              summary={actionItems}
              onCopy={() => handleCopy(actionItems.content)}
            />
          )}
        </div>
        {topics && (
          <SummaryCard
            summary={topics}
            onCopy={() => handleCopy(topics.content)}
          />
        )}
      </section>

      {/* Audio Player */}
      <section>
        <h2 className="text-2xl font-semibold mb-4">Audio</h2>
        <AudioPlayer
          currentTime={currentTime}
          onTimeUpdate={setCurrentTime}
          onSeek={setCurrentTime}
        />
      </section>

      {/* Transcript Section */}
      {transcripts.length > 0 && (
        <section>
          <h2 className="text-2xl font-semibold mb-4">Transcript</h2>
          <TranscriptViewer
            transcripts={transcripts}
            currentTime={currentTime}
            onTimeClick={handleTimeClick}
          />
        </section>
      )}

      {/* Highlights Section */}
      <section>
        <h2 className="text-2xl font-semibold mb-4">Highlights</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {transcripts.slice(0, 6).map((transcript) => (
            <HighlightCard
              key={transcript.id}
              highlight={{
                id: transcript.id,
                text: transcript.text,
                timestamp: transcript.timestamp,
              }}
              onTimeClick={handleTimeClick}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

