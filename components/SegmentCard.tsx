import { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import AnnotationRow from './AnnotationRow';
import type { Segment, TextAnnotation } from '../lib/types';

interface Props {
  segment: Segment;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (updated: Segment) => void;
  onDelete: () => void;
  onPlay: () => void;
}

const CATEGORY_SUGGESTIONS = [
  'conversation', 'news', 'lecture', 'poetry', 'song', 'interview',
  'speech', 'story', 'prayer', 'drama', 'documentary',
];

export default function SegmentCard({
  segment, index, isSelected, onSelect, onChange, onDelete, onPlay,
}: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${String(Math.round((s % 1) * 10)).padStart(1, '0')}`;

  const addAnnotation = () => {
    const newAnn: TextAnnotation = { id: uuidv4(), language: 'ur', languageLabel: 'Urdu', text: '' };
    onChange({ ...segment, annotations: [...segment.annotations, newAnn] });
  };

  const updateAnnotation = (id: string, updated: TextAnnotation) => {
    onChange({ ...segment, annotations: segment.annotations.map((a) => (a.id === id ? updated : a)) });
  };

  const deleteAnnotation = (id: string) => {
    onChange({ ...segment, annotations: segment.annotations.filter((a) => a.id !== id) });
  };

  const duration = parseFloat((segment.end - segment.start).toFixed(2));

  return (
    <div
      onClick={onSelect}
      className={`rounded-xl border transition-all cursor-pointer ${
        isSelected
          ? 'border-indigo-500 bg-gray-800 shadow-lg shadow-indigo-900/20'
          : 'border-gray-700 bg-gray-800/60 hover:border-gray-600'
      }`}
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3">
        <div
          className="w-3 h-3 rounded-full flex-shrink-0 ring-1 ring-white/10"
          style={{ backgroundColor: segment.color?.replace('0.3', '0.8') || '#6366f1' }}
        />
        <span className="font-semibold text-sm text-gray-200">Segment {index + 1}</span>
        <span className="font-mono text-xs text-gray-400 bg-gray-700 px-2 py-0.5 rounded">
          {fmt(segment.start)} → {fmt(segment.end)}
        </span>
        <span className="text-xs text-gray-500">{duration}s</span>

        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={(e) => { e.stopPropagation(); onPlay(); }}
            title="Play segment"
            className="p-1.5 text-indigo-400 hover:text-indigo-300 hover:bg-gray-700 rounded transition"
          >
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setCollapsed((c) => !c); }}
            title={collapsed ? 'Expand' : 'Collapse'}
            className="p-1.5 text-gray-500 hover:text-gray-300 hover:bg-gray-700 rounded transition"
          >
            <svg className={`w-3.5 h-3.5 transition-transform ${collapsed ? '' : 'rotate-180'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            title="Delete segment"
            className="p-1.5 text-gray-600 hover:text-red-400 hover:bg-gray-700 rounded transition"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7V4h6v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Body */}
      {!collapsed && (
        <div className="px-4 pb-4 space-y-4" onClick={(e) => e.stopPropagation()}>
          {/* Category */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Category</label>
            <div className="flex gap-2 flex-wrap items-center">
              <input
                type="text"
                list={`cats-${segment.id}`}
                value={segment.category}
                onChange={(e) => onChange({ ...segment, category: e.target.value })}
                placeholder="e.g. conversation, news, lecture..."
                className="flex-1 min-w-0 bg-gray-700 border border-gray-600 text-gray-200 text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder-gray-500"
              />
              <datalist id={`cats-${segment.id}`}>
                {CATEGORY_SUGGESTIONS.map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>
          </div>

          {/* Annotations */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                Annotations
                <span className="ml-1.5 bg-gray-700 text-gray-400 px-1.5 py-0.5 rounded text-xs">
                  {segment.annotations.length}
                </span>
              </label>
            </div>

            <div className="space-y-2">
              {segment.annotations.map((ann, i) => (
                <AnnotationRow
                  key={ann.id}
                  annotation={ann}
                  index={i}
                  onChange={(updated) => updateAnnotation(ann.id, updated)}
                  onDelete={() => deleteAnnotation(ann.id)}
                />
              ))}
            </div>

            <button
              onClick={addAnnotation}
              className="flex items-center gap-1.5 text-sm text-indigo-400 hover:text-indigo-300 py-1 transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add language annotation
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
