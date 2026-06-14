import ast
from typing import Optional


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _names_in(node: ast.AST) -> set:
    """Return all Name ids referenced inside *node*."""
    return {n.id for n in ast.walk(node) if isinstance(n, ast.Name)}


# ─────────────────────────────────────────────────────────────────────────────
# Per-loop kind classifier
# ─────────────────────────────────────────────────────────────────────────────

def _is_log_update(stmt: ast.AST, var: str) -> bool:
    """
    True if *stmt* multiplies/divides/shifts *var* by a constant
    (doubling or halving pattern).
      e.g.  i *= 2   i //= 2   i = i * 2   i = i >> 1
    """
    log_ops = (ast.Mult, ast.Div, ast.FloorDiv, ast.LShift, ast.RShift)

    if isinstance(stmt, ast.AugAssign):
        if isinstance(stmt.target, ast.Name) and stmt.target.id == var:
            if isinstance(stmt.op, log_ops):
                return True

    if isinstance(stmt, ast.Assign):
        if (len(stmt.targets) == 1
                and isinstance(stmt.targets[0], ast.Name)
                and stmt.targets[0].id == var
                and isinstance(stmt.value, ast.BinOp)
                and isinstance(stmt.value.op, log_ops)):
            if var in _names_in(stmt.value):
                return True
    return False


def _classify_while_loop(while_node: ast.While) -> str:
    """
    Classify a `while` loop as 'log' or 'linear'.

    KEY FIX: only inspect the DIRECT body statements (not recursively into
    nested loops) for updates to the condition variables.  Otherwise a halving
    update inside a nested loop gets mistakenly attributed to the outer loop.
    """
    cond_vars = _names_in(while_node.test)
    # Walk only the direct body list, one level deep
    for stmt in while_node.body:
        # Do NOT recurse into inner loops
        if isinstance(stmt, (ast.For, ast.While, ast.AsyncFor)):
            continue
        # Walk the non-loop statement (assignments, expr-stmts, etc.)
        for sub in ast.walk(stmt):
            for v in cond_vars:
                if _is_log_update(sub, v):
                    return "log"
    return "linear"


def _classify_for_loop(for_node: ast.For, outer_vars: set) -> str:
    """
    Classify a `for` loop as:
      'log'    – iterates a logarithmic number of times
      'dep'    – iterable/range depends on an outer loop variable (triangular)
      'linear' – plain O(n) range
    """
    iter_node = for_node.iter

    if isinstance(iter_node, ast.Call):
        func = iter_node.func
        if isinstance(func, ast.Name) and func.id == "range":
            arg_names: set = set()
            for a in iter_node.args:
                arg_names |= _names_in(a)
            if arg_names & outer_vars:
                return "dep"
            return "linear"

    if isinstance(iter_node, ast.Name) and iter_node.id in outer_vars:
        return "dep"

    return "linear"


def _loop_kind(loop_node: ast.AST, outer_vars: set) -> str:
    """Return 'log', 'dep', or 'linear' for a single loop node."""
    if isinstance(loop_node, ast.For):
        return _classify_for_loop(loop_node, outer_vars)
    if isinstance(loop_node, ast.While):
        return _classify_while_loop(loop_node)
    return "linear"


def _own_complexity(kind: str) -> str:
    """Convert a loop kind to its own Big-O iteration count."""
    if kind == "log":
        return "O(log n)"
    return "O(n)"   # 'linear' and 'dep' both contribute O(n) when multiplied


# ─────────────────────────────────────────────────────────────────────────────
# Symbolic complexity algebra
# ─────────────────────────────────────────────────────────────────────────────

_RANK = {
    "O(1)":          0,
    "O(log n)":      1,
    "O(n)":          2,
    "O(n log n)":    3,
    "O((log n)²)":   3,
    "O(n²)":         4,
    "O(n² log n)":   5,
    "O(n (log n)²)": 5,
    "O(n³)":         6,
    "O(n⁴)":         7,
}

_MULTIPLY_TABLE = {
    ("O(log n)",   "O(log n)"):   "O((log n)²)",
    ("O(log n)",   "O(n)"):       "O(n log n)",
    ("O(n)",       "O(log n)"):   "O(n log n)",
    ("O(n)",       "O(n)"):       "O(n²)",
    ("O(n log n)", "O(log n)"):   "O(n (log n)²)",
    ("O(n log n)", "O(n)"):       "O(n² log n)",
    ("O(n²)",      "O(log n)"):   "O(n² log n)",
    ("O(n²)",      "O(n)"):       "O(n³)",
    ("O(n³)",      "O(n)"):       "O(n⁴)",
    ("O(n)",       "O(n log n)"): "O(n² log n)",
    ("O(log n)",   "O(n log n)"): "O(n (log n)²)",
    ("O((log n)²)", "O(n)"):      "O(n (log n)²)",
    ("O((log n)²)", "O(log n)"): "O((log n)³)",
}


def _multiply(outer: str, inner: str) -> str:
    if outer == "O(1)":
        return inner
    if inner == "O(1)":
        return outer
    return _MULTIPLY_TABLE.get((outer, inner), f"O({outer[2:-1]} · {inner[2:-1]})")


