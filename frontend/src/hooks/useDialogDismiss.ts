import { useRef, type MouseEvent, type PointerEvent } from "react";

function isOutside(event: MouseEvent<HTMLDialogElement> | PointerEvent<HTMLDialogElement>) {
  const bounds = event.currentTarget.getBoundingClientRect();
  return event.target === event.currentTarget && (
    event.clientX < bounds.left || event.clientX > bounds.right ||
    event.clientY < bounds.top || event.clientY > bounds.bottom
  );
}

// Both press and release must be on the backdrop; dragging out of an input
// or clicking the dialog's own padding should leave it open.
export function useDialogDismiss() {
  const startedOutside = useRef(false);
  return {
    onPointerDown(event: PointerEvent<HTMLDialogElement>) {
      startedOutside.current = isOutside(event);
    },
    onClick(event: MouseEvent<HTMLDialogElement>) {
      if (startedOutside.current && isOutside(event)) event.currentTarget.close();
      startedOutside.current = false;
    },
  };
}
