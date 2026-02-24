import { useState, useCallback, useRef } from "react";

let globalId = 0;

export function useToast(timeout = 3500) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef({});

  const removeToast = useCallback((id) => {
    clearTimeout(timers.current[id]);
    delete timers.current[id];
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = "info") => {
      const id = ++globalId;
      setToasts((prev) => {
        // Limit to 3 visible toasts to prevent flooding
        const next = [...prev, { id, message, type }];
        if (next.length > 3) {
          const removed = next.shift();
          clearTimeout(timers.current[removed.id]);
          delete timers.current[removed.id];
        }
        return next;
      });
      timers.current[id] = setTimeout(() => removeToast(id), timeout);
      return id;
    },
    [timeout, removeToast]
  );

  const success = useCallback((msg) => addToast(msg, "success"), [addToast]);
  const error = useCallback((msg) => addToast(msg, "error"), [addToast]);
  const info = useCallback((msg) => addToast(msg, "info"), [addToast]);

  return { toasts, addToast, removeToast, success, error, info };
}