def _max_complexity(items: list) -> str:
    def rank(c):
        return _RANK.get(c, 8)
    return max(items, key=rank)


# ─────────────────────────────────────────────────────────────────────────────
# Collect truly top-level loops (not nested inside any other loop)
# ─────────────────────────────────────────────────────────────────────────────

def _top_level_loops(tree: ast.AST) -> list:
    """
    Return all loop nodes that are NOT nested inside another loop.
    Uses a parent-tracking walk so we correctly identify outermost loops.
    """
    loop_types = (ast.For, ast.While, ast.AsyncFor)
    top = []

    def _walk(node, inside_loop: bool):
        if isinstance(node, loop_types):
            if not inside_loop:
                top.append(node)
            # Children of this loop are 'inside_loop=True'
            for child in ast.iter_child_nodes(node):
                _walk(child, True)
        else:
            for child in ast.iter_child_nodes(node):
                _walk(child, inside_loop)

    _walk(tree, False)
    return top


# ─────────────────────────────────────────────────────────────────────────────
# Recursive loop-tree analyser
# ─────────────────────────────────────────────────────────────────────────────

def _analyze_loop_tree(node: ast.AST, outer_vars: set) -> str:
    """
    Recursively compute the complexity of *node* (a loop) and everything
    nested inside it.  Returns a Big-O string.

    Algorithm:
      1. Classify this loop's own per-iteration count (log n or n).
      2. Find all DIRECT child loops (one nesting level down).
      3. Recursively analyse each child, passing updated outer_vars.
      4. Take the max of child results (siblings are separate code paths).
      5. Multiply this loop's own cost by the best child cost.
    """
    loop_types = (ast.For, ast.While, ast.AsyncFor)

    # 1. Own cost
    kind = _loop_kind(node, outer_vars)
    own  = _own_complexity(kind)

    # 2. Update outer vars context
    new_outer = set(outer_vars)
    if isinstance(node, ast.For) and isinstance(node.target, ast.Name):
        new_outer.add(node.target.id)
    # For while loops, add the condition variables as "outer" so inner
    # loops can detect dependency
    if isinstance(node, ast.While):
        new_outer |= _names_in(node.test)

    # 3. Find direct child loops (one level inside this loop's body)
    direct_child_loops = _top_level_loops_inside(node)

    if not direct_child_loops:
        return own

    # 4. Analyse children recursively
    child_results = [_analyze_loop_tree(child, new_outer) for child in direct_child_loops]
    best_child = _max_complexity(child_results)

    # 5. Multiply
    return _multiply(own, best_child)


def _top_level_loops_inside(parent: ast.AST) -> list:
    """
    Return the direct child loops of *parent* — i.e., loops that are one
    nesting level deeper, not loops nested within those children.
    """
    loop_types = (ast.For, ast.While, ast.AsyncFor)
    direct = []

    # Iterate over direct children of the parent's body/test/etc.
    for child in ast.iter_child_nodes(parent):
        _collect_top_loops(child, direct, loop_types)

    return direct


def _collect_top_loops(node: ast.AST, result: list, loop_types: tuple):
    """Walk *node* stopping at the first loop encountered on each branch."""
    if isinstance(node, loop_types):
        result.append(node)
    else:
        for child in ast.iter_child_nodes(node):
            _collect_top_loops(child, result, loop_types)


# ─────────────────────────────────────────────────────────────────────────────
# Public API
# ─────────────────────────────────────────────────────────────────────────────

def analyze_loop_complexity(tree: ast.AST) -> tuple:
    """
    Analyse all loop structures in *tree*.
    Returns (time_complexity_str, details_str, is_log_detected).
    """
    top_loops = _top_level_loops(tree)

    if not top_loops:
        return "O(1)", "No loops detected. Operations run in constant time.", False

    results = [_analyze_loop_tree(loop, set()) for loop in top_loops]
    final   = _max_complexity(results)
    is_log  = "log" in final.lower()

    return final, _make_detail(final), is_log


def _make_detail(complexity: str) -> str:
    messages = {
        "O(1)":           "Constant time — no loops or only bounded constant iterations.",
        "O(log n)":       "Logarithmic: loop variable doubles or halves each step (i *= 2 or i //= 2).",
        "O(n)":           "Linear: single pass through n elements.",
        "O(n log n)":     "Linearithmic: a linear loop contains a logarithmic inner loop (or merge-sort pattern).",
        "O((log n)²)":    "Two nested logarithmic loops — both variables double/halve each iteration.",
        "O(n²)":          "Quadratic: double nested linear loops, or triangular sum (inner range depends on outer variable).",
        "O(n² log n)":    "Quadratic with logarithmic factor: doubly nested loops with inner log progression.",
        "O(n (log n)²)":  "Linear outer loop containing a nested O(n log n) body.",
        "O(n³)":          "Cubic: triple nested linear loops.",
        "O(n⁴)":          "Quartic: four levels of nested linear loops.",
    }
    return messages.get(complexity, f"Composite nested loop structure with complexity {complexity}.")
