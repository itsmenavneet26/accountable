"""The sample data (R60 to R64), and the `npm run seed` and `npm run reset:empty` commands (R5, R5a)."""

import argparse
import calendar
import random
import sys
import threading
from datetime import date, datetime, time, timedelta

import sqlalchemy as sa

from . import clock, rules
from .db import activities, contacts, deals, get_engine, has_changed, metadata, organizations, set_changed

ORGANIZATIONS = [
    ("Northwind Logistics", "northwind-logistics.com", "Logistics", "Runs 400 trucks across the Midwest. Cares about on-time delivery above all."),
    ("Halcyon Health", "halcyonhealth.org", "Healthcare", "Group of 14 clinics. Procurement goes through the operations director."),
    ("Brightline Retail", "brightline.shop", "Retail", "Fashion retailer with 60 stores and a growing online shop."),
    ("Corvid Finance", "corvidfinance.com", "Finance", "Mid-sized lender. Long security reviews, so start them early."),
    ("Ardent Manufacturing", "ardentmfg.com", "Manufacturing", "Makes precision parts for the auto industry. Two plants."),
    ("Juniper Foods", "juniperfoods.co", "Food and drink", "Wholesale food supplier to restaurants. Budget is tight this year."),
    ("Meridian Insurance", "meridian-ins.com", "Insurance", "Regional insurer modernizing its claims process."),
    ("Tessellate Studio", "tessellate.studio", "Media", "Design agency. Refers clients to us when they need engineering."),
    ("Pinecrest Schools", "pinecrestschools.edu", "Education", "Private school group, 9 campuses."),
    ("Lumen Energy", "lumenenergy.com", "Energy", "Solar and battery operator with sites in three states."),
    ("Kestrel Software", "kestrel.dev", "Software", "Developer tools company. Technical buyers, quick decisions."),
    ("Harborview Legal", "harborviewlegal.com", "Legal services", "Law firm with 120 staff. Interested in document automation."),
]

FIRST_NAMES = [
    "Dana", "Marcus", "Priya", "Elena", "James", "Aisha", "Tom", "Grace", "Luis", "Hannah", "Omar", "Chloe",
    "Ravi", "Sofia", "Daniel", "Mei", "Ethan", "Nora", "Samuel", "Isabel", "Kofi", "Lena", "Victor", "Amara",
    "Ben", "Yuki", "Carlos", "Fatima", "Owen", "Zara", "Peter", "Leah", "Andre", "Maya", "Felix", "Ruth",
    "Hugo", "Iris", "Jonah", "Tara",
]
LAST_NAMES = [
    "Whitfield", "Lee", "Nair", "Rossi", "Okafor", "Khan", "Becker", "Holm", "Ortega", "Schmidt", "Haddad",
    "Martin", "Iyer", "Costa", "Novak", "Chen", "Walsh", "Lindqvist", "Adeyemi", "Moreau", "Mensah", "Fischer",
    "Petrov", "Diallo", "Hughes", "Tanaka", "Reyes", "Rahman", "Price", "Ali", "Brennan", "Cohen", "Dubois",
    "Patel", "Weber", "Gallagher", "Park", "Silva", "Kerr", "Bose",
]
JOB_TITLES = [
    "Operations director", "Head of IT", "Chief financial officer", "Procurement manager", "Product manager",
    "Chief technology officer", "Engineering manager", "Head of digital", "Managing director", "Finance manager",
]

