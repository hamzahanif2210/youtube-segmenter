import { useRef, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { v4 as uuidv4 } from 'uuid';
import SegmentCard from '../components/SegmentCard';
import type { WaveformHandle } from '../components/Waveform';
import type { Segment, SessionInfo } from '../lib/types';

const Waveform = dynamic(() => import('../components/Waveform'), { ssr: false });

export default function Home() {
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [segments, setSegments] = useState<Segment[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [downloadProgress, setDownloadProgress] = useState('');
  const waveformRef = useRef<WaveformHandle>(null);

  // ── Download ──────────────────────────────────────────────────────────────
  const handleDownload = async () => {
    if (!youtubeUrl.trim()) return;
    setError('');
    setDownloading(true);
    setDownloadProgress('Fetching video info...');
    setSegments([]);
    setSelectedId(null);
    setSession(null);
    setAudioUrl('');

    try {
      setDownloadProgress('Downloading & converting to MP3...');
      const res = await fetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: youtubeUrl.trim() }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Download failed');

      const info: SessionInfo = {
        sessionId: data.sessionId,
        title: data.title,
        duration: data.duration,
        videoUrl: youtubeUrl.trim(),
      };
      setSession(info);
      setAudioUrl(`/api/audio?session=${data.sessionId}`);
      setDownloadProgress('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setDownloading(false);
      setDownloadProgress('');
    }
  };

  // ── Segment CRUD ──────────────────────────────────────────────────────────
  const handleSegmentCreate = useCallback((id: string, start: number, end: number, color: string) => {
    const seg: Segment = {
      id,
      start,
      end,
      color,
      category: '',
      annotations: [{ id: uuidv4(), language: 'ur', languageLabel: 'Urdu', text: '' }],
    };
    setSegments((prev) => [...prev, seg]);
    setSelectedId(id);
  }, []);

  const handleSegmentUpdate = useCallback((id: string, start: number, end: number) => {
    setSegments((prev) => prev.map((s) => (s.id === id ? { ...s, start, end } : s)));
  }, []);

  const handleSegmentDelete = useCallback((id: string) => {
    setSegments((prev) => prev.filter((s) => s.id !== id));
    waveformRef.current?.removeRegion(id);
    setSelectedId((prev) => (prev === id ? null : prev));
  }, []);

  const handleSegmentSelect = useCallback((id: string) => {
    setSelectedId(id);
    waveformRef.current?.highlightRegion(id);
    document.getElementById(`seg-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  const handleSegmentChange = useCallback((updated: Segment) => {
    setSegments((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  }, []);

  const handlePlaySegment = useCallback((id: string) => {
    waveformRef.current?.playRegion(id);
  }, []);

  // ── Export ────────────────────────────────────────────────────────────────
  const handleExport = async () => {
    if (!session || segments.length === 0) return;
    setExporting(true);
    setError('');

    try {
      const res = await fetch('/api/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: session.sessionId,
          segments,
          videoUrl: session.videoUrl,
          videoTitle: session.title,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Export failed');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dataset.zip';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const totalAnnotations = segments.reduce((n, s) => n + s.annotations.length, 0);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 3v10.55A4 4 0 1014 17V7h4V3h-6z" />
              </svg>
            </div>
            <div>
              <h1 className="font-bold text-white leading-tight">Audio Segmenter</h1>
              <p className="text-xs text-gray-500">YouTube → Annotated MP3 Dataset</p>
            </div>
          </div>
          {session && (
            <div className="text-right">
              <p className="text-sm font-medium text-gray-200 truncate max-w-xs">{session.title}</p>
              <p className="text-xs text-gray-500">{segments.length} segments · {totalAnnotations} annotations</p>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {/* URL Input */}
        <section className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Step 1 — Download YouTube Audio</h2>
          <div className="flex gap-3">
            <input
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !downloading && handleDownload()}
              placeholder="https://www.youtube.com/watch?v=..."
              className="flex-1 bg-gray-800 border border-gray-700 text-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-gray-600"
              disabled={downloading}
            />
            <button
              onClick={handleDownload}
              disabled={downloading || !youtubeUrl.trim()}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm rounded-xl transition flex items-center gap-2"
            >
              {downloading ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  {downloadProgress || 'Downloading...'}
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Download Audio
                </>
              )}
            </button>
          </div>
          {error && (
            <div className="flex items-start gap-2 bg-red-900/30 border border-red-700/50 text-red-300 rounded-lg px-4 py-3 text-sm">
              <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm-1-9v4h2V9H9zm0-2h2V5H9v2z" clipRule="evenodd" />
              </svg>
              {error}
            </div>
          )}
        </section>

        {/* Waveform */}
        {audioUrl && (
          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider px-1">
              Step 2 — Select Segments
            </h2>
            <Waveform
              ref={waveformRef}
              audioUrl={audioUrl}
              onSegmentCreate={handleSegmentCreate}
              onSegmentUpdate={handleSegmentUpdate}
              onSegmentDelete={handleSegmentDelete}
              onSegmentSelect={handleSegmentSelect}
            />
          </section>
        )}

        {/* Segments */}
        {segments.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
                Step 3 — Annotate Segments
                <span className="ml-2 bg-indigo-900/50 text-indigo-300 text-xs px-2 py-0.5 rounded-full font-normal">
                  {segments.length}
                </span>
              </h2>
              <p className="text-xs text-gray-500">
                Click a segment to edit &bull; Play button previews audio
              </p>
            </div>

            <div className="space-y-3">
              {segments
                .slice()
                .sort((a, b) => a.start - b.start)
                .map((seg, i) => (
                  <div key={seg.id} id={`seg-${seg.id}`}>
                    <SegmentCard
                      segment={seg}
                      index={i}
                      isSelected={selectedId === seg.id}
                      onSelect={() => handleSegmentSelect(seg.id)}
                      onChange={handleSegmentChange}
                      onDelete={() => handleSegmentDelete(seg.id)}
                      onPlay={() => handlePlaySegment(seg.id)}
                    />
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* Export */}
        {segments.length > 0 && session && (
          <section className="bg-gray-900 rounded-xl border border-gray-800 p-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Step 4 — Export Dataset</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Downloads a ZIP with MP3 segments, <code className="text-gray-400">metadata.json</code>, and <code className="text-gray-400">metadata.jsonl</code> (HuggingFace audiofolder format)
                </p>
              </div>
              <button
                onClick={handleExport}
                disabled={exporting}
                className="flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm rounded-xl transition"
              >
                {exporting ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Cutting & packaging...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                    </svg>
                    Export Dataset ({segments.length} segments)
                  </>
                )}
              </button>
            </div>

            {/* Summary table */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-xs text-gray-400">
                <thead>
                  <tr className="border-b border-gray-800">
                    <th className="text-left py-2 pr-4 font-medium">#</th>
                    <th className="text-left py-2 pr-4 font-medium">Time range</th>
                    <th className="text-left py-2 pr-4 font-medium">Duration</th>
                    <th className="text-left py-2 pr-4 font-medium">Category</th>
                    <th className="text-left py-2 font-medium">Languages</th>
                  </tr>
                </thead>
                <tbody>
                  {segments
                    .slice()
                    .sort((a, b) => a.start - b.start)
                    .map((seg, i) => {
                      const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
                      return (
                        <tr key={seg.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition">
                          <td className="py-2 pr-4 text-gray-500">{i + 1}</td>
                          <td className="py-2 pr-4 font-mono">{fmt(seg.start)} – {fmt(seg.end)}</td>
                          <td className="py-2 pr-4">{(seg.end - seg.start).toFixed(1)}s</td>
                          <td className="py-2 pr-4">
                            {seg.category ? (
                              <span className="bg-gray-700 px-1.5 py-0.5 rounded text-gray-300">{seg.category}</span>
                            ) : (
                              <span className="text-gray-600 italic">—</span>
                            )}
                          </td>
                          <td className="py-2">
                            <div className="flex flex-wrap gap-1">
                              {seg.annotations.map((a) => (
                                <span key={a.id} className="bg-indigo-900/40 text-indigo-300 px-1.5 py-0.5 rounded">
                                  {a.languageLabel || a.language}
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Empty state */}
        {!audioUrl && !downloading && (
          <div className="text-center py-16 text-gray-600">
            <svg className="mx-auto w-12 h-12 mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
            </svg>
            <p className="text-sm">Paste a YouTube URL above to get started</p>
          </div>
        )}
      </main>
    </div>
  );
}
