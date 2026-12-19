# Contributing

Start with the [local setup](docs/DEVELOPMENT.md). Reproduce the problem with the shortest complete program possible. Explain the expected behavior, actual output and browser used. Remove personal information from shared code.

For interpreter changes, add a regression to tests/unit. Use defined C++ behavior and include the relevant trace state. For a new example, supply a title, source, input and independently computed output. Add browser coverage for interactive changes, including narrow layouts. Run the full verification sequence and describe any gaps in your pull request.

Keep the interpreter isolated from network, native processes and host files. Maintain keyboard access, visible focus, reduced motion and both themes. Follow the [code of conduct](CODE_OF_CONDUCT.md).
