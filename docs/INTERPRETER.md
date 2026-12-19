# Interpreter reference

CodeTrace accepts a teaching subset of C++. Start with a complete program containing int main(). The interpreter ignores recognized header directives and treats standard names as available. Both std:: and using namespace std are accepted. It recognizes line and block comments.

## Supported constructs

- int, long long within safe integer range, float, double, ASCII char, bool, string, scalar const declarations and scalar static_cast
- Arithmetic including integer division toward zero and remainder, parentheses, relational tests, short-circuit logical operations, assignment, compound arithmetic assignment, prefix and postfix updates, simple ternaries
- cin tokens, getline, chained cout, endl, newline escapes, simple in-memory ifstream and ofstream construction with a filename, extraction, insertion and close
- if/else, switch with fallthrough, for, while, do/while, nested blocks, break, continue and return
- One- and two-dimensional rectangular arrays with brace initializers, inferred outer size, indexing, updates, character arrays and swap
- Function prototypes, definitions, scalar and string arguments, non-const lvalue references, void functions, simple overloads, local/global variables and recursion
- string indexing, concatenation, size, length, substr, find, append and erase
- abs, sqrt, pow, floor, ceil, round, min, max, sin, cos and log
- Simple structs with scalar fields, aggregate initialization and dot access. Scalar references, address-of, pointer assignment, dereference, nullptr and scalar numeric new/delete

## Evaluation model

The parser builds expression trees before execution. The evaluator uses distinct typed slots for value parameters and shared cells for writable references. Each function sees its own active blocks and globals. A frame remains visible on its return step. Addresses begin at 0x1000, advance by eight per slot and are illustrative.

Each step records source line text, prior and current visible values, stack, loop counters, condition result where applicable, output so far, input consumed and array events. A statement spanning several lines is represented by the recorded line. Compound expressions can produce several events at one step. Transfers into and out of functions have separate records. The final console buffer and virtual files belong to that run only.

## Resource settings

The defaults are 3,000 steps, 50 frames, an estimated 32 MiB trace budget, 16,000 output characters and 3,000 ms. A separate watchdog allows worker initialization overhead. Source and input are capped at 60,000 characters each. The runtime also limits operations, dimensions and allocated cells. Reduce loop bounds and input sizes before increasing limits. Stop terminates pending workers and stops playback.
