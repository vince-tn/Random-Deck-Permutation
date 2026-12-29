import { useEffect, useRef } from 'react';
import './Modal.css';

const Modal = ({ title, onClose, children }) => {
  const closeRef = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    closeRef.current.focus();
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
      previous?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-popup" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button ref={closeRef} className="close-btn" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
};

export default Modal;
