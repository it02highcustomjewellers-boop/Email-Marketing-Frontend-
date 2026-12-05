import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Monitor,
  MousePointer2,
  Send,
  X,
} from "lucide-react";
import { apiRequest } from "../../lib/api";

const SCREEN_WIDTH = 1280;
const SCREEN_HEIGHT = 800;

function captureMessage(error) {
  switch (error?.code) {
    case "CAPTURE_CAPACITY":
      return "The hosted browser is busy. Please try again shortly.";
    case "CAPTURE_BUSY":
      return "The hosted browser is finishing another action. Please wait a moment and retry.";
    case "REMOTE_CAPTURE_DISABLED":
      return "Hosted capture is not enabled on this backend.";
    case "CAPTURE_CHALLENGE":
      return "The website's access check is still active. Wait for it to clear; if it stays, open the page in your normal browser and upload a saved HTML copy. Hosted capture cannot bypass the website's protection.";
    case "CAPTURE_NOT_READY":
      return error.message || "Finish the page verification before capturing.";
    case "WEBSITE_BLOCKED":
      return "The website still blocked the hosted browser session.";
    case "CAPTURE_NOT_FOUND":
      return "The hosted browser session was lost or expired. Start URL extraction again, or switch to Chrome on this PC.";
    case "CAPTURE_EXPIRED":
      return "This hosted browser session expired. Start again.";
    default:
      return error?.message || "Hosted browser capture failed.";
  }
}

