"""Evaluation harness API."""

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional

from app.database import get_session
from app.models import EvalDataset, EvalRun, EvalResult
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
    ds = EvalDataset(org_id=req.org_id, name=req.name, items=req.items)
    session.add(ds)
    session.commit()
    session.refresh(ds)
    return {"id": ds.id, "name": ds.name}


@router.get("/datasets")
def list_datasets(org_id: str, session: Session = Depends(get_session_dep)):
    datasets = list(session.exec(select(EvalDataset).where(EvalDataset.org_id == org_id)))
    return [{"id": d.id, "name": d.name, "items_count": len(d.items)} for d in datasets]


@router.post("/run")
def run_evals(req: RunEvalsRequest, session: Session = Depends(get_session_dep)):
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
    run = session.get(EvalRun, run_id)
    if not run or run.org_id != org_id:
        raise HTTPException(status_code=404, detail="Run not found")
    results = list(session.exec(select(EvalResult).where(EvalResult.run_id == run_id)))
    return {
        "id": run.id,
        "status": run.status,
        "results": [
            {
                "question": r.question,
                "answer": r.answer,
                "groundedness_score": r.groundedness_score,
                "keyword_score": r.keyword_score,
            }
            for r in results
        ],
    }
