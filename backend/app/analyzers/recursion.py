import ast

def find_recursive_calls(func_node: ast.FunctionDef) -> list:
    """Finds all Call nodes inside the function that call the function itself."""
    func_name = func_node.name
    recursive_calls = []
    
    for child in ast.walk(func_node):
        if isinstance(child, ast.Call):
            if isinstance(child.func, ast.Name) and child.func.id == func_name:
                recursive_calls.append(child)
    return recursive_calls

def analyze_call_argument_reduction(call_node: ast.Call, param_names: list) -> str:
    """
    Analyzes how variables passed to the recursive call are modified.
    Returns: 'subtraction', 'division', or 'other'.
    """
    reductions = []
    for arg in call_node.args:
        # Check if the argument is a Binary Operation (e.g. n - 1 or n // 2)
        if isinstance(arg, ast.BinOp):
            # Ensure it operates on the function parameters (usually 'n')
            left_vars = set()
            for child in ast.walk(arg.left):
                if isinstance(child, ast.Name):
                    left_vars.add(child.id)
                    
            if left_vars.intersection(set(param_names)):
                if isinstance(arg.op, (ast.Sub, ast.Add)):
                    reductions.append('subtraction')
                elif isinstance(arg.op, (ast.Div, ast.FloorDiv, ast.RShift)):
                    reductions.append('division')
                    
    if 'division' in reductions:
        return 'division'
    if 'subtraction' in reductions:
        return 'subtraction'
    return 'other'

def has_memo_decorator(func_node: ast.FunctionDef) -> bool:
    """Checks if the function is decorated with caching or memoization decorators."""
    for dec in func_node.decorator_list:
        # Match standard Name decorators: @lru_cache, @cache, @memoize
        if isinstance(dec, ast.Name) and dec.id in ('lru_cache', 'cache', 'memoize'):
            return True
        # Match Call decorators: @lru_cache(), @lru_cache(maxsize=None)
        elif isinstance(dec, ast.Call) and isinstance(dec.func, ast.Name) and dec.func.id in ('lru_cache', 'cache', 'memoize'):
            return True
        # Match Attribute decorators: @functools.lru_cache, @functools.cache
        elif isinstance(dec, ast.Attribute) and dec.attr in ('lru_cache', 'cache', 'memoize'):
            return True
        elif isinstance(dec, ast.Call) and isinstance(dec.func, ast.Attribute) and dec.func.attr in ('lru_cache', 'cache', 'memoize'):
            return True
    return False

def is_param_slice(slice_node, param_names: list) -> bool:
    """Helper to check if a Subscript slice refers to one of the parameters."""
    if isinstance(slice_node, ast.Name) and slice_node.id in param_names:
        return True
    if isinstance(slice_node, ast.Tuple):
        for elt in slice_node.elts:
            if isinstance(elt, ast.Name) and elt.id in param_names:
                return True
    if hasattr(ast, 'Index') and isinstance(slice_node, ast.Index):
        return is_param_slice(slice_node.value, param_names)
    return False

def check_is_memoized(func_node: ast.FunctionDef) -> bool:
    """
    Checks if a recursive function is memoized by scanning for:
    - A caching decorator (like lru_cache or cache).
    - Or a combination of cache lookup (e.g. n in memo, dp[n] != -1, cache.get(n))
      and cache store (e.g. memo[n] = ..., dp[i] = ...).
    """
    if has_memo_decorator(func_node):
        return True

    param_names = [arg.arg for arg in func_node.args.args]
    if not param_names:
        return False

    has_lookup = False
    has_store = False

    for child in ast.walk(func_node):
        # 1. Check for 'param in container' (e.g. 'n in memo')
        if isinstance(child, ast.Compare):
            if isinstance(child.left, ast.Name) and child.left.id in param_names:
                if any(isinstance(op, (ast.In, ast.NotIn)) for op in child.ops):
                    has_lookup = True

        # 2. Check for 'container.get(param)' or 'container.get((i, j))'
        elif isinstance(child, ast.Call) and isinstance(child.func, ast.Attribute):
            if child.func.attr == 'get' and child.args:
                arg0 = child.args[0]
                if isinstance(arg0, ast.Name) and arg0.id in param_names:
                    has_lookup = True
                elif isinstance(arg0, ast.Tuple):
                    for elt in arg0.elts:
                        if isinstance(elt, ast.Name) and elt.id in param_names:
                            has_lookup = True

        # 3. Check for 'container[param]' lookup/store
        elif isinstance(child, ast.Subscript):
            if is_param_slice(child.slice, param_names):
                if isinstance(child.ctx, ast.Load):
                    has_lookup = True
                elif isinstance(child.ctx, ast.Store):
                    has_store = True

        # 4. Check for 'container[param] = ...' assignment targets
        elif isinstance(child, ast.Assign):
            for target in child.targets:
                if isinstance(target, ast.Subscript):
                    if is_param_slice(target.slice, param_names):
                        has_store = True

    return has_lookup and has_store

