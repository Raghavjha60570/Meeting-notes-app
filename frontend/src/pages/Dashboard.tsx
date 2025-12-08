import { useState } from 'react';
import { useMeetings } from '../hooks/useMeetings';
import { MeetingCard } from '../components/MeetingCard';
import { Loader } from '../components/Loader';
import { Search, Filter, TestTube } from 'lucide-react';
import { getMeetings } from '../api/meetings';

export function Dashboard() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data, isLoading, error } = useMeetings({
    ...(statusFilter !== 'all' && { status: statusFilter }),
  });

  const meetings = data?.meetings || [];

  const filteredMeetings = meetings.filter((meeting) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      meeting.zoomMeetingId.toLowerCase().includes(query) ||
      meeting.id.toLowerCase().includes(query)
    );
  });

  if (isLoading) {
    return <Loader />;
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="text-destructive">Error loading meetings</p>
      </div>
    );
  }

  const testBackendConnection = async () => {
    try {
      console.log('Testing backend connection...');
      const response = await getMeetings();
      console.log('✅ Backend connection successful!', response);
      alert('Backend connection successful! Check console for details.');
    } catch (error) {
      console.error('❌ Backend connection failed:', error);
      alert('Backend connection failed! Check console for details.');
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Meetings</h1>
        <button
          onClick={testBackendConnection}
          className="flex items-center gap-2 px-4 py-2 bg-secondary hover:bg-secondary/80 rounded-md text-sm"
          title="Test backend connection"
        >
          <TestTube className="h-4 w-4" />
          <span className="hidden md:inline">Test Backend</span>
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search meetings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-md bg-background"
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="pl-10 pr-4 py-2 border rounded-md bg-background appearance-none"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="ended">Ended</option>
          </select>
        </div>
      </div>

      {filteredMeetings.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No meetings found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMeetings.map((meeting) => (
            <MeetingCard key={meeting.id} meeting={meeting} />
          ))}
        </div>
      )}
    </div>
  );
}

