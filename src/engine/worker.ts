import { run } from "./runtime";
self.onmessage = (e) => self.postMessage(run(e.data));
