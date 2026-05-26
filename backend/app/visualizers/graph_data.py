import math

def get_complexity_growth_curves() -> list:
    """
    Generates reference coordinate datasets for Big-O classes.
    N ranges from 1 to 8 (limited n for 2^n to fit scale).
    """
    points = []
    for n in range(1, 9):
        points.append({
            "name": f"n={n}",
            "O(1)": 1.0,
            "O(log n)": round(math.log2(n), 2),
            "O(n)": float(n),
            "O(n log n)": round(n * math.log2(n), 2) if n > 1 else 0.0,
            "O(n²)": float(n * n),
            "O(2^n)": float(2 ** n)
        })
    return points
