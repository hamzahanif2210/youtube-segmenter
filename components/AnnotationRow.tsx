import { useState } from 'react';
import { LANGUAGE_OPTIONS, type TextAnnotation } from '../lib/types';

interface Props {
  annotation: TextAnnotation;
  index: number;
  onChange: (updated: TextAnnotation) => void;
  onDelete: () => void;
}

export default function AnnotationRow({ annotation, index, onChange, onDelete }: Props) {
  const [customLang, setCustomLang] = useState(
    LANGUAGE_OPTIONS.find((l) => l.code === annotation.language) ? '' : annotation.language
  );
  const isCustom = annotation.language === 'custom' || (!LANGUAGE_OPTIONS.find(l => l.code === annotation.language) && annotation.language !== '');

  const handleLanguageSelect = (code: string) => {
    if (code === 'custom') {
      onChange({ ...annotation, language: 'custom', languageLabel: '' });
    } else {
      const opt = LANGUAGE_OPTIONS.find((l) => l.code === code);
      onChange({ ...annotation, language: code, languageLabel: opt?.label || code });
    }
  };

  const handleCustomInput = (val: string) => {
    setCustomLang(val);
    onChange({ ...annotation, language: val.toLowerCase().replace(/\s+/g, '-'), languageLabel: val });
  };

  const selectValue = LANGUAGE_OPTIONS.find((l) => l.code === annotation.language)
    ? annotation.language
    : 'custom';

  return (
    <div className="flex gap-2 items-start group">
      <div className="flex-shrink-0 w-5 h-5 mt-2.5 rounded-full bg-gray-700 flex items-center justify-center text-xs text-gray-400">
        {index + 1}
      </div>

      <div className="flex flex-col gap-1.5 w-36 flex-shrink-0">
        <select
          value={selectValue}
          onChange={(e) => handleLanguageSelect(e.target.value)}
          className="w-full bg-gray-700 border border-gray-600 text-gray-200 text-sm rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        >
          {LANGUAGE_OPTIONS.map((opt) => (
            <option key={opt.code} value={opt.code}>{opt.label}</option>
          ))}
        </select>
        {(selectValue === 'custom' || isCustom) && (
          <input
            type="text"
            placeholder="Language name"
            value={annotation.languageLabel}
            onChange={(e) => handleCustomInput(e.target.value)}
            className="w-full bg-gray-700 border border-gray-600 text-gray-200 text-sm rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder-gray-500"
          />
        )}
        {selectValue !== 'custom' && !isCustom && (
          <span className="text-xs text-gray-500 px-1 font-mono">{annotation.language}</span>
        )}
      </div>

      <textarea
        value={annotation.text}
        onChange={(e) => onChange({ ...annotation, text: e.target.value })}
        placeholder={`Enter ${annotation.languageLabel || 'transcription'} text...`}
        rows={2}
        className="flex-1 bg-gray-700 border border-gray-600 text-gray-200 text-sm rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder-gray-500"
      />

      <button
        onClick={onDelete}
        title="Remove annotation"
        className="flex-shrink-0 mt-2 text-gray-600 hover:text-red-400 transition"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
