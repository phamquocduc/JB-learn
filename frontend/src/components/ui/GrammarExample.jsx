import React from 'react';
import RubyText from './RubyText';
import AudioPlayer from './AudioPlayer';

export default function GrammarExample({
  example = '',
  index,
  showFurigana = true,
}) {
  if (!example) return null;

  const cleaned = example.replace(/^(?:VD|Ex|Example)\s*\d*\s*[:：]\s*/i, '').trim();

  // Split Japanese sentence and optional Vietnamese translation separated by " — ", " - ", "→", or "(...)"
  let japanesePart = cleaned;
  let translationPart = '';

  const parts = cleaned.split(/\s+(?:→|—|-)\s+/);
  if (parts.length > 1) {
    japanesePart = parts[0].trim();
    translationPart = parts.slice(1).join(' — ').replace(/^[（(]|[）)]$/g, '').trim();
  } else {
    const parenMatch = cleaned.match(/^(.+?[。！？!?])\s*[（(](.+)[）)]$/);
    if (parenMatch) {
      japanesePart = parenMatch[1].trim();
      translationPart = parenMatch[2].trim();
    }
  }

  return (
    <div className="pl-3.5 pr-0.5 py-1.5 border-l-2 border-slate-200 flex items-start justify-between gap-3">
      <div className="min-w-0 flex-1 flex flex-col gap-1">
        <div className="text-slate-800 text-sm sm:text-[15px] leading-relaxed font-jp">
          {typeof index === 'number' && (
            <span className="text-xs font-medium text-slate-400 mr-1.5 font-sans tabular-nums">
              {index + 1}.
            </span>
          )}
          <RubyText text={japanesePart} showFurigana={showFurigana} />
        </div>

        {translationPart && (
          <div className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            {translationPart}
          </div>
        )}
      </div>

      <AudioPlayer text={japanesePart} iconOnly className="shrink-0 mt-0.5" />
    </div>
  );
}
