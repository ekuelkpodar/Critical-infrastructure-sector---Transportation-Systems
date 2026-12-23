"""Registry describing each content table: its model, knowledge-graph prefix/type and public route.

A new *kind* of content is one entry here plus one YAML file. Routes are written without the sector prefix;
the web app also serves every one of them under /sectors/transportation-systems.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from . import models as m


@dataclass(frozen=True)
class ContentType:
    table: str
    model: type
    prefix: str
    node_type: str          # knowledge-graph entity type
    label: str              # human label (singular)
    route: str              # public route template, {slug} substituted
    columns: tuple[str, ...] = ()        # top-level YAML fields stored as real columns
    extras: tuple[str, ...] = ()         # top-level YAML fields stored in `extra`
    children: tuple[str, ...] = field(default=())  # nested collections handled by the loader

    def route_for(self, record: Any) -> str:
        return self.route.format(slug=record.slug)


CONTENT_TYPES: dict[str, ContentType] = {c.table: c for c in [
    ContentType("transport_modes", m.TransportMode, "mode", "Mode", "Transportation mode", "/modes/{slug}", columns=("position",)),
    ContentType("transport_archetypes", m.Archetype, "archetype", "Archetype", "Encyclopedia entry", "/encyclopedia/{slug}", columns=("kind", "modes")),
    ContentType("glossary_terms", m.GlossaryTerm, "term", "Term", "Glossary term", "/glossary?term={slug}"),
    ContentType("transport_concepts", m.Concept, "concept", "Concept", "Accounting or role concept", "/dependencies?concept={slug}"),
    ContentType("materials", m.Material, "commodity", "CommodityGroup", "Commodity group", "/commodities/{slug}", extras=("sctg",)),
    ContentType("industry_categories", m.IndustryCategory, "category", "Industry", "Ecosystem category", "/ecosystem/{slug}", children=("crosswalk",)),
    ContentType("organizations", m.Organization, "org", "Organization", "Organization", "/organizations/{slug}",
                columns=("website", "hq_country", "org_type"), extras=("parent",)),
    ContentType("technologies", m.Technology, "technology", "Technology", "Technology", "/technology/{slug}"),
    ContentType("threat_categories", m.ThreatCategory, "threat", "HazardCategory", "Threat category", "/threats/{slug}"),
    ContentType("security_controls", m.SecurityControl, "control", "SecurityControl", "Defensive control", "/defense/{slug}"),
    ContentType("safety_controls", m.SafetyControl, "safety", "SafetyControl", "Safety management topic", "/safety/{slug}"),
    ContentType("guidance_topics", m.GuidanceTopic, "guidance", "SafetyControl", "Continuity topic", "/continuity/{slug}", columns=("module",)),
    ContentType("regulatory_documents", m.RegulatoryDocument, "regulation", "Regulation", "Regulation or standard", "/regulations/{slug}",
                columns=("issuing_authority", "jurisdiction", "doc_type", "publication_date", "revision_date", "effective_date", "legal_status", "official_url"),
                children=("versions",)),
    ContentType("incidents", m.Incident, "case", "Incident", "Historical case", "/cases/{slug}",
                columns=("date", "incident_category", "investigation_status", "official_url"), children=("lessons",)),
    ContentType("learning_courses", m.LearningCourse, "course", "LearningModule", "Course", "/academy/{slug}",
                columns=("level",), children=("modules", "quiz")),
    ContentType("simulation_models", m.SimulationModel, "simulation", "LearningModule", "Lab", "/lab?model={slug}"),
    ContentType("assessment_templates", m.AssessmentTemplate, "assessment", "LearningModule", "Assessment template", "/assessment"),
]}

PREFIX_TO_TYPE: dict[str, ContentType] = {c.prefix: c for c in CONTENT_TYPES.values()}

# Direction convention: read every edge as "source REL target".
#   A DEPENDS_ON B        A requires a service supplied by B
#   A SUPPLIES_CATEGORY B A provides a category of good or service to B
#   A CARRIED_BY_MODE B   shipment/leg/service A is moved by mode B
#   A CONTAINS_LEG B      journey or shipment A includes leg B
#   A TRANSFERS_TO B      administrative handoff or physical transfer from leg A to leg B
#   A MEASURED_BY B       concept or mode A is counted by metric B
#   A OVERSEEN_BY B       institutional oversight of A by organisation B
#   A PERFORMED_BY B      activity A is done by role B
REL_TYPES = (
    "BELONGS_TO", "CLASSIFIED_AS", "USED_IN", "DEPENDS_ON", "SUPPLIES_CATEGORY", "CARRIED_BY_MODE", "CONTAINS_LEG", "TRANSFERS_TO",
    "MEASURED_BY", "OVERSEEN_BY", "PERFORMED_BY", "PRECEDES", "RELATED_TO", "REGULATED_BY", "GUIDED_BY", "PROTECTED_BY", "MITIGATED_BY",
    "ASSOCIATED_WITH", "REPORTED_BY", "DOCUMENTED_IN",
)
# How an edge should be read: goods or people moving, paperwork changing hands, or an institution's role.
REL_NATURE = {
    "CARRIED_BY_MODE": "physical movement", "CONTAINS_LEG": "physical movement", "TRANSFERS_TO": "physical movement",
    "PERFORMED_BY": "administrative handoff", "PRECEDES": "administrative handoff", "OVERSEEN_BY": "institutional oversight",
    "REGULATED_BY": "institutional oversight", "GUIDED_BY": "institutional oversight", "DEPENDS_ON": "service dependency",
    "SUPPLIES_CATEGORY": "service dependency", "MEASURED_BY": "measurement", "REPORTED_BY": "measurement", "DOCUMENTED_IN": "measurement",
}


def parse_related(entry: str) -> tuple[str, str]:
    """'GUIDED_BY regulation:nist-csf-2' -> ('GUIDED_BY', 'regulation:nist-csf-2')."""
    parts = entry.strip().split(None, 1)
    if len(parts) == 2 and parts[0] in REL_TYPES:
        return parts[0], parts[1].strip()
    return "RELATED_TO", entry.strip()
