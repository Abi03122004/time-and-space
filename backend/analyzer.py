import ast
from typing import Dict, Any, Tuple

def get_max_loop_depth(node: ast.AST) -> int:
    """
    Recursively calculates the maximum depth of nested loops in the AST.
    """
    # Cover For, AsyncFor, and While loops
    loop_nodes = (ast.For, ast.While, ast.AsyncFor)
    
    if isinstance(node, loop_nodes):
        max_child_depth = 0
        for child in ast.iter_child_nodes(node):
            max_child_depth = max(max_child_depth, get_max_loop_depth(child))
        return 1 + max_child_depth
    else:
        max_child_depth = 0
        for child in ast.iter_child_nodes(node):
            max_child_depth = max(max_child_depth, get_max_loop_depth(child))
        return max_child_depth

def get_complexity_details(depth: int) -> Tuple[str, str]:
    """
    Maps loop depth to time and space complexity strings.
    """
    if depth == 0:
        return "O(1)", "No loops detected."
    elif depth == 1:
        return "O(n)", "Detected 1 loop."
    elif depth == 2:
        return "O(n²)", "Detected 2 nested loops."
    elif depth == 3:
        return "O(n³)", "Detected 3 nested loops."
    else:
        return f"O(n^{depth})", f"Detected {depth} nested loops."

def analyze_code_complexity(code: str) -> Dict[str, Any]:
    """
    Parses Python code and analyzes time and space complexity.
    """
    try:
        # ast.parse is safe because it only parses code into AST structures and does not execute it.
        tree = ast.parse(code)
        max_depth = get_max_loop_depth(tree)
        time_comp, details = get_complexity_details(max_depth)
        
        return {
            "success": True,
            "time_complexity": time_comp,
            "space_complexity": "O(1)",
            "details": details,
            "max_depth": max_depth
        }
    except SyntaxError as e:
        return {
            "success": False,
            "error": "Syntax Error",
            "message": e.msg,
            "line": e.lineno,
            "offset": e.offset,
            "text": e.text
        }
    except Exception as e:
        return {
            "success": False,
            "error": "Parsing Error",
            "message": str(e)
        }