def analyze_dp_state_space(func_node: ast.FunctionDef) -> tuple:
    """
    Analyzes function parameters to build a symbolic representation of DP state space.
    Returns (time_complexity, space_complexity)
    """
    excluded_names = {'memo', 'cache', 'dp', 'visited', 'self', 'cls'}
    state_params = [arg.arg for arg in func_node.args.args if arg.arg not in excluded_names]
    
    if not state_params:
        return "O(1)", "O(1)"
        
    if len(state_params) == 1:
        param = state_params[0]
        if param in ('i', 'j', 'k'):
            return "O(n)", "O(n)"
        return f"O({param})", f"O({param})"
        
    elif len(state_params) == 2:
        p1, p2 = state_params
        if p1 in ('i', 'j') and p2 in ('i', 'j'):
            return "O(n²)", "O(n²)"
        return f"O({p1} * {p2})", f"O({p1} * {p2})"
        
    else:
        terms = " * ".join(state_params)
        return f"O({terms})", f"O({terms})"

def analyze_recursion_node(func_node: ast.FunctionDef) -> dict:
    """
    Analyzes recursive function structures to determine Time/Space complexity.
    """
    param_names = [arg.arg for arg in func_node.args.args]
    if not param_names:
        return {"is_recursive": False}
        
    recursive_calls = find_recursive_calls(func_node)
    if not recursive_calls:
        return {"is_recursive": False}

    # Check if the recursive function is memoized (Dynamic Programming)
    if check_is_memoized(func_node):
        time_comp, space_comp = analyze_dp_state_space(func_node)
        return {
            "is_recursive": True,
            "time_complexity": time_comp,
            "space_complexity": space_comp,
            "pattern": "memoized_recursion",
            "details": "Memoization detected. Each subproblem is computed once and cached for reuse, reducing exponential recursion to polynomial dynamic programming complexity.",
            "confidence": 98
        }
        
    reductions = [analyze_call_argument_reduction(call, param_names) for call in recursive_calls]
    
    num_calls = len(recursive_calls)
    has_division = any(r == 'division' for r in reductions)
    has_subtraction = any(r == 'subtraction' for r in reductions)
    
    if num_calls == 1:
        if has_division:
            # Binary search style recursive reduction
            return {
                "is_recursive": True,
                "time_complexity": "O(log n)",
                "space_complexity": "O(log n)",
                "pattern": "binary_search_recursion",
                "details": f"Single recursive call '{func_node.name}' divided parameters logarithmically.",
                "confidence": 90
            }
        else:
            # Linear recursion depth (e.g., factorial)
            return {
                "is_recursive": True,
                "time_complexity": "O(n)",
                "space_complexity": "O(n)",
                "pattern": "linear_recursion",
                "details": f"Single recursive call '{func_node.name}' decremented parameters linearly.",
                "confidence": 92
            }
    elif num_calls >= 2:
        if has_division:
            # Divide and conquer recursion (e.g. merge sort / quicksort split)
            return {
                "is_recursive": True,
                "time_complexity": "O(n log n)",
                "space_complexity": "O(log n)",
                "pattern": "divide_and_conquer",
                "details": f"Multiple recursive calls ({num_calls}) split parameters logarithmically.",
                "confidence": 88
            }
        else:
            # Exponential branching recursion (e.g. Fibonacci, subsets)
            return {
                "is_recursive": True,
                "time_complexity": "O(2^n)",
                "space_complexity": "O(n)",
                "pattern": "branching_recursion",
                "details": f"Multiple recursive calls ({num_calls}) branching with linear subtractions.",
                "confidence": 85
            }
            
    return {
        "is_recursive": True,
        "time_complexity": "O(2^n)",
        "space_complexity": "O(n)",
        "pattern": "recursive_calls",
        "details": "Undetermined recursive call structures detected.",
        "confidence": 70
    }
