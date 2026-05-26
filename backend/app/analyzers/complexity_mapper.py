def map_depth_to_complexity(max_depth: int, is_log: bool, is_recursive: bool = False, recursive_time: str = None) -> tuple:
    """
    Combines AST nesting depth, logarithmic loop indicators, and recursive structures
    to produce a final time complexity Big-O string and details text.
    """
    if is_recursive and recursive_time:
        return recursive_time, "Determined via recursive branch equation."

    if is_log:
        if max_depth == 1:
            return "O(log n)", "Detected a logarithmic while loop progression."
        elif max_depth == 2:
            return "O(n log n)", "Detected logarithmic updates nested inside a linear iteration."
        else:
            return f"O(n^{max_depth - 1} log n)", f"Detected nested logarithmic updates at depth {max_depth}."

    if max_depth == 0:
        return "O(1)", "Operations executed in constant bounds. No loops or recursive calls."
    elif max_depth == 1:
        return "O(n)", "Detected a single loop traversal."
    elif max_depth == 2:
        return "O(n²)", "Detected double nested loops."
    elif max_depth == 3:
        return "O(n³)", "Detected triple nested loops."
    else:
        return f"O(n^{max_depth})", f"Detected {max_depth} nested loops."
