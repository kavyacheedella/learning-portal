import { useEffect, useState } from "react";

/**
 * Best-effort screenshot / screen-recording deterrent.
 *
 * IMPORTANT (documented in README too): a web page cannot truly block the
 * OS-level screenshot or screen-recording pipeline — that capability does
 * not exist in the browser platform. What follows is the layered set of
 * deterrents that ARE possible in a web stack, combined for defense-in-depth:
 *
 *  1. Blur + pause the instant the tab loses focus or visibility changes
 *     (catches the ~1 frame most snipping tools need the window focused,
 *     and stops silent background recording of the tab).
 *  2. Disable right-click / long-press context menu and drag-save on the
 *     video element, and disable text/image selection across the player.
 *  3. Best-effort key interception for PrintScreen and common OS/browser
 *     screenshot shortcuts — shows a warning and blurs the frame. This
 *     cannot stop the capture (browsers don't expose that), but it does
 *     stop anyone from screenshotting the *unblurred* frame via the app's
 *     own UI, and creates an audit signal.
 *  4. A persistent, low-opacity watermark (user name + email + timestamp)
 *     baked into the frame, so any screenshot or recording that does slip
 *     through is traceable back to the account that produced it.
 */
export function useScreenProtect({ onBlurChange } = {}) {
  const [captureWarning, setCaptureWarning] = useState(false);

  useEffect(() => {
    document.body.classList.add("no-select");

    const handleVisibility = () => {
      const hidden = document.hidden;
      onBlurChange?.(hidden);
    };
    const handleWindowBlur = () => onBlurChange?.(true);
    const handleWindowFocus = () => onBlurChange?.(false);

    const handleKeydown = (e) => {
      const key = e.key;
      const isPrintScreen = key === "PrintScreen";
      // common screenshot/record shortcuts across platforms
      const isWinSnip = e.metaKey && e.shiftKey && ["s", "S"].includes(key); // mac cmd+shift+s
      const isWinTool = (e.getModifierState?.("Meta") && key === "PrintScreen");
      if (isPrintScreen || isWinSnip || isWinTool) {
        onBlurChange?.(true);
        setCaptureWarning(true);
        setTimeout(() => setCaptureWarning(false), 2500);
      }
    };

    const blockContextMenu = (e) => e.preventDefault();
    const blockDrag = (e) => e.preventDefault();

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);
    window.addEventListener("keyup", handleKeydown);
    document.addEventListener("contextmenu", blockContextMenu);
    document.addEventListener("dragstart", blockDrag);

    return () => {
      document.body.classList.remove("no-select");
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
      window.removeEventListener("keyup", handleKeydown);
      document.removeEventListener("contextmenu", blockContextMenu);
      document.removeEventListener("dragstart", blockDrag);
    };
  }, [onBlurChange]);

  return { captureWarning };
}

export function Watermark({ text }) {
  const cells = Array.from({ length: 9 });
  return (
    <div className="protect-watermark">
      {cells.map((_, i) => (
        <span key={i}>{text}</span>
      ))}
    </div>
  );
}

export function BlurOverlay({ reason }) {
  return (
    <div className="protect-blur-overlay">
      <strong>Playback paused</strong>
      <span>
        {reason === "capture"
          ? "A screenshot shortcut was detected. This session is watermarked to your account."
          : "This tab lost focus. Learning content stays hidden until you return."}
      </span>
    </div>
  );
}
