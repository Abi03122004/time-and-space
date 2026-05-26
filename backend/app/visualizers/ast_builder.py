import ast

def build_ast_visual(node: ast.AST) -> dict:
    """
    Recursively builds a simplified, clean JSON hierarchy of the code AST
    suitable for tree rendering components.
    """
    name = type(node).__name__
    
    # Custom descriptive labels for developer visibility
    if isinstance(node, ast.FunctionDef):
        name = f"def {node.name}()"
    elif isinstance(node, ast.For):
        target_name = node.target.id if isinstance(node.target, ast.Name) else "?"
        name = f"for {target_name} in loop"
    elif isinstance(node, ast.While):
        name = "while condition"
    elif isinstance(node, ast.Call):
        func_name = node.func.id if isinstance(node.func, ast.Name) else "?"
        name = f"call: {func_name}()"
    elif isinstance(node, ast.Assign):
        name = "variable assign"
    elif isinstance(node, ast.BinOp):
        name = f"operator {type(node.op).__name__}"
    elif isinstance(node, ast.Compare):
        name = "comparison test"
        
    children = []
    for child in ast.iter_child_nodes(node):
        # Exclude low-level AST metadata to keep charts uncluttered
        if isinstance(child, (ast.Load, ast.Store, ast.Del, ast.AugLoad, ast.AugStore, ast.Param)):
            continue
        children.append(build_ast_visual(child))
        
    res = {"name": name}
    if children:
        # Limit branching to keep charts clean and readable
        res["children"] = children[:8]
    return res
