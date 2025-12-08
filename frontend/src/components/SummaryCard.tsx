import { Summary } from '../api/meetings';
import { Copy, Download } from 'lucide-react';

interface SummaryCardProps {
  summary: Summary;
  onCopy?: () => void;
  onExport?: () => void;
}

export function SummaryCard({ summary, onCopy, onExport }: SummaryCardProps) {
  const getTitle = () => {
    switch (summary.type) {
      case 'summary':
        return 'Executive Summary';
      case 'action_items':
        return 'Action Items';
      case 'topics':
        return 'Key Topics';
      default:
        return 'Summary';
    }
  };

  const renderContent = () => {
    if (typeof summary.content === 'string') {
      return <p className="whitespace-pre-wrap">{summary.content}</p>;
    }

    if (Array.isArray(summary.content)) {
      return (
        <ul className="list-disc list-inside space-y-2">
          {summary.content.map((item: any, index: number) => (
            <li key={index}>{typeof item === 'string' ? item : JSON.stringify(item)}</li>
          ))}
        </ul>
      );
    }

    if (summary.content?.summary) {
      return <p className="whitespace-pre-wrap">{summary.content.summary}</p>;
    }

    return <pre className="text-sm">{JSON.stringify(summary.content, null, 2)}</pre>;
  };

  return (
    <div className="bg-card border rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">{getTitle()}</h3>
        <div className="flex items-center gap-2">
          {onCopy && (
            <button
              onClick={onCopy}
              className="p-2 hover:bg-accent rounded-md"
              aria-label="Copy"
            >
              <Copy className="h-4 w-4" />
            </button>
          )}
          {onExport && (
            <button
              onClick={onExport}
              className="p-2 hover:bg-accent rounded-md"
              aria-label="Export"
            >
              <Download className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      <div className="prose prose-sm dark:prose-invert max-w-none">{renderContent()}</div>
    </div>
  );
}

