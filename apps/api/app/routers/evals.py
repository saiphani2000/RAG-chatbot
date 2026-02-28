"""Evaluation harness API."""

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional

from app.database import get_session
from app.models import EvalDataset, EvalRun, EvalResult
from app.plan_limits import has_active_subscription
from app.retrieval import retrieve_chunks
from app.chat import chat as chat_logic

router = APIRouter(prefix="/evals", tags=["evals"])


class CreateDatasetRequest(BaseModel):
    org_id: str
    name: str
    items: list[dict]  # [{question, expected_keywords}, ...]


class RunEvalsRequest(BaseModel):
    org_id: str
    dataset_id: str


get_session_dep = get_session


def _score_groundedness(answer: str, citations: list, chunks: list) -> float:
    """Score: citations exist and quotes match context."""
    if not citations:
        return 0.0
    if not chunks:
        return 0.0
    matched = 0
    for c in citations:
        quote = (c.get("quote") or "").strip()
        for ch in chunks:
            if quote and quote[:50] in (ch.get("content") or ""):
                matched += 1
                break
    return min(1.0, matched / len(citations)) if citations else 0.0


def _score_keywords(answer: str, expected: list) -> float:
    """Score: expected keywords present in answer."""
    if not expected:
        return 1.0
    lower = answer.lower()
    found = sum(1 for k in expected if k.lower() in lower)
    return found / len(expected)


@router.post("/datasets")
def create_dataset(req: CreateDatasetRequest, session: Session = Depends(get_session_dep)):
    if not has_active_subscription(session, req.org_id):
        raise HTTPException(status_code=403, detail="Subscribe to Starter or start Pro trial to use evals.")
    ds = EvalDataset(org_id=req.org_id, name=req.name, items=req.items)
    session.add(ds)
    session.commit()
    session.refresh(ds)
    return {"id": ds.id, "name": ds.name}


@router.get("/datasets")
def list_datasets(org_id: str, session: Session = Depends(get_session_dep)):
    if not has_active_subscription(session, org_id):
        raise HTTPException(status_code=403, detail="Subscribe to Starter or start Pro trial to use evals.")
    datasets = list(session.exec(select(EvalDataset).where(EvalDataset.org_id == org_id)))
    return [{"id": d.id, "name": d.name, "items_count": len(d.items)} for d in datasets]


@router.post("/run")
def run_evals(req: RunEvalsRequest, session: Session = Depends(get_session_dep)):
    if not has_active_subscription(session, req.org_id):
        raise HTTPException(status_code=403, detail="Subscribe to Starter or start Pro trial to use evals.")
    ds = session.get(EvalDataset, req.dataset_id)
    if not ds or ds.org_id != req.org_id:
        raise HTTPException(status_code=404, detail="Dataset not found")

    run = EvalRun(org_id=req.org_id, dataset_id=req.dataset_id, status="running")
    session.add(run)
    session.commit()
    session.refresh(run)

    items = ds.items or []
    for item in items:
        question = item.get("question", "")
        expected_kw = item.get("expected_keywords", [])
        if not question:
            continue

        chunks = retrieve_chunks(session, req.org_id, question, top_k=8)
        result = chat_logic(req.org_id, question, chunks)

        groundedness = _score_groundedness(
            result["answer"], result["citations"], chunks
        )
        keyword_score = _score_keywords(result["answer"], expected_kw)

        er = EvalResult(
            run_id=run.id,
            question=question,
            expected_keywords=expected_kw,
            answer=result["answer"],
            citations=result["citations"],
            groundedness_score=groundedness,
            keyword_score=keyword_score,
        )
        session.add(er)
    session.commit()

    run.status = "completed"
    session.add(run)
    session.commit()

    results = list(session.exec(select(EvalResult).where(EvalResult.run_id == run.id)))
    avg_groundedness = sum(r.groundedness_score for r in results) / len(results) if results else 0
    avg_keyword = sum(r.keyword_score for r in results) / len(results) if results else 0

    return {
        "run_id": run.id,
        "status": run.status,
        "results_count": len(results),
        "avg_groundedness_score": avg_groundedness,
        "avg_keyword_score": avg_keyword,
    }


