import { useEffect } from 'react';
import CastingMasterPage from './CastingMasterPage';

/**
 * CastingMasterModal
 * Modal shell rendering the Casting Master interface with backdrop, keyboard escape, and containment.
 */
export default function CastingMasterModal({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Casting Master Modal"
      className="fixed inset-0 z-[1200] flex items-center justify-center p-2 sm:p-6 bg-black/75 backdrop-blur-md animate-[modalFadeIn_0.2s_ease-out] overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-7xl max-h-[94vh] rounded-3xl bg-[#f6f9fd] dark:bg-[#0b1322] border border-slate-200 dark:border-[#223552] shadow-[0_25px_70px_rgba(0,0,0,0.2)] dark:shadow-[0_25px_70px_rgba(0,0,0,0.8)] overflow-y-auto animate-[modalScaleUp_0.25s_cubic-bezier(0.16,1,0.3,1)]"
        onClick={(e) => e.stopPropagation()}
      >
        <CastingMasterPage isModal onClose={onClose} />
      </div>
    </div>
  );
}
