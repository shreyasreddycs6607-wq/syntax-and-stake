import os
os.environ["DATABASE_URL"] = "sqlite:///test.db"
if os.path.exists("test.db"):
    os.remove("test.db")
from datetime import timedelta
from fastapi.testclient import TestClient
from app.main import app
from app.models import Issue, SessionLocal, utcnow

H = {"X-Officer-Token": "officer-dev"}


def test_all():
    with TestClient(app) as c:
        # AI classification fills type/severity when omitted; routed to a department with an SLA
        r = c.post("/issues", json={"description": "Dangerous pothole on MG Road near school", "voter": "a", "contact": "a@b.co"})
        assert r.status_code == 201, r.text
        a = r.json()
        assert (a["type"], a["severity"], a["department"], a["address"]) == ("pothole", "high", "Roads", "MG Road")
        assert a["sla_due_at"] and a["upvotes"] == 1 and not a["needs_review"]
        # unclear text -> type other, flagged for officer review
        b = c.post("/issues", json={"description": "something odd happening", "voter": "b"}).json()
        assert b["type"] == "other" and b["needs_review"]
        # duplicate detection: similar wording merges into the first ticket as an upvote
        d = c.post("/issues", json={"description": "huge pothole at MG Road near the school", "voter": "c"}).json()
        assert d["merged"] and d["tracking_id"] == a["tracking_id"] and d["upvotes"] == 2
        # a different place is NOT a duplicate
        e = c.post("/issues", json={"description": "pothole on Park Street", "voter": "d"}).json()
        assert not e["merged"] and e["tracking_id"] != a["tracking_id"]
        # upvote rules
        tid = a["tracking_id"]
        assert c.post(f"/issues/{tid}/upvote", json={"voter": "a"}).status_code == 409
        assert c.post(f"/issues/{tid}/upvote", json={"voter": "z"}).json()["upvotes"] == 3
        # media upload: validated type + size
        ok = c.post(f"/issues/{tid}/media", files={"file": ("x.png", b"\x89PNG....", "image/png")})
        assert ok.status_code == 201 and ok.json()["media"][0].startswith("/uploads/")
        assert c.get(ok.json()["media"][0]).status_code == 200
        assert c.post(f"/issues/{tid}/media", files={"file": ("x.exe", b"MZ", "application/x-msdownload")}).status_code == 415
        # officer routes need the token
        assert c.get("/officer/dashboard").status_code == 401
        assert c.get("/officer/dashboard", headers={"X-Officer-Token": "nope"}).status_code == 401
        # SLA breach -> auto-escalation on the next dashboard load
        with SessionLocal() as db:
            db.query(Issue).filter(Issue.tracking_id == tid).one().sla_due_at = utcnow() - timedelta(hours=1)
            db.commit()
        dash = c.get("/officer/dashboard", headers=H).json()
        first = dash["issues"][0]
        assert first["contact"] == "a@b.co"                                    # officers see the contact
        assert c.get(f"/issues/{tid}").json()["contact"] is None and c.get("/issues").json()[0]["contact"] is None   # public never does
        assert first["tracking_id"] == tid and first["escalated"] and first["overdue"]
        assert dash["stats"]["escalated"] == 1 and dash["stats"]["needs_review"] == 1
        assert any("SLA breached" in n["message"] for n in dash["notifications"])
        # officer: reassign (restarts SLA), progress, fix, manual escalate
        dep = next(x for x in dash["departments"] if x["name"] == "General")
        u = c.patch(f"/officer/issues/{b['tracking_id']}", headers=H, json={"department_id": dep["id"], "status": "in_progress", "note": "on it"}).json()
        assert u["status"] == "in_progress" and not u["needs_review"]
        f = c.patch(f"/officer/issues/{tid}", headers=H, json={"status": "fixed"}).json()
        assert f["status"] == "fixed" and not f["overdue"]
        assert [t["status"] for t in f["timeline"]][0] == "reported" and f["timeline"][-1]["status"] == "fixed"
        esc = c.post(f"/officer/issues/{e['tracking_id']}/escalate", headers=H, json={}).json()
        assert esc["escalated"]
        # fixed issue no longer counts as a duplicate target
        g = c.post("/issues", json={"description": "Dangerous pothole on MG Road near school", "voter": "q"}).json()
        assert not g["merged"]
        # error format
        assert c.get("/issues/NOPE").json() == {"error": "Issue not found"}
        assert c.post("/issues", json={"description": "x"}).status_code == 422
        assert c.post("/issues", json={"description": "x" * 2001, "voter": "z"}).status_code == 422   # server-side length limit


if __name__ == "__main__":
    test_all()
    print("ok")
