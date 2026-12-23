"""Public interactive endpoints: simulations and the assistant. Stateless apart from a run log of parameters."""
from __future__ import annotations

from decimal import Decimal
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from fastapi.encoders import jsonable_encoder
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy import select

from atlas_research import assistant as assistant_mod
from atlas_simulation import accounting as acc
from atlas_simulation.models import MODELS, parameter_schema, run_model, sensitivity
from sector_core import models as m
from sector_core.disclosure import public_filter

from ..deps import Db, strict_limit

router = APIRouter()


@router.get("/simulations", tags=["simulation"])
def simulations(db: Db) -> dict:
    out = []
    for rec in db.scalars(select(m.SimulationModel).where(public_filter(m.SimulationModel)).order_by(m.SimulationModel.id)):
        if rec.slug in MODELS:
            out.append({"slug": rec.slug, "name": rec.name, "category": rec.category, "summary": rec.summary, "details": rec.details,
                        "classification": rec.classification, "parameters": parameter_schema(rec.slug)})
    return {"models": out,
            "notice": "All labs are synthetic and illustrative. They use fictional quantities and make no statement about any real carrier, agency, route or place."}


class RunRequest(BaseModel):
    params: dict[str, Any] = Field(default_factory=dict)
    seed: int = Field(42, ge=0, le=2**31 - 1)


@router.post("/simulations/{slug}/run", tags=["simulation"], dependencies=[Depends(strict_limit("sim", 240))])
def simulate(slug: str, req: RunRequest, db: Db) -> dict:
    if slug not in MODELS:
        raise HTTPException(404, "Unknown model")
    try:
        result = run_model(slug, req.params, req.seed)
    except ValidationError as exc:
        raise HTTPException(422, [{"field": ".".join(str(x) for x in e["loc"]), "message": e["msg"]} for e in exc.errors()])
    db.add(m.SimulationRun(model_slug=slug, params=result["params"], seed=req.seed, summary={"headline": result["headline"]}))
    db.commit()
    return result


@router.post("/simulations/{slug}/sensitivity", tags=["simulation"], dependencies=[Depends(strict_limit("sens", 120))])
def simulate_sensitivity(slug: str, req: RunRequest) -> dict:
    if slug not in MODELS:
        raise HTTPException(404, "Unknown model")
    try:
        return sensitivity(slug, req.params, req.seed)
    except ValidationError as exc:
        raise HTTPException(422, [{"field": ".".join(str(x) for x in e["loc"]), "message": e["msg"]} for e in exc.errors()])


class AskRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=assistant_mod.MAX_QUESTION)
    mode: str = Field("beginner", pattern="^(beginner|advanced)$")


@router.get("/assistant/status", tags=["assistant"])
def assistant_status() -> dict:
    gen = assistant_mod.generative_available()
    return {"mode": "generative" if gen else "extractive", "generative": gen,
            "description": ("Answers are written by an AI model from retrieved Atlas passages and cite them." if gen else
                            "No AI model is configured. The assistant retrieves and shows the most relevant Atlas passages with their sources."),
            "examples": ["Why are 12 tons still 12 tons after three legs?", "Why can a lower-paying load leave more surplus?", "Do eight boardings mean eight people?",
                         "Can FAF4 and FAF5 be compared?", "What is proof of delivery?", "What does a freight broker do?", "How is a TEU different from a ton?", "What is the difference between an order and a shipment?"]}


@router.post("/accounting/{kind}", tags=["simulation"], dependencies=[Depends(strict_limit("acct", 120))])
def accounting(kind: str, body: dict[str, Any]) -> dict:
    """The tested calculation functions, for fictional inputs. Nothing is stored or logged."""
    try:
        if kind == "freight":
            out = acc.freight_activity(body["tons"], [(x["mode"], x["miles"]) for x in body["legs"][:20]])
        elif kind == "dispatch":
            allowed = ("offered_revenue", "loaded_miles", "empty_miles", "variable_cost_per_mile", "fixed_allocation", "fuel_surcharge", "surcharge_included", "adjustment")
            if set(body) - set(allowed):
                raise acc.AccountingError("unexpected field")
            out = acc.load_economics(**{"variable_cost_per_mile": None, "fixed_allocation": None} | body)
        elif kind == "passenger":
            out = acc.passenger_activity(int(body["travelers"]), [(x["mode"], x["miles"]) for x in body["legs"][:20]])
        elif kind == "deliveries":
            out = acc.count_deliveries(body["acknowledgements"][:200])
        elif kind == "receipt":
            out = acc.reconcile_receipt(body["receipt_total"], body["invoice_total"])
        else:
            raise HTTPException(404, "Unknown calculation")
    except (acc.AccountingError, ArithmeticError, KeyError, TypeError, ValueError) as exc:
        raise HTTPException(422, f"Cannot calculate: {exc}") from exc
    return {"kind": kind, "result": jsonable_encoder(out, custom_encoder={Decimal: str}), "synthetic": True}


@router.post("/assistant/ask", tags=["assistant"], dependencies=[Depends(strict_limit("ask", 60))])
def ask(req: AskRequest, db: Db) -> dict:
    return assistant_mod.answer(db, req.question, req.mode)
