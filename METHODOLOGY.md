# Method

## Counting goods

A **shipment** is one movement under one set of papers. A **leg** is one part of it on one vehicle.

- Count cargo weight **once** per shipment, however many legs it has.
- Count work as **ton-miles**: tons times miles, added over the legs.
- A transfer between vehicles is not a delivery. A repeated receipt is not a second delivery.

Worked example, fictional: 12 short tons travel 40 miles by truck, 600 by rail and 60 by truck. That is 12 tons, 700 miles and 8,400 ton-miles. It is not 36 tons.

## Counting people

A **boarding** is one person getting on one vehicle. Four people who ride a bus for 3 miles and then a train for 7 make 4 journeys, 8 boardings and 40 passenger-miles. Boardings never tell you how many different people travelled. Airline enplanements are boardings too.

## Load economics

```
left over = offer + surcharge billed on top + adjustment
            - (loaded miles + empty miles) x variable cost per mile
            - fixed share
```

Load A offers $1,800 and needs 100 empty miles. Load B offers $1,700 and needs 20. At $1.50 a mile, B saves $120 and gives up $100, so it leaves $20 more. The result is a teaching figure, not profit after tax.

## Statistics

| Topic | Rule |
|---|---|
| Source | Official published totals only. Each row keeps its source, edition, period and retrieval date |
| Freight (FAF5.7.1) | Modeled estimates. Weight in thousand short tons, value in constant 2017 dollars. State totals are for the state **where domestic movement begins** |
| Projections | Stored as separate measures. Never joined to estimates as one line |
| FAF5 and FAF6 | Different base years. The app does not splice them |
| Transit | Agency fiscal years. A state total means the state of the agency's headquarters |
| Jobs and pay (QCEW) | Private employers in NAICS 48-49. This is a stand-in for the sector. It leaves out the self-employed, most railroad jobs, public transit agencies and the Postal Service |
| Diesel prices | Observed prices. They are never used as a load assumption |
| Postal Service | Says nothing about private parcel volume |
| Emissions | EPA's national shares for 2022. The 0.2 kg per ton-mile example is made up |

**Comparing measures.** Before two measures share a chart, the app checks unit, period type, place basis, price basis, mode definition and denominator. If any differ, it blocks the comparison and lists the reasons.

**Missing data.** Four states stay apart: withheld by the source, withheld by the Atlas, not available, and a real zero. The Atlas withholds a state transit total when fewer than three agencies stand behind it. Withheld cells are never estimated.

**Refreshing.** An adapter checks columns, units, duplicates and places, then shows a cell-by-cell difference. New data waits for a reviewer and an administrator. If a source changes its layout, the load stops and the last good version stays live. The first load of the BTS monthly file reports 12 duplicate rows; they are dropped and logged.

There is no overall "transportation health score", because no published method supports one.

## Labs

The four labs use fictional numbers. Two offer seeded random trials. The bands show how the *made-up inputs* vary. They do not show that a model is right.

## Self-check

Fifty-two questions in 13 areas, scored from 0 to 5. "Not in place" counts as 0. "I don't know" is not scored and lowers coverage. "Does not apply" is left out. Unanswered is left out and lowers coverage. An area with no scored answer has no score. The result is private and is not a certification.

## Content

Teaching text is original and cites primary sources. "Last verified" is the date the cited page was checked during this build. Several agency sites refused automated access, so some links were confirmed through the Code of Federal Regulations or another official page instead. [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) lists them.