# (name, organization index, value, months ago it closed)
WON = [
    ("POS integration", 2, 38000, 0), ("Quality analytics", 4, 72000, 1), ("Freight tracking API", 0, 54000, 2),
    ("Clinic scheduling app", 1, 86000, 3), ("Payments reconciliation", 3, 64500, 4), ("Supplier portal", 5, 41000, 5),
    ("Policy admin upgrade", 6, 96000, 6), ("Brand site rebuild", 7, 23500, 7), ("Student records sync", 8, 47000, 8),
    ("Grid monitoring dashboard", 9, 110000, 9), ("Cloud cost review", 10, 18000, 10),
    ("Inventory forecasting", 2, 58000, 11),
    # Won before the last 12 months, so the dashboard can compare with the year before.
    ("Data warehouse setup", 3, 145000, 13), ("Fleet telematics", 0, 140000, 15), ("EHR integration", 1, 120000, 18),
    ("Plant floor IoT", 4, 115000, 21),
]
LOST = [
    ("Warehouse app", 5, 41000, 1), ("Broker portal", 6, 26000, 2), ("Ecommerce replatform", 2, 132000, 5),
    ("Tutor marketplace", 8, 15000, 8), ("Trading desk tools", 3, 88000, 10),
]
# (stage, name, organization index, value, days from today to the close date, probability set by hand)
OPEN = [
    ("new", "Fleet analytics pilot", 0, 18000, 47, None), ("new", "Patient portal discovery", 1, 12500, 73, None),
    ("new", "Loyalty app audit", 2, 8000, -6, None), ("new", "Developer portal", 10, 30000, 60, None),
    ("qualified", "Risk dashboard build", 3, 64000, 57, None), ("qualified", "MES integration", 4, 95000, 98, None),
    ("qualified", "Ordering portal", 5, 27500, -3, None), ("qualified", "Solar asset tracker", 9, 36000, 80, None),
    ("proposal", "Data platform retainer", 1, 120000, 42, None), ("proposal", "Claims workflow", 6, 48000, 18, None),
    ("proposal", "Design system", 7, 22000, 37, None),
    ("negotiation", "Route optimization rollout", 0, 145000, 14, 80),
    ("negotiation", "Support retainer 2027", 3, 36000, -4, None), ("negotiation", "LMS migration", 8, 54000, 36, None),
]

CALLS = [
    "Call with {first}: agreed the scope for phase one", "Call with {first} about budget and timing",
    "Discovery call with {first}. Three teams want this", "Call with {first} to walk through the proposal",
    "Check-in call with {first}. No blockers so far", "Call with {first}: legal wants changes to the terms",
]
EMAILS = [
    "Sent {first} the proposal", "Emailed {first} the case study they asked for", "Sent {first} the revised quote",
    "Emailed {first} a summary of the meeting", "Sent {first} the security questionnaire answers",
    "Emailed {first} to book a demo",
]
NOTES = [
    "Budget frozen until the next quarter", "{first} is the decision maker, the CFO signs off",
    "Competing with an in-house build", "They want a fixed price for phase one",
    "Good fit. Decision expected after their board meeting", "Asked for references from the same industry",
]
FOLLOW_UPS = [
    "Call {first} about the proposal", "Send {first} the revised quote", "Email {first} the contract terms",
    "Check in with {first} after the demo", "Prepare the discovery agenda for {first}",
    "Book the kickoff with {first}", "Chase {first} for the signed order form",
]


def _at(rng: random.Random, day: date) -> datetime:
    return datetime.combine(day, time(rng.randint(9, 17), rng.choice([0, 15, 30, 45])))


def _day_in_month(rng: random.Random, today: date, months_ago: int) -> date:
    first = rules.add_months(rules.month_start(today), -months_ago)
    last_day = today.day if months_ago == 0 else calendar.monthrange(first.year, first.month)[1]
    return first.replace(day=rng.randint(1, last_day))


