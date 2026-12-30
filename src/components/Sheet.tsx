import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon.tsx";
import { text } from "../language/language.ts";

/** A panel that slides up from the bottom. Closes by X, Escape or tapping outside. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    if (!element.open) element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog} className="sheet" aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === dialog.current) onClose(); }}
    >
      <div className="sheet-content">
        <header className="sheet-header">
          <h2>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label={text.common.close}><Icon name="close" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
