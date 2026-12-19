# CodeTrace

**See How Your Code Thinks.**

CodeTrace makes the steps between source and output visible. Students can write small C++ programs, follow a loop, rewind an assignment and see why two names share a value. An educational interpreter runs in a browser worker. No account, compiler service or API key is required.

![CodeTrace array demonstration](docs/home.png)

## Run the bundled build

If you downloaded CodeTrace.zip, extract it, open a terminal in the extracted directory and run `node launch.mjs` with Node.js 24. Open http://127.0.0.1:3101. This serves only the prebuilt out directory and needs no npm installation. Restart the launcher after rebuilding. Press Ctrl+C to stop.

## Get started

Use Node.js 24 and npm. From the repository root run

```sh
npm ci
npm run dev
```

Open http://localhost:3000 and select Start Visualizing. For offline support use the production build.

```sh
npm run build
npm start
```

## Try a trace

Open Examples → Array sum. Use Next step to move through the first two additions. Expand sum, select What if and enter 100. Continue to see how the new starting point changes the result. Reset before repeating the original run.

```cpp
#include <iostream>
using namespace std;
int main() {
    int sum = 0;
    for (int i = 1; i <= 5; i++) {
        sum += i;
    }
    cout << sum;
    return 0;
}
```

For this program the console ends at 15. In Dry run, select Iteration summary to inspect each addition. CSV, clipboard and the browser print dialog are available. Select Save as PDF in that dialog if your platform offers it.

![Playground with Monaco, memory and generated table](docs/playground.png)

## Features

- Timeline playback, breakpoints, step into/over/out, condition challenges and execution statistics
- Stack, memory, array, call-tree and variable history views with simulated addresses
- English, Urdu and Roman Urdu step templates
- 55 runnable examples reused in 55 output challenges across five levels, 20 short lessons, timed questions, bug hunts and teacher-authored table exercises
- IndexedDB drafts, named projects, JSON backups, .cpp import/export, compressed fragment sharing and local progress
- Mobile tabs, system theme and an offline production shell

[Phone screenshot](docs/mobile.png) · [Language reference](docs/INTERPRETER.md) · [Limitations](docs/LIMITATIONS.md)

## Under the hood

Next.js exports a static React application. TypeScript, Tailwind CSS, Framer Motion, Lucide, Monaco, Zustand and IndexedDB power the interface. A tokenizer and recursive-descent parser build an AST. The interpreter generates a bounded history that feeds all visualizations. See [architecture](docs/ARCHITECTURE.md).

## Development

See [development and deployment](docs/DEVELOPMENT.md) for tests and Vercel setup. Read [CONTRIBUTING.md](CONTRIBUTING.md) before proposing changes. Planned improvements include richer type analysis, visual transitions and more classroom exercises in the [roadmap](ROADMAP.md).

Released under the [MIT license](LICENSE).
