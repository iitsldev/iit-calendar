import React, { useMemo } from 'react';
import { BookOpen } from 'lucide-react';
import { BookReferenceTarget, convertScriptText } from '../../lib/bookUtils';
import { processBookSectionHtml, BOOK_READER_STYLES } from './BookSectionReader';
import { Modal } from '../Modal';

interface BookReferenceModalProps {
  reference: BookReferenceTarget | null;
  onClose: () => void;
  onNavigateToReference: (ref: BookReferenceTarget) => void;
  onOpenReference?: (targetId: string) => void;
  scriptKey: string;
  language: string;
  t: (key: any) => string;
  tFor: (lang: string, key: string) => string;
}

export function BookReferenceModal({
  reference,
  onClose,
  onNavigateToReference,
  onOpenReference,
  scriptKey,
  language,
  t,
  tFor
}: BookReferenceModalProps) {
  const displayTitle = useMemo(() => {
    if (!reference) return '';
    return convertScriptText(reference.title, scriptKey);
  }, [reference, scriptKey]);

  const displaySubtitle = useMemo(() => {
    if (!reference?.h1Title) return '';
    return convertScriptText(reference.h1Title, scriptKey);
  }, [reference, scriptKey]);

  const processedHtml = useMemo(() => {
    if (!reference) return '';
    // Strip the duplicate leading h2/h3 heading since it is shown in the modal header
    const bodyHtml = reference.html.replace(/^\s*<h[23][^>]*>[\s\S]*?<\/h[23]>\s*/i, '');
    return processBookSectionHtml(bodyHtml, scriptKey, '', language, tFor);
  }, [reference, scriptKey, language, tFor]);

  const handleBodyClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const link = (e.target as HTMLElement)?.closest?.('a.sutta-ref, a[href^="#"]') as HTMLAnchorElement | null;
    if (!link) return;
    const href = link.getAttribute('href');
    if (href && href.startsWith('#') && href.length > 1) {
      e.preventDefault();
      if (onOpenReference) {
        onOpenReference(decodeURIComponent(href.slice(1)));
      }
    }
  };

  return (
    <Modal
      show={!!reference}
      onClose={onClose}
      title={
        <span className="PT block truncate !leading-normal py-1" script={scriptKey}>
          {displayTitle}
        </span>
      }
      maxWidth="xl"
      className="h-[85vh] max-h-[85vh] px-6 sm:px-8 py-6"
    >
      {reference && (
        <>
          <div className="shrink-0 flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[var(--border-subtle)]">
            <span
              className="PT text-xs font-medium text-[var(--text-muted)] truncate !leading-normal py-0.5"
              script={scriptKey}
            >
              {displaySubtitle}
            </span>
            <button
              onClick={() => onNavigateToReference(reference)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-[var(--border-subtle)] text-[var(--accent)] bg-[var(--accent-soft)] hover:opacity-90 transition-opacity shrink-0"
            >
              <BookOpen size={14} />
              <span>{t('books.openInBook') || 'Open in book'}</span>
            </button>
          </div>

          <div
            onClick={handleBodyClick}
            className="flex-1 overflow-y-auto scrollbar-hide pr-1"
          >
            <style>{BOOK_READER_STYLES}</style>
            <div
              className="book-container prose prose-stone dark:prose-invert prose-p:leading-relaxed prose-headings:font-serif prose-headings:text-saffron dark:prose-headings:text-amber-500 max-w-none prose-a:text-saffron prose-strong:text-slate-900 dark:prose-strong:text-slate-100 overflow-wrap-anywhere"
              script={scriptKey}
              dangerouslySetInnerHTML={{ __html: processedHtml }}
            />
          </div>
        </>
      )}
    </Modal>
  );
}
