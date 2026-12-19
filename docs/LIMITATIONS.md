# Known limitations

## C++

This is an educational subset, not a conforming compiler. The parser rejects many unsupported constructs, but it cannot diagnose every ill-formed program, implicit conversion or instance of undefined behavior. Use small, well-defined examples.

- No macro expansion, arbitrary headers, templates, standard containers, classes, inheritance, exceptions, lambdas, range-for, unsigned arithmetic or bitwise expressions. Stream shifts are reserved for I/O.
- No array parameters, dynamic arrays, pointer arithmetic, pointer-to-const, const reference parameters, complex structures, object copying or references returned from functions. Use simple scalar variables for aliasing exercises.
- Numeric storage uses JavaScript numbers. Safe integer precision, six significant digits for ordinary floating output, ASCII and a simplified signed integer model apply. Mixed-type ternaries, overload conversion ranking, side effects in the same expression, string literal pointer semantics and stream failure states may differ from C++. Avoid unsequenced operations. A missing string search returns -1.
- Use small rectangular brace-initialized matrices and scalar fields. No emulation of binary file formats, filesystem paths, persistence across runs, file positions beyond sequential input or formatting manipulators. The input tab supplies all input up front.
- Checks are mostly dynamic. Unexecuted code may contain errors. The budget approximates trace storage and is not an operating-system memory cap.

## Interface and study modes

- Run computes the trace first. Pause, breakpoints and logic questions control playback. Long traces can take time to render. What If applies one scalar override per replay. A later override replaces the earlier one.
- Dry-run columns show the active frame by name. Shadowed names resolve to the inner value. Iteration summaries group recorded loop paths. Print / PDF uses the browser's print dialog.
- Array motion is step-based. A sequence of manual assignments has no inferred swap path. The recursion tree uses an indented, expandable layout. Base-case indicators infer leaves from completed recursive calls.
- English, Urdu and Roman Urdu support covers step explanations. Code, diagnostics and the interface retain English terminology. Automated correction is limited to straightforward missing semicolons.
- Prediction questions reuse the example bank. Exams are timed per question. Teacher JSON exercises hide selected variable columns in the practice view. These local exercises are for self-study and have no tamper-resistant grading.
- The GitHub link leads to related open-source projects until a repository URL is configured. No public deployment or repository is included. Browser storage is per origin and can be cleared. Export backups regularly.
