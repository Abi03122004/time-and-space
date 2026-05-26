import ast

def find_linear_lookups_in_loops(tree: ast.AST) -> list:
    """
    Finds inefficient list lookups ('item in list') inside loops,
    which turns a linear operation into quadratic O(n²).
    """
    inefficiencies = []
    
    for node in ast.walk(tree):
        # Locate loop structures
        if isinstance(node, (ast.For, ast.While)):
            # Walk the loop body to search for list lookups
            for child in ast.walk(node):
                if isinstance(child, ast.Compare):
                    # Check if using 'in' or 'not in' operators
                    has_membership_op = any(isinstance(op, (ast.In, ast.NotIn)) for op in child.ops)
                    if has_membership_op:
                        # Find the container lookup
                        for comparator in child.comparators:
                            if isinstance(comparator, ast.Name):
                                container_id = comparator.id
                                inefficiencies.append({
                                    "type": "linear_lookup_in_loop",
                                    "variable": container_id,
                                    "line": child.lineno,
                                    "message": f"Line {child.lineno}: Membership lookup 'in {container_id}' inside loop body. "
                                               f"Searching in a list takes O(n) time, making the enclosing loop O(n²). "
                                               f"Convert '{container_id}' to a set() to achieve O(1) average lookup time."
                                })
    return inefficiencies

def find_non_memoized_recursion(tree: ast.AST) -> list:
    """
    Finds double recursive calls that do not use memoization caches,
    which causes exponential O(2^n) execution times.
    """
    inefficiencies = []
    
    for node in ast.walk(tree):
        if isinstance(node, ast.FunctionDef):
            # Check if function is recursive
            func_name = node.name
            calls = []
            for child in ast.walk(node):
                if isinstance(child, ast.Call) and isinstance(child.func, ast.Name) and child.func.id == func_name:
                    calls.append(child)
                    
            if len(calls) >= 2:
                # Check if @lru_cache or @cache decorators are present
                has_cache = False
                for dec in node.decorator_list:
                    if isinstance(dec, ast.Name) and dec.id in ('cache', 'lru_cache'):
                        has_cache = True
                    elif isinstance(dec, ast.Call) and isinstance(dec.func, ast.Name) and dec.func.id in ('cache', 'lru_cache'):
                        has_cache = True
                        
                if not has_cache:
                    inefficiencies.append({
                        "type": "non_memoized_recursion",
                        "function": func_name,
                        "line": node.lineno,
                        "message": f"Line {node.lineno}: Multi-branch recursive function '{func_name}' is not memoized. "
                                   f"Each call splits execution, leading to O(2^n) complexity. "
                                   f"Apply python's '@functools.cache' decorator to achieve linear O(n) runtime."
                    })
    return inefficiencies

def run_optimizer_rules(tree: ast.AST) -> list:
    """Runs all registered static optimization rules and returns warnings."""
    warnings = []
    warnings.extend(find_linear_lookups_in_loops(tree))
    warnings.extend(find_non_memoized_recursion(tree))
    return warnings
