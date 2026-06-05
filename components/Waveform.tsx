import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { SEGMENT_COLORS } from '../lib/types';

export interface WaveformHandle {
  addRegion: (id: string, start: number, end: number, color: string) => void;
  removeRegion: (id: string) => void;
  playRegion: (id: string) => void;
  highlightRegion: (id: string | null) => void;
  pause: () => void;
}

interface WaveformProps {
  audioUrl: string;
  onSegmentCreate: (id: string, start: number, end: number, color: string) => void;
  onSegmentUpdate: (id: string, start: number, end: number) => void;
  onSegmentDelete: (id: string) => void;
  onSegmentSelect: (id: string) => void;
}

let colorCursor = 0;

const Waveform = forwardRef<WaveformHandle, WaveformProps>(
  ({ audioUrl, onSegmentCreate, onSegmentUpdate, onSegmentDelete, onSegmentSelect }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const wsRef = useRef<any>(null);
    const regionsRef = useRef<any>(null);
    const regionMapRef = useRef<Map<string, any>>(new Map());
    const [loading, setLoading] = useState(true);
    const [playing, setPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [zoom, setZoom] = useState(1);

    useImperativeHandle(ref, () => ({
      addRegion(id, start, end, color) {
        if (!regionsRef.current) return;
        const r = regionsRef.current.addRegion({ id, start, end, color, drag: true, resize: true });
        regionMapRef.current.set(id, r);
      },
      removeRegion(id) {
        const r = regionMapRef.current.get(id);
        if (r) { r.remove(); regionMapRef.current.delete(id); }
      },
      playRegion(id) {
        regionMapRef.current.get(id)?.play();
      },
      highlightRegion(id) {
        regionMapRef.current.forEach((r, rId) => {
          r.setOptions({ color: id === rId ? r.color.replace('0.3', '0.55') : r.color });
        });
      },
      pause() { wsRef.current?.pause(); },
    }));

    useEffect(() => {
      if (!containerRef.current || !audioUrl) return;
      colorCursor = 0;
      setLoading(true);

      let ws: any;
      (async () => {
        const WaveSurfer = (await import('wavesurfer.js')).default;
        const RegionsPlugin = (await import('wavesurfer.js/dist/plugins/regions')).default;

        const wsRegions = RegionsPlugin.create();
        regionsRef.current = wsRegions;

        ws = WaveSurfer.create({
          container: containerRef.current!,
          waveColor: 'rgba(99,102,241,0.5)',
          progressColor: 'rgba(99,102,241,1)',
          cursorColor: '#ef4444',
          height: 128,
          normalize: true,
          plugins: [wsRegions],
        });
        wsRef.current = ws;

        wsRegions.enableDragSelection({ color: SEGMENT_COLORS[0] });

        wsRegions.on('region-created', (region: any) => {
          const color = SEGMENT_COLORS[colorCursor % SEGMENT_COLORS.length];
          colorCursor++;
          region.setOptions({ color, drag: true, resize: true });
          regionMapRef.current.set(region.id, region);
          onSegmentCreate(region.id, region.start, region.end, color);
        });

        wsRegions.on('region-updated', (region: any) => {
          onSegmentUpdate(region.id, region.start, region.end);
        });

        wsRegions.on('region-removed', (region: any) => {
          regionMapRef.current.delete(region.id);
          onSegmentDelete(region.id);
        });

        wsRegions.on('region-clicked', (region: any, e: MouseEvent) => {
          e.stopPropagation();
          onSegmentSelect(region.id);
        });

        wsRegions.on('region-double-clicked', (region: any, e: MouseEvent) => {
          e.stopPropagation();
          region.remove();
        });

        ws.on('ready', () => {
          setLoading(false);
          setDuration(ws.getDuration());
        });
        ws.on('timeupdate', (t: number) => setCurrentTime(t));
        ws.on('play', () => setPlaying(true));
        ws.on('pause', () => setPlaying(false));
        ws.on('finish', () => setPlaying(false));

        ws.load(audioUrl);
      })();

      return () => {
        ws?.destroy();
        regionMapRef.current.clear();
        colorCursor = 0;
      };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [audioUrl]);

    const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

    return (
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 space-y-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">Waveform</span>
          <span className="text-xs text-indigo-400">Drag to create segment &bull; Double-click segment to delete</span>
        </div>

        {loading && (
          <div className="flex items-center justify-center h-32 text-gray-500">
            <svg className="animate-spin mr-2 h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Loading audio...
          </div>
        )}

        <div ref={containerRef} className={loading ? 'invisible h-0' : ''} />

        {!loading && (
          <div className="flex items-center gap-3 pt-1 flex-wrap">
            <button
              onClick={() => wsRef.current?.playPause()}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm rounded-lg transition"
            >
              {playing ? (
                <><span>&#9646;&#9646;</span> Pause</>
              ) : (
                <><span>&#9654;</span> Play</>
              )}
            </button>
            <span className="font-mono text-sm text-gray-300">{fmt(currentTime)} / {fmt(duration)}</span>
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-xs text-gray-500">Zoom</span>
              <input
                type="range" min="1" max="200" value={zoom}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setZoom(v);
                  wsRef.current?.zoom(v);
                }}
                className="w-28 accent-indigo-500"
              />
            </div>
          </div>
        )}
      </div>
    );
  }
);

Waveform.displayName = 'Waveform';
export default Waveform;
