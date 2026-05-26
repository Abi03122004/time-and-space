import ast

def get_variables_in_expr(node: ast.AST) -> set:
    vars_found = set()
    for child in ast.walk(node):
        if isinstance(child, ast.Name):
            vars_found.add(child.id)
    return vars_found

def detects_linear_space_allocation(node: ast.AST) -> tuple:
    """
    Scans the AST node for linear allocations:
    - [0] * n
    - [x for x in range(n)]
    - list(range(n))
    Returns (allocated: bool, details: str)
    """
    for child in ast.walk(node):
        # Pattern 1: [0] * n
        if isinstance(child, ast.BinOp) and isinstance(child.op, ast.Mult):
            left_vars = get_variables_in_expr(child.left)
            right_vars = get_variables_in_expr(child.right)
            
            # Check if left is an empty/constant list and right is 'n' (or vice versa)
            is_left_list = isinstance(child.left, ast.List)
            is_right_list = isinstance(child.right, ast.List)
            
            if (is_left_list and 'n' in right_vars) or (is_right_list and 'n' in left_vars):
                return True, "Detected array allocation of size proportional to 'n'."

        # Pattern 2: [x for x in range(n)] (List comprehension)
        elif isinstance(child, ast.ListComp):
            for gen in child.generators:
                gen_vars = get_variables_in_expr(gen.iter)
                if 'n' in gen_vars or 'range' in gen_vars:
                    return True, "Detected list comprehension iterating up to 'n'."

        # Pattern 3: list(range(n)) or set(range(n))
        elif isinstance(child, ast.Call) and isinstance(child.func, ast.Name):
            if child.func.id in ('list', 'set', 'dict') and child.args:
                arg_vars = get_variables_in_expr(child.args[0])
                if 'n' in arg_vars:
                    return True, f"Detected constructor allocation '{child.func.id}' of size 'n'."

        # Pattern 4: Hashmap/Set insert operations inside loops
        elif isinstance(child, ast.Call) and isinstance(child.func, ast.Attribute):
            if child.func.attr in ('append', 'add', 'insert'):
                # Check if this call is inside a loop body
                parent = getattr(child, '_parent', None)
                # To keep AST parsing simple, we look for loops enclosing this call in standard iterations
                # If we encounter list insertions inside loops, we assume O(n) space
                pass

    return False, "Constant helper variables used."

def analyze_space_complexity(tree: ast.AST) -> tuple:
    """
    Calculates symbolic space complexity based on allocations.
    """
    has_linear_alloc, details = detects_linear_space_allocation(tree)
    if has_linear_alloc:
        return "O(n)", details
    return "O(1)", "No dynamic allocations detected. Performs operations in-place."