@router.get("/runs/{run_id}")
def get_run_results(run_id: str, org_id: str, session: Session = Depends(get_session_dep)):
    if not has_active_subscription(session, org_id):
        raise HTTPException(status_code=403, detail="Subscribe to Starter or start Pro trial to use evals.")
    run = session.get(EvalRun, run_id)
    if not run or run.org_id != org_id:
        raise HTTPException(status_code=404, detail="Run not found")
    results = list(session.exec(select(EvalResult).where(EvalResult.run_id == run_id)))
    failing = [r for r in results if (r.groundedness_score < 0.5 or r.keyword_score < 0.5)]
    return {
        "id": run.id,
        "status": run.status,
        "results": [
            {
                "id": r.id,
                "question": r.question,
                "answer": r.answer,
                "groundedness_score": r.groundedness_score,
                "keyword_score": r.keyword_score,
            }
            for r in results
        ],
        "failing_count": len(failing),
        "top_failing": [
            {"id": r.id, "question": r.question, "groundedness_score": r.groundedness_score, "keyword_score": r.keyword_score}
            for r in sorted(failing, key=lambda x: x.groundedness_score + x.keyword_score)[:10]
        ],
    }


@router.get("/trend")
def get_evals_trend(org_id: str, dataset_id: str | None = None, session: Session = Depends(get_session_dep)):
    """Accuracy trend: list runs with avg scores (for charts)."""
    if not has_active_subscription(session, org_id):
        raise HTTPException(status_code=403, detail="Subscribe to Starter or start Pro trial to use evals.")
    q = select(EvalRun).where(EvalRun.org_id == org_id)
    if dataset_id:
        q = q.where(EvalRun.dataset_id == dataset_id)
    runs = list(session.exec(q.order_by(EvalRun.created_at.desc()).limit(30)))
    trend = []
    for run in reversed(runs):
        results = list(session.exec(select(EvalResult).where(EvalResult.run_id == run.id)))
        avg_g = sum(r.groundedness_score for r in results) / len(results) if results else 0
        avg_k = sum(r.keyword_score for r in results) / len(results) if results else 0
        trend.append({
            "run_id": run.id,
            "created_at": run.created_at.isoformat(),
            "avg_groundedness": round(avg_g, 3),
            "avg_keyword_score": round(avg_k, 3),
            "accuracy_pct": round((avg_g + avg_k) / 2 * 100, 1),
        })
    return {"trend": trend}


class AddToFaqRequest(BaseModel):
    org_id: str
    run_id: str
    result_id: str  # EvalResult id
    target_source_id: Optional[str] = None  # FAQ source to add to; if None, create new


@router.post("/add-to-faq")
def add_failing_question_to_faq(req: AddToFaqRequest, session: Session = Depends(get_session_dep)):
    """Create or update FAQ from a failed eval question (fix suggestion workflow)."""
    from app.models import Source
    from app.plan_limits import check_sources_limit

    if not has_active_subscription(session, req.org_id):
        raise HTTPException(status_code=403, detail="Subscribe to Starter or start Pro trial to use evals.")
    check_sources_limit(session, req.org_id)  # Enforce source limit before creating new FAQ
    result = session.get(EvalResult, req.result_id)
    if not result:
        raise HTTPException(status_code=404, detail="Eval result not found")
    run = session.get(EvalRun, result.run_id)
    if not run or run.org_id != req.org_id:
        raise HTTPException(status_code=404, detail="Run not found")
    source = None
    if req.target_source_id:
        source = session.get(Source, req.target_source_id)
        if not source or source.org_id != req.org_id or source.type != "faq":
            raise HTTPException(status_code=404, detail="FAQ source not found")
    if not source:
        source = Source(org_id=req.org_id, type="faq", name="FAQ (from evals)", config={"items": []})
        session.add(source)
        session.commit()
        session.refresh(source)
    config = source.config or {}
    items = list(config.get("items") or [])
    items.append({"question": result.question, "answer": "(Add your answer here)", "expected_keywords": result.expected_keywords or []})
    config["items"] = items
    source.config = config
    session.add(source)
    session.commit()
    return {"source_id": source.id, "added_question": result.question[:100]}