export default function RemoteCaptureDialog({
  url,
  onCaptured,
  onClose,
  onError,
  onUseHtmlFallback,
  onUseLocalBrowser,
}) {
  const [session, setSession] = useState(null);
  const [screenUrl, setScreenUrl] = useState("");
  const [status, setStatus] = useState("Starting hosted browser…");
  const [pageReadiness, setPageReadiness] = useState(null);
  const [error, setError] = useState("");
  const [typedText, setTypedText] = useState("");
  const [isCapturing, setIsCapturing] = useState(false);
  const sessionRef = useRef(null);
  const screenUrlRef = useRef("");
  const closedRef = useRef(false);
  const operationQueueRef = useRef(Promise.resolve());
  const refreshPromiseRef = useRef(null);

  const replaceScreen = useCallback((blob) => {
    const nextUrl = URL.createObjectURL(blob);
    if (screenUrlRef.current) URL.revokeObjectURL(screenUrlRef.current);
    screenUrlRef.current = nextUrl;
    setScreenUrl(nextUrl);
  }, []);

  const runBrowserOperation = useCallback((operation) => {
    const result = operationQueueRef.current.then(operation, operation);
    operationQueueRef.current = result.catch(() => {});
    return result;
  }, []);

  const refreshScreen = useCallback(
    (id) => {
      if (refreshPromiseRef.current) return refreshPromiseRef.current;
      const refresh = runBrowserOperation(async () => {
        const frame = await apiRequest(`/capture/sessions/${id}/screen`, {
          responseType: "blob",
          timeout: 10000,
        });
        replaceScreen(frame);
        const state = await apiRequest(`/capture/sessions/${id}/status`, {
          timeout: 10000,
        });
        setPageReadiness(state.session.readiness);
        setStatus(
          "Use the preview to finish verification, then capture the loaded page.",
        );
      });
      refreshPromiseRef.current = refresh;
      void refresh.then(
        () => {
          if (refreshPromiseRef.current === refresh)
            refreshPromiseRef.current = null;
        },
        () => {
          if (refreshPromiseRef.current === refresh)
            refreshPromiseRef.current = null;
        },
      );
      return refresh;
    },
    [replaceScreen, runBrowserOperation],
  );

  const closeSession = useCallback(async () => {
    const id = sessionRef.current?.id;
    sessionRef.current = null;
    if (id)
      await apiRequest(`/capture/sessions/${id}`, { method: "DELETE" }).catch(
        () => null,
      );
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const result = await apiRequest("/capture/sessions", {
          method: "POST",
          body: { url },
          timeout: 45000,
        });
        if (!active) {
          await apiRequest(`/capture/sessions/${result.session.id}`, {
            method: "DELETE",
          }).catch(() => null);
          return;
        }
        sessionRef.current = result.session;
        setSession(result.session);
        await refreshScreen(result.session.id);
      } catch (requestError) {
        if (!active) return;
        const message = captureMessage(requestError);
        setError(message);
        setStatus("");
        onError?.(message, requestError);
      }
    })();
    return () => {
      active = false;
      void closeSession();
      if (screenUrlRef.current) URL.revokeObjectURL(screenUrlRef.current);
    };
  }, [closeSession, onError, refreshScreen, url]);

  useEffect(() => {
    if (!session?.id || error || isCapturing) return undefined;
    const timer = window.setInterval(
      () => refreshScreen(session.id).catch(() => {}),
      1800,
    );
    return () => window.clearInterval(timer);
  }, [error, isCapturing, refreshScreen, session?.id]);

  const sendInput = async (action) => {
    if (!session?.id || isCapturing) return;
    try {
      await runBrowserOperation(() =>
        apiRequest(`/capture/sessions/${session.id}/input`, {
          method: "POST",
          body: action,
          timeout: 10000,
        }),
      );
      await refreshScreen(session.id);
    } catch (requestError) {
      const message = captureMessage(requestError);
      setError(message);
      onError?.(message, requestError);
    }
  };

  const handlePreviewClick = (event) => {
    if (!session?.id) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    void sendInput({
      type: "click",
      x: Math.max(
        0,
        Math.min(
          SCREEN_WIDTH - 1,
          Math.round(
            ((event.clientX - bounds.left) / bounds.width) * SCREEN_WIDTH,
          ),
        ),
      ),
      y: Math.max(
        0,
        Math.min(
          SCREEN_HEIGHT - 1,
          Math.round(
            ((event.clientY - bounds.top) / bounds.height) * SCREEN_HEIGHT,
          ),
        ),
      ),
    });
  };

  const handleCapture = async () => {
    if (!session?.id || isCapturing) return;
    setIsCapturing(true);
    setError("");
    try {
      const result = await runBrowserOperation(() =>
        apiRequest(`/capture/sessions/${session.id}/capture`, {
          method: "POST",
          timeout: 60000,
        }),
      );
      sessionRef.current = null; // the server closes successful capture sessions
      onCaptured(result);
      onClose();
    } catch (requestError) {
      const message = captureMessage(requestError);
      setError(message);
      onError?.(message, requestError);
    } finally {
      setIsCapturing(false);
    }
  };

  const handleClose = async () => {
    if (closedRef.current) return;
    closedRef.current = true;
    await closeSession();
    onClose();
  };

  const handleHtmlFallback = async () => {
    await closeSession();
    onUseHtmlFallback?.();
  };

  const handleLocalBrowserFallback = async () => {
    await closeSession();
    onUseLocalBrowser?.(url);
  };

  return (
    <div
      className="fixed inset-0 z-[1100] bg-[#0e1c30]/70 backdrop-blur-sm grid place-items-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Hosted browser capture"
    >
      <div className="w-full max-w-[1100px] max-h-[94vh] overflow-hidden rounded-2xl bg-white dark:bg-[#152238] shadow-2xl flex flex-col text-[#152c4a] dark:text-[#d8e5f5]">
        <header className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#e5edf6] dark:border-[#243650]">
          <div>
            <h2 className="m-0 text-lg font-bold flex items-center gap-2">
              <Monitor size={20} className="text-[#0876ff]" />
              Hosted Browser Capture
            </h2>
            <p className="m-0 mt-1 text-xs text-[#647f9e] dark:text-[#9db2cc] truncate max-w-[760px]">
              {url}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close hosted capture"
          >
            <X size={20} />
          </button>
        </header>
        <div className="p-4 overflow-y-auto">
          {error ? (
            <div className="mb-3 flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={18} className="shrink-0" />
              {error}
            </div>
          ) : null}
          <div className="relative aspect-[16/10] bg-slate-100 dark:bg-slate-950 rounded-lg overflow-hidden border border-[#d8e5f5] dark:border-[#243650]">
            {screenUrl ? (
              <img
                src={screenUrl}
                onClick={handlePreviewClick}
                onWheel={(event) => {
                  event.preventDefault();
                  void sendInput({ type: "scroll", delta: event.deltaY });
                }}
                className="w-full h-full object-contain cursor-crosshair"
                alt="Hosted browser preview"
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center text-sm text-[#647f9e]">
                <Loader2 className="animate-spin" size={24} />
                {status}
              </div>
            )}
          </div>
          {(!pageReadiness || !pageReadiness.ready || error) && (
            <div
              className={`mt-3 rounded-lg border p-3 text-sm ${pageReadiness?.challenge ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100" : pageReadiness?.ready ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100" : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"}`}
            >
              <p className="m-0">
                {pageReadiness?.challenge
                  ? "The website is still showing an access challenge. Wait briefly and check whether it clears. If it persists, use your normal browser and upload the saved page; the hosted browser cannot bypass the site's protection."
                  : pageReadiness?.message ||
                    "Hosted page status is unavailable. Try your PC's Chrome or upload a saved HTML page."}
              </p>
              {(!pageReadiness?.ready || error) && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {onUseLocalBrowser && (
                    <button
                      type="button"
                      onClick={handleLocalBrowserFallback}
                      className="rounded-md border border-amber-500 bg-amber-100 px-3 py-1.5 text-xs font-semibold hover:bg-amber-200 dark:bg-amber-900 dark:hover:bg-amber-800"
                    >
                      Use Chrome on this PC
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleHtmlFallback}
                    className="rounded-md border border-amber-400 px-3 py-1.5 text-xs font-semibold hover:bg-amber-100 dark:hover:bg-amber-900"
                  >
                    Upload saved HTML instead
                  </button>
                </div>
              )}
            </div>
          )}
          <p className="mt-3 mb-0 text-xs text-[#647f9e] dark:text-[#9db2cc] flex gap-1.5">
            <MousePointer2 size={15} className="shrink-0" />
            Click and scroll directly in the preview. Type into the focused page
            field below when needed.
          </p>
        </div>
        <footer className="flex flex-col sm:flex-row gap-2 p-4 border-t border-[#e5edf6] dark:border-[#243650] bg-[#f9fbfe] dark:bg-[#111b2b]">
          <form
            className="flex flex-1 gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (typedText.trim()) {
                void sendInput({ type: "text", text: typedText });
                setTypedText("");
              }
            }}
          >
            <input
              value={typedText}
              onChange={(event) => setTypedText(event.target.value)}
              disabled={!session || isCapturing}
              className="min-w-0 flex-1 rounded-lg border border-[#d4e2f2] px-3 text-sm dark:bg-[#152338]"
              placeholder="Type into the focused page field"
            />
            <button
              type="submit"
              disabled={!typedText.trim() || !session || isCapturing}
              className="px-3 rounded-lg border border-[#d4e2f2] text-sm disabled:opacity-50"
            >
              <Send size={15} />
            </button>
          </form>
          <button
            type="button"
            onClick={() => void sendInput({ type: "key", key: "Tab" })}
            disabled={!session || isCapturing}
            className="px-3 py-2 rounded-lg border border-[#d4e2f2] text-sm disabled:opacity-50"
          >
            Tab
          </button>
          <button
            type="button"
            onClick={() => void sendInput({ type: "key", key: "Enter" })}
            disabled={!session || isCapturing}
            className="px-3 py-2 rounded-lg border border-[#d4e2f2] text-sm disabled:opacity-50"
          >
            Enter
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-lg border border-[#d4e2f2] text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleCapture}
            disabled={!session || !pageReadiness?.ready || isCapturing}
            className="px-4 py-2 rounded-lg bg-[#0876ff] text-white text-sm font-semibold disabled:opacity-50"
          >
            {isCapturing ? "Capturing…" : "Capture loaded page"}
          </button>
        </footer>
      </div>
    </div>
  );
}
