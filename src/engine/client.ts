import type { Result, RequestData } from "./runtime";
export function trace(
  data: RequestData,
  signal?: AbortSignal,
): Promise<Result> {
  return new Promise((resolve) => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url));
    const finish = (r: Result) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(r);
    };
    const stop = () =>
      finish({
        steps: [],
        output: "",
        files: {},
        stats: {},
        error: {
          line: 1,
          message: "Worker stopped or timed out. Reduce program size.",
        },
      });
    const timer = setTimeout(stop, (data.config?.time || 3000) + 1500);
    signal?.addEventListener("abort", stop, { once: true });
    worker.onerror = stop;
    worker.onmessage = (e) => finish(e.data);
    worker.postMessage(data);
  });
}
