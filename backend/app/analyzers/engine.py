import ast
from app.analyzers.logarithmic import check_loop_for_log_updates
from app.analyzers.recursion import analyze_recursion_node
from app.analyzers.symbolic import analyze_space_complexity
from app.analyzers.complexity_mapper import map_depth_to_complexity

def get_max_loop_depth(node: ast.AST) -> tuple:
    """
    Recursively calculates the maximum nested loop depth.
    Also returns whether any while loops contain logarithmic updates.
    """
    loop_nodes = (ast.For, ast.While, ast.AsyncFor)
    
    is_log = False
    if isinstance(node, ast.While):
        is_log = check_loop_for_log_updates(node)

    if isinstance(node, loop_nodes):
        max_child_depth = 0
        child_is_log = False
        for child in ast.iter_child_nodes(node):
            d, cl = get_max_loop_depth(child)
            max_child_depth = max(max_child_depth, d)
            child_is_log = child_is_log or cl
        return 1 + max_child_depth, is_log or child_is_log
    else:
        max_child_depth = 0
        child_is_log = False
        for child in ast.iter_child_nodes(node):
            d, cl = get_max_loop_depth(child)
            max_child_depth = max(max_child_depth, d)
            child_is_log = child_is_log or cl
        return max_child_depth, is_log or child_is_log

def check_is_tabulation_dp(node: ast.AST) -> bool:
    """
    Checks if there is a tabulation DP pattern:
    - Allocation of list/dict (e.g., dp = [0] * n).
    - A loop (For or While) enclosing subscript assignment to the same container.
    """
    allocated_containers = set()
    
    # 1. Find all allocated lists/dicts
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
                    elif isinstance(val, ast.Call) and isinstance(val.func, ast.Name) and val.func.id in ('list', 'dict'):
                        is_dp_alloc = True
                        
                    if is_dp_alloc:
                        allocated_containers.add(target.id)
                        
    if not allocated_containers:
        return False
        
    # 2. Check if any of these containers are assigned inside a loop (For/While)
    for child in ast.walk(node):
        if isinstance(child, (ast.For, ast.While)):
            for sub in ast.walk(child):
                if isinstance(sub, ast.Assign):
                    for target in sub.targets:
                        if isinstance(target, ast.Subscript):
                            if isinstance(target.value, ast.Name) and target.value.id in allocated_containers:
                                return True
                                
    return False

def analyze_ast(tree: ast.AST) -> dict:
    """
    Runs full semantic AST diagnostics:
    - Recursion structures
    - Nested loops nesting depth
    - Logarithmic progressions
    - Dynamic space allocations
    Returns parsed Big-O complexities and confidence scores.
    """
    # 1. Check for recursive function nodes
    recursive_metrics = None
    detected_patterns = []
    
    for child in ast.walk(tree):
        if isinstance(child, ast.FunctionDef):
            res = analyze_recursion_node(child)
            if res.get("is_recursive"):
                recursive_metrics = res
                detected_patterns.append(res["pattern"])
                break  # For MVP, analyze first recursive function found
                
    # 2. Check for loops and nested depth
    loop_depth, is_log = get_max_loop_depth(tree)
    if is_log:
        detected_patterns.append("logarithmic_scaling")
    if loop_depth > 1:
        detected_patterns.append("nested_loops")
    elif loop_depth == 1:
        detected_patterns.append("single_loop")

    is_tabulation = check_is_tabulation_dp(tree)
    if is_tabulation:
        detected_patterns.append("tabulation_dp")

    # 3. Analyze Space Complexity
    space_comp, space_details = analyze_space_complexity(tree)
    if space_comp == "O(n)":
        detected_patterns.append("dynamic_allocations")

    # 4. Resolve complexities
    if recursive_metrics:
        time_comp = recursive_metrics["time_complexity"]
        # Recursion stack space
        space_comp = recursive_metrics["space_complexity"]
        details = recursive_metrics["details"]
        confidence = recursive_metrics["confidence"]
        detected_patterns.append("recursive_calls")
    else:
        time_comp, details = map_depth_to_complexity(loop_depth, is_log)
        if is_tabulation:
            details = "Tabulation dynamic programming detected. The algorithm builds a table iteratively to compute results, optimizing time complexity."
            confidence = 95
        else:
            confidence = 95 if loop_depth <= 2 else 85
            if is_log:
                confidence = 90
            
    # Remove duplicate pattern tags
    detected_patterns = list(set(detected_patterns))
    if not detected_patterns:
        detected_patterns.append("constant_operations")

    return {
        "success": True,
        "time_complexity": time_comp,
        "space_complexity": space_comp,
        "details": details + f" Space complexity is {space_comp} due to: {space_details}",
        "confidence": confidence,
        "detected_patterns": detected_patterns,
        "max_depth": loop_depth
    }
