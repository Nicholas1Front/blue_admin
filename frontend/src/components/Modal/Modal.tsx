import {
    useEffect,
    useRef,
    type ReactNode
} from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";

import "./Modal.css";

interface ModalProps {
    isOpen: boolean;
    title: string;
    children: ReactNode;
    onClose: () => void;
    size?: "default" | "wide";
    mobileFullScreen?: boolean;
}

export function Modal({
    isOpen,
    title,
    children,
    onClose,
    size = "default",
    mobileFullScreen = false
}: ModalProps) {
    const modalRef = useRef<HTMLElement | null>(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const previousActiveElement = document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        const modalElement = modalRef.current;
        const closeButton = modalElement?.querySelector<HTMLElement>(".modal__close");
        closeButton?.focus();

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                onCloseRef.current();
                return;
            }

            if (event.key !== "Tab" || !modalRef.current) return;

            const focusableElements = Array.from(
                modalRef.current.querySelectorAll<HTMLElement>(
                    'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
                )
            ).filter(element => element.offsetParent !== null || element.getClientRects().length > 0);

            if (focusableElements.length === 0) {
                event.preventDefault();
                modalRef.current.focus();
                return;
            }

            const firstElement = focusableElements[0];
            const lastElement = focusableElements[focusableElements.length - 1];

            if (!modalRef.current.contains(document.activeElement)) {
                event.preventDefault();
                (event.shiftKey ? lastElement : firstElement).focus();
                return;
            }

            if (event.shiftKey && document.activeElement === firstElement) {
                event.preventDefault();
                lastElement.focus();
            } else if (!event.shiftKey && document.activeElement === lastElement) {
                event.preventDefault();
                firstElement.focus();
            }
        }

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            previousActiveElement?.focus();
        };
    }, [isOpen]);

    if (!isOpen) {
        return null;
    }

    return createPortal(
        <div
            className={`modal-backdrop${mobileFullScreen ? " modal-backdrop--mobile-fullscreen" : ""}`}
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <section
                ref={modalRef}
                className={`modal${size === "wide" ? " modal--wide" : ""}${mobileFullScreen ? " modal--mobile-fullscreen" : ""}`}
                role="dialog"
                tabIndex={-1}
                aria-modal="true"
                aria-labelledby="modal-title"
                onMouseDown={(event) => event.stopPropagation()}
            >
                <header className="modal__header">
                    <h2 id="modal-title">{title}</h2>

                    <button
                        className="modal__close"
                        type="button"
                        onClick={onClose}
                        aria-label="Fechar"
                        title="Fechar"
                    >
                        <FontAwesomeIcon icon={faXmark} />
                    </button>
                </header>

                <div className="modal__content">
                    {children}
                </div>
            </section>
        </div>,
        document.body
    );
}
