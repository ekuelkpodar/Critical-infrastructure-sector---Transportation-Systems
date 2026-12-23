# Comparison with the Chemical Intelligence Atlas

- **Reference:** `ekuelkpodar/Critical-infrastructure-sector---Chemical` at `0e6da46af1c7aa02f3da303b85891f81779b7b4b`, read only
- **This repository started from:** `6b37c67c500b7993c052d68cd1eba1e5e70afaf7`

**Reuse decision.** The reference has no license file. It has the same owner as this repository, and the brief asks for its foundation to be adapted, so general code was reused. No chemical content, data, database, screenshots, secrets or Git history were copied.

**How to read the table.** *Adapted* means the reference page was reworked. *New* means it was written for this app. Every target route is opened by `tests/e2e/routes.spec.ts` or by the link crawl (651 addresses, all answered). The last column names the deeper test, if there is one. "Routes" means only that check plus a visual look.

| Reference route | What a reader does there | Transportation route | Decision | Deeper test |
|---|---|---|---|---|
| `/` | Start | `/` | New | flows: opening question |
| `/overview` | See key measures and their source | `/overview` | Adapted | `test_overview_measures_carry_provenance…` |
| `/atlas` | Compare states | `/atlas` | Adapted; two-place comparison added | flows: state atlas |
| `/chemicals`, `/chemicals/[slug]` | Look something up | `/encyclopedia`, `/encyclopedia/[slug]` | New content. The 3D molecule viewer became a container diagram | Routes |
| `/fertilizer` | Go deep on one segment | `/freight` | New | flows: follow a load |
| `/segments/[slug]` | Read about one segment | `/modes`, `/modes/[slug]` | New | Routes |
| `/raw-materials`, `/raw-materials/[slug]` | See what goes in | `/commodities`, `/commodities/[slug]` | Adapted | Routes |
| `/supply-chain` | Follow the chain | `/freight`, `/dependencies` | New | flows: follow a load |
| `/trade` | See imports and exports | `/statistics` (cross-border freight), `/commodities` | Merged. There is no separate trade page | Routes |
| `/statistics` | Explore trends | `/statistics` | Adapted | `test_measures_that_do_not_belong_together…` |
| `/economy` | Output and prices | `/economy`, `/workforce` | Adapted; workforce split out | Routes |
| `/environment` | Emissions | `/environment` | New | `test_containers_and_emissions` |
| `/industries`, `/industries/[code]` | Browse industry codes | Same | Adapted; strict and broad scope added | flows: industry scope |
| `/ecosystem`, `/ecosystem/[slug]` | See who does what | Same | Adapted | Routes |
| `/organizations`, `/organizations/[slug]` | Find a body | Same; public bodies only, no company directory | Adapted | Routes |
| `/facilities`, `/facilities/[slug]` | Learn generic site types | `/encyclopedia` (infrastructure entries) | Merged | Routes |
| `/graph` | Explore links | `/graph` | Adapted; list view for keyboard use | Routes, accessibility |
| `/cross-sector` | See dependencies | `/dependencies`, `/sectors`, `/sectors/[slug]` | Adapted | `test_only_the_transportation_sector_has_content` |
| `/technology`, `/technology/[slug]` | Learn the systems | Same | Adapted | Routes |
| `/emerging-tech`, `/emerging-tech/[slug]` | Learn what is new | `/technology` | Merged | Routes |
| `/cyber`, `/cyber/[slug]` | Learn threats | `/threats`, `/threats/[slug]` | Adapted | Routes |
| `/cyber-defense`, `/cyber-defense/[slug]` | Learn controls | `/defense`, `/defense/[slug]` | Adapted; owner, evidence and review interval on each | Routes |
| `/physical-security`, `/process-safety` and their `[slug]` pages | Learn safety | `/safety`, `/safety/[slug]` | Merged; physical security of sites is left out on purpose | Routes |
| `/emergency`, `/resilience` and their `[slug]` pages | Plan and recover | `/continuity`, `/continuity/[slug]`, `/continuity/tabletop` | Merged; tabletop is new | flows: tabletop |
| `/incidents`, `/incidents/[slug]` | Read cases | `/cases`, `/cases/[slug]` | Adapted | Routes |
| `/regulations`, `/regulations/[slug]` | Check a rule's status | Same | Adapted | `test_proposals_are_not_shown_as_rules` |
| `/assessment` | Private self-check | `/assessment` | Adapted; separate answer states and coverage | flows: guest and account; `test_private_assessments_stay_with_their_owner` |
| `/simulation` | Experiment | `/lab` | New models | `test_labs_are_reproducible_synthetic_and_bounded` |
| `/research` | Find papers | `/research` | Adapted | Routes |
| `/assistant` | Ask | `/assistant` | Adapted; tested arithmetic added | flows: assistant; `test_assistant_*` |
| `/academy`, `/academy/[slug]` | Learn | Same | Adapted; new courses | flows: lesson and quiz |
| `/reports` | Build a brief | `/reports` | Adapted | Routes |
| `/collections/[token]` | Open a shared list | Same | Adapted | `test_shared_links_carry_public_pages_only` |
| `/data` | Check sources | `/sources` | Adapted; comparison checker added | `test_every_observation_row_names_its_dataset…` |
| `/search`, `/browse/[group]` | Find a page | Same | Adapted | flows: search |
| `/account` | Sign in, delete account | Same | Adapted | flows: account; `test_account_deletion…` |
| `/admin` | Review and publish | `/admin` | Adapted; correct, withdraw, roll back | `test_correct_retract_and_restore…` |

New here, with no reference page: `/passengers`, `/dispatch`, `/glossary`, `/sectors/transportation-systems/*`.

## Where this app does less

- **Search** was compared only by feature, not by ranking quality.
- **3D.** The reference has rotating 3D molecules. This app uses flat drawings with a text equivalent.
- **Trade** has no page of its own.
- **Encyclopedia pictures** show the mode, not each item. The container entries have their own diagram.
- **Tests marked "Routes"** prove that a page loads, passes the accessibility check where sampled, and has no broken links. They do not prove that its text is right.
