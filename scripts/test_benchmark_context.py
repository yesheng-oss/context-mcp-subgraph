import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
from benchmark_context import evaluate_case, load_dataset


class BenchmarkEvaluationTests(unittest.TestCase):
    def test_recall_and_hit_rate_use_required_nodes(self):
        metrics = evaluate_case(
            returned_ids={"auth", "token"},
            required_ids={"auth", "db"},
            optional_ids={"token"},
            expected_paths=[["auth", "token", "db"]],
        )
        self.assertEqual(metrics["recall"], 0.5)
        self.assertEqual(metrics["hit_rate"], 1.0)

    def test_load_dataset_rejects_missing_required_nodes(self):
        with self.assertRaises(ValueError):
            load_dataset({"cases": [{"id": "bad", "question": "Auth"}]})


if __name__ == "__main__":
    unittest.main()
