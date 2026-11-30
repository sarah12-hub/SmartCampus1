#!/usr/bin/env python3
"""Tests for QR attendance, attendance reports, study recommendations, the AI assistant
(against a local mock AI server) and campus analytics.   python3 tests/run_tests_phase2.py
Needs PHP (built-in server). Uses a throw-away SQLite database like run_tests.py."""
import json, os, re, subprocess, sys, time, threading, urllib.request, urllib.error, tempfile, sqlite3
from http.server import BaseHTTPRequestHandler, HTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tmp = tempfile.mkdtemp()
dbfile = os.path.join(tmp, "test.db")
con = sqlite3.connect(dbfile)
con.executescript(open(os.path.join(ROOT, "tests", "schema.sqlite.sql")).read())
con.executescript(open(os.path.join(ROOT, "sql", "seed.sql")).read().replace("USE smart_campus_bukuru;", ""))
con.commit(); con.close()

# ---- mock AI service
ai_requests = []
class AI(BaseHTTPRequestHandler):
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        ai_requests.append({"key": self.headers.get("x-api-key"), "body": body})
        out = json.dumps({"content": [{"type": "text", "text": "Mock answer about " + body["messages"][-1]["content"][:20]}]}).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out)
    def log_message(self, *a): pass
ai_server = HTTPServer(("127.0.0.1", 8096), AI)
threading.Thread(target=ai_server.serve_forever, daemon=True).start()

base_env = dict(os.environ, SC_DB_DSN="sqlite:" + dbfile, SC_DB_USER="", SC_DB_PASS="", SC_SECRET="test-secret", SC_UPLOAD_DIR=os.path.join(tmp, "uploads"))
server = subprocess.Popen(["php", "-S", "127.0.0.1:8095", "-t", ROOT], env=dict(base_env, ANTHROPIC_API_KEY="test-key", SC_AI_URL="http://127.0.0.1:8096/v1/messages"), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
nokey = subprocess.Popen(["php", "-S", "127.0.0.1:8094", "-t", ROOT], env=dict(base_env, ANTHROPIC_API_KEY=""), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.2)
BASE = "http://127.0.0.1:8095/api/index.php"
NOKEY = "http://127.0.0.1:8094/api/index.php"

fails = 0
def call(method, path, body=None, token=None, base=None):
    req = urllib.request.Request((base or BASE) + path, method=method, data=None if body is None else json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", **({"Authorization": "Bearer " + token} if token else {})})
    try:
        with urllib.request.urlopen(req) as r: return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b"{}")

def raw_call(path, token):
    req = urllib.request.Request(BASE + path, headers={"Authorization": "Bearer " + token})
    try:
        with urllib.request.urlopen(req) as r: return r.status, r.read(), r.headers
    except urllib.error.HTTPError as e: return e.code, e.read(), e.headers

def upload(path, fields, filename, content, token):
    boundary = "----P2Boundary"; parts = []
    for k, v in fields.items():
        parts += [("--%s\r\nContent-Disposition: form-data; name=\"%s\"\r\n\r\n%s\r\n" % (boundary, k, v)).encode()]
    parts += [("--%s\r\nContent-Disposition: form-data; name=\"file\"; filename=\"%s\"\r\nContent-Type: application/pdf\r\n\r\n" % (boundary, filename)).encode(), content, b"\r\n", ("--%s--\r\n" % boundary).encode()]
    req = urllib.request.Request(BASE + path, method="POST", data=b"".join(parts), headers={"Content-Type": "multipart/form-data; boundary=" + boundary, "Authorization": "Bearer " + token})
    try:
        with urllib.request.urlopen(req) as r: return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b"{}")

def check(name, cond, extra=""):
    global fails
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else "  -> " + str(extra)))
    if not cond: fails += 1

def sql(q, args=()):
    c = sqlite3.connect(dbfile); c.execute(q, args); c.commit(); c.close()

