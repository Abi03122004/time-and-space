import ast
from app.analyzers.loop_analyzer import analyze_loop_complexity
from app.analyzers.recursion import analyze_recursion_node
from app.analyzers.symbolic import analyze_space_complexity


def check_is_tabulation_dp(node: ast.AST) -> bool:
    """
    Checks if there is a tabulation DP pattern:
    - Allocation of list/dict (e.g., dp = [0] * n).
    - A loop (For or While) enclosing subscript assignment to the same container.
    """
    allocated_containers = set()

    for child in ast.walk(node):
        if isinstance(child, ast.Assign):
            for target in child.targets:
                if isinstance(target, ast.Name):
                    val = child.value
                    is_dp_alloc = False
                    if isinstance(val, ast.BinOp) and isinstance(val.op, ast.Mult):
                        if isinstance(val.left, ast.List) or isinstance(val.right, ast.List):
                            is_dp_alloc = True
                    elif isinstance(val, (ast.List, ast.Dict, ast.ListComp, ast.DictComp)):
                        is_dp_alloc = True
                    elif (isinstance(val, ast.Call) and isinstance(val.func, ast.Name)
                          and val.func.id in ('list', 'dict')):
                        is_dp_alloc = True

                    if is_dp_alloc:
                        allocated_containers.add(target.id)

    if not allocated_containers:
        return False

    for child in ast.walk(node):
        if isinstance(child, (ast.For, ast.While)):
            for sub in ast.walk(child):
                if isinstance(sub, ast.Assign):
                    for target in sub.targets:
                        if isinstance(target, ast.Subscript):
                            if (isinstance(target.value, ast.Name)
                                    and target.value.id in allocated_containers):
                                return True

    return False


def analyze_ast(tree: ast.AST) -> dict:
    """
    Runs full semantic AST diagnostics:
      - Recursion structures
      - Nested loop analysis (with per-loop complexity classification)
      - Dynamic space allocations
    Returns parsed Big-O complexities and confidence scores.
    """
    detected_patterns = []

    # ── 1. Recursion detection ────────────────────────────────────────────────
    recursive_metrics = None
    for child in ast.walk(tree):
        if isinstance(child, ast.FunctionDef):
            res = analyze_recursion_node(child)
            if res.get("is_recursive"):
                recursive_metrics = res
                detected_patterns.append(res["pattern"])
                break

    # ── 2. Loop analysis (new symbolic engine) ────────────────────────────────
    loop_time, loop_details, is_log = analyze_loop_complexity(tree)

    has_loops = loop_time != "O(1)"
    if is_log:
        detected_patterns.append("logarithmic_scaling")
    if has_loops:
        detected_patterns.append("loop_detected")

    # ── 3. Tabulation DP check ────────────────────────────────────────────────
    is_tabulation = check_is_tabulation_dp(tree)
    if is_tabulation:
        detected_patterns.append("tabulation_dp")

    # ── 4. Space complexity ───────────────────────────────────────────────────
    space_comp, space_details = analyze_space_complexity(tree)
    if space_comp == "O(n)":
        detected_patterns.append("dynamic_allocations")

    # ── 5. Resolve final complexities ─────────────────────────────────────────
    if recursive_metrics:
        time_comp   = recursive_metrics["time_complexity"]
        space_comp  = recursive_metrics["space_complexity"]
        details     = recursive_metrics["details"]
        confidence  = recursive_metrics["confidence"]
        detected_patterns.append("recursive_calls")

    else:
        time_comp = loop_time
        details   = loop_details

        if is_tabulation:
            details    = ("Tabulation dynamic programming detected. "
                          "The algorithm builds a table iteratively to compute results, "
                          "optimizing time complexity.")
            confidence = 95
        else:
            # Confidence heuristic: simple patterns are more certain
            conf_map = {
                "O(1)":        98,
                "O(log n)":    93,
                "O(n)":        95,
                "O(n log n)":  90,
                "O(n²)":       92,
                "O(n³)":       88,
            }
            confidence = conf_map.get(time_comp, 80)

    # Deduplicate pattern tags
    detected_patterns = list(set(detected_patterns))
    if not detected_patterns:
        detected_patterns.append("constant_operations")

    return {
        "success":           True,
        "time_complexity":   time_comp,
        "space_complexity":  space_comp,
        "details":           details + f" Space complexity is {space_comp} due to: {space_details}",
        "confidence":        confidence,
        "detected_patterns": detected_patterns,
    }