def sample_data(today: date) -> dict:
    """Every row of the sample data, built from a fixed seed with dates relative to today."""
    rng = random.Random(2026)
    stamp = datetime.combine(today, time(9, 0))
    data = {"organizations": [], "contacts": [], "deals": [], "activities": []}

    for i, (name, site, industry, notes) in enumerate(ORGANIZATIONS, start=1):
        data["organizations"].append(dict(id=i, name=name, website=site, industry=industry, notes=notes,
                                          created_at=stamp, updated_at=stamp))

    people = list(zip(FIRST_NAMES, rng.sample(LAST_NAMES, len(LAST_NAMES))))
    org_contacts: dict[int, list[int]] = {}
    for i, (first, last) in enumerate(people, start=1):
        org_id = (i - 1) // 3 + 1 if i <= 36 else None  # three per organization, four freelancers
        domain = ORGANIZATIONS[org_id - 1][1] if org_id else "gmail.com"
        data["contacts"].append(dict(
            id=i, first_name=first, last_name=last, email=f"{first}.{last}@{domain}".lower(),
            phone=f"+1 (555) {rng.randint(200, 989)}-{rng.randint(1000, 9999)}",
            job_title=rng.choice(JOB_TITLES) if org_id else "Freelance consultant", organization_id=org_id,
            status=rng.choices(["lead", "qualified", "customer"], [5, 4, 1])[0],
            created_at=stamp, updated_at=stamp))
        if org_id:
            org_contacts.setdefault(org_id, []).append(i)
    first_name = {c["id"]: c["first_name"] for c in data["contacts"]}

    def add_activity(kind, description, occurred, contact_id=None, deal_id=None, follow_up=None, done=False):
        data["activities"].append(dict(
            id=len(data["activities"]) + 1, kind=kind, contact_id=contact_id, deal_id=deal_id,
            description=description, from_stage=None, to_stage=None, occurred_at=occurred,
            follow_up_date=follow_up, follow_up_done=done, created_at=occurred, updated_at=occurred))

    def add_deal(name, org_index, stage, value, close, probability=None, last_move=None):
        deal_id = len(data["deals"]) + 1
        org_id = org_index + 1
        contact_id = rng.choice(org_contacts[org_id])
        path = {"won": rules.STAGE_KEYS[:5], "lost": ["new", "qualified", "proposal", "lost"]}.get(
            stage, rules.STAGE_KEYS[: rules.STAGE_KEYS.index(stage) + 1])
        end = last_move or close
        start = end - timedelta(days=rng.randint(30, 90))
        step = (end - start) / max(len(path) - 1, 1)
        for n, (before, after) in enumerate(zip(path, path[1:]), start=1):
            when = _at(rng, start + step * n)
            data["activities"].append(dict(
                id=len(data["activities"]) + 1, kind="stage_change", contact_id=contact_id, deal_id=deal_id,
                description=f"Moved from {rules.STAGE_NAMES[before]} to {rules.STAGE_NAMES[after]}",
                from_stage=before, to_stage=after, occurred_at=when, follow_up_date=None, follow_up_done=False,
                created_at=when, updated_at=when))
        created = _at(rng, start)
        column = [d for d in data["deals"] if d["stage"] == stage]
        data["deals"].append(dict(
            id=deal_id, name=name, organization_id=org_id, contact_id=contact_id, stage=stage,
            value_cents=value * 100, probability=probability if probability is not None else rules.default_probability(stage),
            close_date=close, position=len(column), created_at=created, updated_at=created))
        if stage == "won":
            data["contacts"][contact_id - 1]["status"] = "customer"
        return deal_id, start, end

    timeline: list[tuple[int, date, date]] = []  # deal id, first day, last day for its activities
    for name, org, value, months_ago in WON:
        timeline.append(add_deal(name, org, "won", value, _day_in_month(rng, today, months_ago)))
    for name, org, value, months_ago in LOST:
        timeline.append(add_deal(name, org, "lost", value, _day_in_month(rng, today, months_ago)))
    open_ids = []
    for n, (stage, name, org, value, days, probability) in enumerate(OPEN):
        last_move = today - timedelta(days=1 + n % 9 if n else 0)  # the newest move was today
        deal = add_deal(name, org, stage, value, today + timedelta(days=days), probability, last_move)
        timeline.append(deal)
        open_ids.append(deal[0])
    deal_contact = {d["id"]: d["contact_id"] for d in data["deals"]}

    def describe(templates, contact_id):
        return rng.choice(templates).format(first=first_name[contact_id])

    # Follow-ups: overdue, due today and soon, later, and done.
    follow_up_plan = [-5, -3, -2, -1, 0, 1, 3, 5, 8, 12, 21, 30, -9, -14, -20, -30, -45]
    for n, offset in enumerate(follow_up_plan):
        due = today + timedelta(days=offset)
        occurred = _at(rng, min(today, due) - timedelta(days=rng.randint(2, 7)))
        kind = rng.choice(["call", "email", "note"])
        if n % 2 == 0:
            deal_id = open_ids[n % len(open_ids)]
            contact_id, target = deal_contact[deal_id], {"deal_id": deal_id}
        else:
            contact_id = rng.randint(1, 40)
            target = {}
        add_activity(kind, describe(FOLLOW_UPS, contact_id), occurred, contact_id=contact_id,
                     follow_up=due, done=n >= 12, **target)

    # Activities on each deal while it was open.
    for deal_id, first, last in timeline:
        for _ in range(2 if deal_id in open_ids else 1):
            kind = rng.choice(["call", "email", "note"])
            day = first + timedelta(days=rng.randint(0, max((last - first).days, 0)))
            contact_id = deal_contact[deal_id]
            add_activity(kind, describe({"call": CALLS, "email": EMAILS, "note": NOTES}[kind], contact_id),
                         _at(rng, day), contact_id=contact_id, deal_id=deal_id)

    # Activities on contacts, up to 80 in all.
    while len([a for a in data["activities"] if a["kind"] != "stage_change"]) < 80:
        contact_id = rng.randint(1, 40)
        kind = rng.choice(["call", "email", "note"])
        add_activity(kind, describe({"call": CALLS, "email": EMAILS, "note": NOTES}[kind], contact_id),
                     _at(rng, today - timedelta(days=rng.randint(1, 120))), contact_id=contact_id)

    return data