try:
    s, meta = call("GET", "/meta")
    dept = {d["code"]: d for d in meta["departments"]}
    prog = lambda code: [p for p in meta["programs"] if p["departmentId"] == dept[code]["id"]][0]["id"]
    def register(name, email, code):
        s, r = call("POST", "/auth/register", {"fullName": name, "personalEmail": email, "phone": "+250 788 000 000", "departmentId": dept[code]["id"], "programId": prog(code), "password": "Strong#Pass1"})
        assert s == 201, r
        return r["token"], r["user"]
    t1, u1 = register("Aline Uwase", "aline2@example.com", "IT")
    t2, u2 = register("Bob Mugisha", "bob@example.com", "IT")
    t3, u3 = register("Cora Business", "cora@example.com", "BA")
    s, r = call("POST", "/auth/login", {"identifier": "registrar@smartcampus.ac", "password": "Registrar@2026"})
    reg = r["token"]
    it_courses = [c for c in meta["courses"] if c["departmentId"] == dept["IT"]["id"]]
    s, b = call("GET", "/bootstrap", token=t1)
    my = [c["id"] for c in b["myCourses"]]
    cid = my[0]
    s, r = call("POST", "/lecturers", {"fullName": "Pat Lecturer", "personalEmail": "pat@example.com", "title": "Lecturer", "departmentId": dept["IT"]["id"], "courseIds": [cid]}, reg)
    cred = r["credentials"]
    s, r = call("POST", "/auth/login", {"identifier": cred["email"], "password": cred["password"]}); lec = r["token"]
    s, r = call("POST", "/lecturers", {"fullName": "Other Lecturer", "personalEmail": "other@example.com", "title": "Lecturer", "departmentId": dept["IT"]["id"], "courseIds": [x["id"] for x in it_courses if x["id"] != cid][:1]}, reg)
    s, r = call("POST", "/auth/login", {"identifier": r["credentials"]["email"], "password": r["credentials"]["password"]}); lec2 = r["token"]

    # ---- QR check-in
    s, r = call("POST", "/lecture-pulse/sessions", {"courseId": cid}, lec)
    check("session start returns QR payload", s == 201 and re.fullmatch(r"SC1:[a-f0-9]{32}", r.get("qrPayload") or "") and not r["qrExpired"] and r["qrSecondsLeft"] > 0, r)
    sid, token1, code = r["sessionId"], r["qrPayload"], r["code"]
    s, n = call("GET", "/notifications", token=t1)
    check("enrolled student is notified that check-in is open", any(x["kind"] == "lecture_pulse" for x in n["notifications"]), n)
    s, n = call("GET", "/notifications", token=t3)
    check("non-enrolled student is not notified", not any(x["kind"] == "lecture_pulse" for x in n["notifications"]), n)
    s, r = call("POST", "/lecture-pulse/join", {"token": token1}, t1)
    check("student checks in with QR token", s == 200 and r["sessionId"] == sid and r["alreadyCheckedIn"] is False, r)
    s, r = call("POST", "/lecture-pulse/join", {"token": token1}, t1)
    check("repeat QR check-in is not counted twice", s == 200 and r["alreadyCheckedIn"] is True, r)
    s, r = call("GET", f"/lecture-pulse/sessions/{sid}", token=lec)
    check("exactly one attendance record", len(r["attendance"]) == 1 and r["qrPayload"] == token1, r)
    s, r = call("POST", "/lecture-pulse/join", {"token": "SC1:" + "0" * 32}, t2)
    check("unknown QR token rejected", s == 404, r)
    s, r = call("POST", "/lecture-pulse/join", {"token": "nonsense"}, t2)
    check("malformed QR token rejected", s == 422, r)
    s, r = call("POST", "/lecture-pulse/join", {"token": token1}, t3)
    check("student not enrolled in the course cannot check in by QR", s == 403, r)
    s, r = call("POST", f"/lecture-pulse/sessions/{sid}/qr", {}, t2)
    check("student cannot refresh a QR code", s == 403, r)
    s, r = call("POST", f"/lecture-pulse/sessions/{sid}/qr", {}, lec2)
    check("another lecturer cannot refresh the QR code", s == 403, r)
    sql("UPDATE lecture_pulse_sessions SET qr_expires_at = '2000-01-01 00:00:00' WHERE id = ?", (sid,))
    s, r = call("POST", "/lecture-pulse/join", {"token": token1}, t2)
    check("expired QR code is rejected", s == 410, r)
    s, r = call("POST", "/lecture-pulse/join", {"code": code}, t2)
    check("class-code check-in still works without a camera", s == 200, r)
    s, r = call("POST", f"/lecture-pulse/sessions/{sid}/qr", {}, lec)
    check("lecturer refreshes the QR code", s == 200 and r["qrPayload"] != token1 and not r["qrExpired"], r)
    s, r = call("POST", "/lecture-pulse/join", {"token": token1}, t2)
    check("old QR token no longer works after refresh", s == 404, r)
    s, r = call("POST", f"/lecture-pulse/sessions/{sid}/close", {}, lec)
    check("lecturer ends the session", s == 200, r)
    s, r = call("GET", f"/lecture-pulse/sessions/{sid}", token=lec)
    check("closed session no longer exposes a QR payload", r.get("qrPayload") is None, r)

    # second class: only Aline attends -> 50% for the course
    s, r = call("POST", "/lecture-pulse/sessions", {"courseId": cid}, lec)
    sid2 = r["sessionId"]
    call("POST", "/lecture-pulse/join", {"token": r["qrPayload"]}, t1)
    call("POST", f"/lecture-pulse/sessions/{sid2}/close", {}, lec)

    # ---- attendance reports
    s, r = call("GET", f"/attendance/report?courseId={cid}", token=lec)
    st = {x["name"]: x for x in r.get("students", [])}
    check("lecturer attendance report from real check-ins", s == 200 and r["sessionCount"] == 2 and st["Aline Uwase"]["percent"] == 100 and st["Bob Mugisha"]["percent"] == 50, r)
    s, r = call("GET", f"/attendance/report?courseId={cid}", token=reg)
    check("registrar can read any course report", s == 200, r)
    s, r = call("GET", f"/attendance/report?courseId={cid}", token=lec2)
    check("lecturer cannot read another course's report", s == 403, r)
    s, r = call("GET", f"/attendance/report?courseId={cid}", token=t1)
    check("student cannot read attendance reports", s == 403, r)
    s, r = call("GET", "/attendance/report", token=lec)
    check("report needs a course", s == 422, r)
    s, r = call("GET", "/attendance/me", token=t1)
    mine = [c for c in r.get("courses", []) if c["courseId"] == cid]
    check("student sees own attendance", s == 200 and mine and mine[0]["attended"] == 2 and mine[0]["percent"] == 100, r)
    s, r = call("GET", "/attendance/me", token=lec)
    check("lecturer cannot use the student attendance route", s == 403, r)

    # ---- materials, notifications, views, recommendations
    pdf = b"%PDF-1.4\n% test\n"
    s, r = upload("/materials", {"courseId": cid, "title": "Week 1 notes"}, "w1.pdf", pdf, lec)
    check("lecturer uploads material", s == 201, r)
    s, n = call("GET", "/notifications", token=t1)
    check("students are notified about new material", any(x["kind"] == "new_material" for x in n["notifications"]), n)
    s, r = call("GET", "/recommendations", token=t1)
    rec = [c for c in r.get("courses", []) if c["courseId"] == cid]
    check("recommendations list unopened material", s == 200 and rec and rec[0]["materials"] and rec[0]["materials"][0]["viewed"] is False, r)
    s, content, h = raw_call("/files/materials/1", t1)
    check("student opens material", s == 200 and content == pdf)
    s, r = call("GET", "/recommendations", token=t1)
    rec = [c for c in r["courses"] if c["courseId"] == cid]
    check("material is marked as opened", rec[0]["materials"][0]["viewed"] is True, r)
    s, r = call("GET", "/recommendations", token=lec)
    check("recommendations are student-only", s == 403, r)
    sql("INSERT INTO assignments (course_id, lecturer_id, title, instructions, due_at, max_score) SELECT ?, lecturer_id, 'Overdue lab', 'x', '2000-01-01 00:00:00', 100 FROM lecturer_courses WHERE course_id = ? LIMIT 1", (cid, cid))
    s, r = call("GET", "/recommendations", token=t2)
    rec = [c for c in r["courses"] if c["courseId"] == cid][0]
    check("missing assignment raises study need", rec["score"] >= 15 and any("overdue" in x for x in rec["reasons"]) and rec["level"] in ("medium", "high"), rec)

    # ---- AI assistant
    s, r = call("GET", "/assistant/status", token=t1)
    check("assistant reports available when configured", s == 200 and r["available"] is True, r)
    s, r = call("POST", "/assistant/chat", {"message": "Explain database normalization with an example", "courseId": cid}, t1)
    check("assistant answers through the AI service", s == 200 and r["reply"].startswith("Mock answer"), r)
    sent = ai_requests[-1]
    check("API key is sent server-side only", sent["key"] == "test-key")
    check("context includes the student's course but not other students", it_courses[0]["code"] in sent["body"]["system"] and "Bob Mugisha" not in sent["body"]["system"] and "Cora" not in sent["body"]["system"], sent["body"]["system"][:300])
    s, r = call("GET", f"/assistant/history?courseId={cid}", token=t1)
    check("history stores both turns", s == 200 and [m["role"] for m in r["messages"]] == ["user", "assistant"], r)
    s, r = call("GET", f"/assistant/history?courseId={cid}", token=t2)
    check("other students cannot see that conversation", s == 200 and r["messages"] == [], r)
    s, r = call("POST", "/assistant/chat", {"message": "hello", "courseId": 999999}, t1)
    check("assistant refuses a course the student is not in", s == 403, r)
    s, r = call("POST", "/assistant/chat", {"message": "   "}, t1)
    check("empty question rejected", s == 422, r)
    s, r = call("POST", "/assistant/chat", {"message": "hi"}, lec)
    check("assistant is student-only", s == 403, r)
    s, r = call("GET", "/assistant/status", token=t1, base=NOKEY)
    check("assistant status explains missing server key", s == 200 and r["available"] is False and "ANTHROPIC_API_KEY" in r["reason"], r)
    s, r = call("POST", "/assistant/chat", {"message": "Explain subnetting"}, t1, base=NOKEY)
    check("without an API key the assistant says it is unavailable (no fake answer)", s == 503 and "not configured" in r["error"], r)
    s, r = call("GET", "/assistant/history", token=t1, base=NOKEY)
    check("nothing was stored for the failed question", s == 200 and r["messages"] == [], r)
    s, r = call("POST", "/assistant/clear", {"courseId": cid}, t1)
    s, r = call("GET", f"/assistant/history?courseId={cid}", token=t1)
    check("student can delete their own conversation", r["messages"] == [], r)

    # ---- analytics
    s, r = call("GET", "/analytics/campus", token=reg)
    row = [c for c in r.get("courses", []) if c["courseId"] == cid]
    check("registrar analytics come from real records", s == 200 and r["totals"]["students"] == 3 and row and row[0]["sessions"] == 2 and row[0]["attendancePercent"] == 75, r)
    check("pulse totals are aggregates only", set(r["pulse"].keys()) == {"sessions", "responses", "confidence"})
    s, r = call("GET", f"/analytics/campus?courseId={cid}", token=reg)
    check("analytics filter by course", s == 200 and len(r["courses"]) == 1, r)
    for who, t in [("student", t1), ("lecturer", lec)]:
        s, r = call("GET", "/analytics/campus", token=t)
        check(f"{who} cannot open campus analytics", s == 403, r)
    s, content, h = raw_call("/files/reports/campus-courses", reg)
    check("registrar exports CSV", s == 200 and h.get_content_type() == "text/csv" and content.decode().startswith("Course code,"), content[:80])
    s, content, h = raw_call("/files/reports/campus-courses", t1)
    check("student cannot export CSV", s == 403)
finally:
    server.terminate(); nokey.terminate(); ai_server.shutdown()
print("\n%d failure(s)" % fails)
sys.exit(1 if fails else 0)
