import argparse
import asyncio
import json
from pathlib import Path

from pydantic import ValidationError

from noor_foods_api.llm import (
    EvaluationCase,
    EvaluationScore,
    assess_inventory,
    evaluate_inventory_assessment,
)


def load_cases(path: Path) -> list[EvaluationCase]:
    cases: list[EvaluationCase] = []
    with path.open(encoding="utf-8") as dataset:
        for line_number, line in enumerate(dataset, start=1):
            if not line.strip():
                continue
            try:
                data = json.loads(line)
                cases.append(EvaluationCase.model_validate(data))
            except json.JSONDecodeError as exc:
                raise ValueError(
                    f"{path}:{line_number} is not valid JSON."
                ) from exc
            except ValidationError as exc:
                raise ValueError(
                    f"{path}:{line_number} is not a valid evaluation case."
                ) from exc
    if not cases:
        raise ValueError(f"{path} contains no evaluation cases.")
    return cases


async def evaluate_dataset(
    cases: list[EvaluationCase],
) -> tuple[EvaluationScore, list[tuple[str, EvaluationScore]]]:
    results: list[tuple[str, EvaluationScore]] = []
    correct = 0
    total = 0
    for case in cases:
        assessment = await assess_inventory(
            case.products, threshold=case.threshold
        )
        score = evaluate_inventory_assessment(
            case.products,
            assessment,
            case.expected_low_stock_ids,
        )
        results.append((case.name, score))
        correct += score.correct
        total += score.total
    overall = EvaluationScore(
        correct=correct,
        total=total,
        accuracy=correct / total,
    )
    return overall, results


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Evaluate Gemini's Noor Foods low-stock classifications."
    )
    parser.add_argument(
        "dataset",
        nargs="?",
        type=Path,
        default=Path("tests/fixtures/inventory_eval.jsonl"),
        help="JSONL evaluation data (default: %(default)s)",
    )
    parser.add_argument(
        "--min-accuracy",
        type=float,
        default=1.0,
        help="Minimum acceptable classification accuracy (0 to 1).",
    )
    args = parser.parse_args()
    if not args.dataset.is_file():
        parser.error(f"evaluation dataset does not exist: {args.dataset}")
    if not 0 <= args.min_accuracy <= 1:
        parser.error("--min-accuracy must be between 0 and 1.")

    overall, results = asyncio.run(evaluate_dataset(load_cases(args.dataset)))
    for case_name, score in results:
        print(
            json.dumps(
                {
                    "case": case_name,
                    "correct": score.correct,
                    "total": score.total,
                    "accuracy": score.accuracy,
                }
            )
        )
    print(
        json.dumps(
            {
                "overall_correct": overall.correct,
                "overall_total": overall.total,
                "overall_accuracy": overall.accuracy,
                "minimum_accuracy": args.min_accuracy,
                "passed": overall.accuracy >= args.min_accuracy,
            }
        )
    )
    return 0 if overall.accuracy >= args.min_accuracy else 1


if __name__ == "__main__":
    raise SystemExit(main())
