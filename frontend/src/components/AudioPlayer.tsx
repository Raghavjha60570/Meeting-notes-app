import { useRef, useEffect, useState } from 'react';
import { Play, Pause, Volume2 } from 'lucide-react';
import { formatTranscriptTime } from '../utils/time';

interface AudioPlayerProps {
  src?: string;
  currentTime?: number;
  onTimeUpdate?: (time: number) => void;
  onSeek?: (time: number) => void;
}

export function AudioPlayer({
  src,
  currentTime = 0,
  onTimeUpdate,
  onSeek,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => {
      if (onTimeUpdate) {
        onTimeUpdate(audio.currentTime);
      }
    };

    const updateDuration = () => {
      setDuration(audio.duration);
    };

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
    };
  }, [onTimeUpdate]);

  useEffect(() => {
    if (audioRef.current && Math.abs(audioRef.current.currentTime - currentTime) > 1) {
      audioRef.current.currentTime = currentTime;
    }
  }, [currentTime]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
    } else {
      audio.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
    if (onSeek) {
      onSeek(time);
    }
  };

  if (!src) {
    return (
      <div className="bg-card border rounded-lg p-6 flex items-center justify-center text-muted-foreground">
        <p>No audio available</p>
      </div>
    );
  }

  return (
    <div className="bg-card border rounded-lg p-6">
      <audio ref={audioRef} src={src} className="hidden" />
      <div className="flex items-center gap-4">
        <button
          onClick={togglePlay}
          className="p-3 bg-primary text-primary-foreground rounded-full hover:bg-primary/90"
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
        </button>

        <div className="flex-1">
          <input
            type="range"
            min="0"
            max={duration || 0}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-2 bg-accent rounded-lg appearance-none cursor-pointer"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>{formatTranscriptTime(currentTime)}</span>
            <span>{formatTranscriptTime(duration)}</span>
          </div>
        </div>

        <Volume2 className="h-5 w-5 text-muted-foreground" />
      </div>
    </div>
  );
}

