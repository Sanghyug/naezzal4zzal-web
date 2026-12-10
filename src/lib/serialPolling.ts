// Schedule from completion, so a slow request cannot create an unbounded queue.
export function startSerialPolling(check: () => Promise<void>, delay: number) {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout>;
  const tick = async () => {
    try {
      await check();
    } catch {
      // A later read can recover; the caller owns any user-facing error message.
    } finally {
      if (!stopped) timer = setTimeout(() => void tick(), delay);
    }
  };
  timer = setTimeout(() => void tick(), delay);
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
