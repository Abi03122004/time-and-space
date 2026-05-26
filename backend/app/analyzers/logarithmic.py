import ast

def get_variables_in_expr(node: ast.AST) -> set:
    """Helper to extract all variable name IDs in an expression node."""
    vars_found = set()
    for child in ast.walk(node):
        if isinstance(child, ast.Name):
            vars_found.add(child.id)
    return vars_found

def is_logarithmic_update(node: ast.AST, loop_vars: set) -> bool:
    """
    Checks if a statement updates a variable in a logarithmic way:
    e.g. n //= 2, n = n / 2, n *= 2, n >>= 1
    """
    # Case 1: n //= 2, n *= 2, n >>= 1
    if isinstance(node, ast.AugAssign):
        if isinstance(node.target, ast.Name) and node.target.id in loop_vars:
            if isinstance(node.op, (ast.Div, ast.FloorDiv, ast.Mult, ast.LShift, ast.RShift)):
                return True

    # Case 2: n = n // 2, n = n >> 1
    elif isinstance(node, ast.Assign):
        if len(node.targets) == 1 and isinstance(node.targets[0], ast.Name):
            target_id = node.targets[0].id
            if target_id in loop_vars and isinstance(node.value, ast.BinOp):
                bin_op = node.value
                if isinstance(bin_op.op, (ast.Div, ast.FloorDiv, ast.Mult, ast.LShift, ast.RShift)):
                    # Ensure the target variable is one of the operands
                    operands = get_variables_in_expr(bin_op)
                    if target_id in operands:
                        return True
    return False

def check_loop_for_log_updates(while_node: ast.While) -> bool:
    """
    Traverses the while loop test condition to find control variables,
    then scans the body to check if any of those control variables scale logarithmically.
    """
    loop_vars = get_variables_in_expr(while_node.test)
    if not loop_vars:
        return False
        
    for child in ast.walk(while_node):
        if is_logarithmic_update(child, loop_vars):
            return True
            
    return False
