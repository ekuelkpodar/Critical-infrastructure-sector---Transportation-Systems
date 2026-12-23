# Content format

Each YAML file fills one table. `uv run atlas seed` loads it and can be run again safely.

```yaml
table: transport_archetypes
items:
- slug: container                 # lowercase, unique in the table; never reuse one
  name: Intermodal container
  category: Cargo units           # used by the filters
  summary: One plain sentence.
  details:                        # text, or a list of text
    what_it_carries: Almost any packaged goods.
  sources: [bic, imo-containers]  # at least one, from ../sources.yaml
  related: ["CLASSIFIED_AS mode:maritime", "course:intermodal-transfers"]
  last_verified: '2026-12-23'     # the day you opened the source, or leave it out
```

`related` is a graph link: `<prefix>:<slug>`, with an optional type in front. The default type is `RELATED_TO`. The allowed types are in `REL_TYPES` in `packages/sector-core/sector_core/registry.py`. `A DEPENDS_ON B` means A needs a service that B supplies. A link to something that does not exist is reported by the loader and dropped.

| File | Table | Prefix | Extra fields | `details` |
|---|---|---|---|---|
| modes | transport_modes | mode | position | visitor_question, answer, service_users, operator_roles, occupations, ownership_models, revenue_categories, cost_categories, terminology, oversight, technology, accessibility, dependencies, continuity_practices, primary_references, indicator |
| archetypes | transport_archetypes | archetype | kind (vehicle, infrastructure, service, cargo-unit), modes | what_it_carries, who_runs_it, how_it_is_counted, lifecycle, who_works_on_it, environment, easily_confused_with |
| glossary | glossary_terms | term | | example, common_mistake |
| concepts | transport_concepts | concept | | what_it_means, how_it_is_counted |
| commodities | materials | commodity | sctg | how_it_moves, counting_tip |
| ecosystem | industry_categories | category | crosswalk | role, examples, how_it_relates_to_the_sector |
| organizations | organizations | org | org_type, hq_country, website | what_to_use_it_for |
| technology | technologies | technology | | layer, why_it_matters, where_it_is_used, limits, safe_use |
| threats | threat_categories | threat | | what_it_can_do, how_to_prevent_it, how_to_notice_it, first_response, what_staff_should_know |
| controls | security_controls | control | | csf_function, objective, owner, evidence, cadence, verification, limitations, threats_addressed, standards |
| safety | safety_controls | safety | | why_it_matters, key_elements, common_pitfalls, scope_note |
| continuity | guidance_topics | guidance | module | principles, checklist, training_points |
| regulations | regulatory_documents | regulation | issuing_authority, jurisdiction, doc_type, dates, legal_status, official_url, versions | who_should_check, relevant_controls, note |
| cases | incidents | case | date, incident_category, investigation_status, official_url, lessons | documented_facts, consequences, findings, unknowns, remediation |
| courses | learning_courses | course | level, modules, quiz (`answer` counts from 0) | objectives, further_reading |
| assessment | assessment_templates | | | disclaimer, scale, domains |

## Rules

- Use short sentences and everyday words. Explain a term the first time.
- Never invent a number, citation, link or date. Leave out what you cannot support.
- No real routes, sites, people or company weaknesses.
- Mark a proposal as `proposed_rule`. A proposal is not a rule.
