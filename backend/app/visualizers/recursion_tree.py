def generate_recursion_tree(pattern: str, max_n: int = 4) -> dict:
    """
    Generates a simulated stack frames tree matching the recursive pattern.
    Used to dynamically illustrate execution path configurations in the React UI.
    """
    if pattern == 'branching_recursion':
        def fib_node(n):
            if n <= 1:
                return {"name": f"fib({n})"}
            return {
                "name": f"fib({n})",
                "children": [fib_node(n-1), fib_node(n-2)]
            }
        return fib_node(max_n)

    elif pattern == 'linear_recursion':
        def fact_node(n):
            if n <= 1:
                return {"name": f"solve({n})"}
            return {
                "name": f"solve({n})",
                "children": [fact_node(n-1)]
            }
        return fact_node(max_n)

    elif pattern == 'binary_search_recursion':
        def bin_node(n):
            if n <= 1:
                return {"name": f"search({n})"}
            return {
                "name": f"search({n})",
                "children": [bin_node(n // 2)]
            }
        return bin_node(max_n * 2)

    elif pattern == 'divide_and_conquer':
        def dc_node(n):
            if n <= 2:
                return {"name": f"split({n})"}
            return {
                "name": f"split({n})",
                "children": [dc_node(n // 2), dc_node(n // 2)]
            }
        return dc_node(max_n * 2)

    elif pattern == 'memoized_recursion':
        memoized_nodes = set()
        def fib_node(n):
            if n <= 1:
                return {"name": f"fib({n})"}
            if n in memoized_nodes:
                return {"name": f"fib({n}) [cached]"}
            memoized_nodes.add(n)
            # Evaluate left (n-1) first, then right (n-2) to simulate DFS execution
            left_child = fib_node(n-1)
            right_child = fib_node(n-2)
            return {
                "name": f"fib({n})",
                "children": [left_child, right_child]
            }
        return fib_node(max_n)
        
    return {
        "name": "No recursion active",
        "children": []
    }