def load(engine: sa.Engine, sample: bool) -> dict:
    """Replace everything with the sample data, or with nothing."""
    data = sample_data(clock.today()) if sample else {}
    with engine.begin() as conn:
        metadata.drop_all(conn)
        metadata.create_all(conn)
        for table in (organizations, contacts, deals, activities):
            rows = data.get(table.name)
            if rows:
                conn.execute(sa.insert(table), rows)
        set_changed(conn, False)
    counts = {name: len(rows) for name, rows in data.items()}
    counts["activities"] = sum(1 for a in data.get("activities", []) if a["kind"] != "stage_change")
    return counts


PIPE_WAIT_SECONDS = 10


def _read_piped_line() -> str:
    """Read an answer piped in, but give up rather than wait forever on a pipe nobody writes to."""
    lines: list[str] = []
    reader = threading.Thread(target=lambda: lines.append(sys.stdin.readline()), daemon=True)
    reader.start()
    reader.join(PIPE_WAIT_SECONDS)
    return lines[0] if lines else ""


def confirm(question: str) -> bool:
    print(question)
    print("> ", end="", flush=True)
    answer = sys.stdin.readline() if sys.stdin.isatty() else _read_piped_line()
    if answer == "":  # nothing to read from, so don't wait
        return False
    return answer.strip().lower() == "yes"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Reset Accountable's data to the sample data, or empty it.")
    parser.add_argument("--yes", action="store_true", help="don't ask first")
    parser.add_argument("--empty", action="store_true", help="leave the database empty")
    args = parser.parse_args(argv)

    engine = get_engine()
    metadata.create_all(engine)
    with engine.connect() as conn:
        changed = has_changed(conn)
    command = "npm run reset:empty" if args.empty else "npm run seed"
    if changed and not args.yes:
        question = ("This deletes all your data and leaves Accountable empty." if args.empty
                    else "This replaces your data with the sample data.")
        if not confirm(f"{question} Type yes to continue."):
            print(f"Nothing was changed. Run {command} -- --yes to {'empty' if args.empty else 'replace'} the data "
                  "without being asked.")
            return 1

    counts = load(engine, sample=not args.empty)
    if args.empty:
        print("The database is empty. Open Accountable to add your first records.")
    else:
        print(f"The sample data is back: {counts['organizations']} organizations, {counts['contacts']} contacts, "
              f"{counts['deals']} deals and {counts['activities']} activities.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
