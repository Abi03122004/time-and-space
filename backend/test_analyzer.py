from analyzer import analyze_code_complexity

def run_tests():
    test_cases = [
        {
            "name": "O(1) No loops",
            "code": "print('hello world')\nx = 1 + 2",
            "expected_time": "O(1)",
            "expected_depth": 0
        },
        {
            "name": "O(n) Single loop",
            "code": "for i in range(n):\n    print(i)",
            "expected_time": "O(n)",
            "expected_depth": 1
        },
        {
            "name": "O(n) Parallel loops",
            "code": "for i in range(n):\n    print(i)\nfor j in range(m):\n    print(j)",
            "expected_time": "O(n)",
            "expected_depth": 1
        },
        {
            "name": "O(n²) Double nested loop",
            "code": "for i in range(n):\n    for j in range(n):\n        print(i, j)",
            "expected_time": "O(n²)",
            "expected_depth": 2
        },
        {
            "name": "O(n³) Triple nested loop",
            "code": "for i in range(n):\n    for j in range(n):\n        for k in range(n):\n            print(i, j, k)",
            "expected_time": "O(n³)",
            "expected_depth": 3
        },
        {
            "name": "O(n²) Loop in if block",
            "code": "for i in range(n):\n    if True:\n        for j in range(n):\n            pass",
            "expected_time": "O(n²)",
            "expected_depth": 2
        },
        {
            "name": "Syntax Error",
            "code": "for i in range(n)\n    print(i)",
            "expected_success": False
        }
    ]
    
    passed = 0
    for tc in test_cases:
        res = analyze_code_complexity(tc["code"])
        if tc.get("expected_success", True):
            if res["success"] and res["time_complexity"] == tc["expected_time"] and res["max_depth"] == tc["expected_depth"]:
                print(f"PASS: {tc['name']}")
                passed += 1
            else:
                print(f"FAIL: {tc['name']}. Got: {res}")
        else:
            if not res["success"] and "Syntax Error" in res.get("error", ""):
                print(f"PASS: {tc['name']} (Successfully caught Syntax Error)")
                passed += 1
            else:
                print(f"FAIL: {tc['name']}. Got: {res}")
                
    print(f"\n{passed}/{len(test_cases)} tests passed.")

if __name__ == "__main__":
    run_tests()
