import { createPortal } from "react-dom";
import { useEffect, useState, type ReactNode } from "react";
import "../assets/modal.css"

interface FullScreenModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}

const Modal = ({ isOpen, onClose, children }: FullScreenModalProps) => {
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    // Create a div at the top of body for modal
    const container = document.createElement("div");
    document.body.appendChild(container);
    setPortalContainer(container);

    // Clean up
    return () => {
      document.body.removeChild(container);
    };
  }, []);

  if(!isOpen || !portalContainer)
    return null;

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>,
    portalContainer
  );
};

export default Modal;