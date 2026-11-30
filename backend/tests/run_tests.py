#!/usr/bin/env python3
"""API tests. Uses PHP's built-in server and a throw-away SQLite database
(same tables as schema.sql), so no MySQL is needed:  python3 tests/run_tests.py"""
import json, os, re, subprocess, sys, time, urllib.request, urllib.error, tempfile, sqlite3

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tmp = tempfile.mkdtemp()
dbfile = os.path.join(tmp, "test.db")
con = sqlite3.connect(dbfile)
con.executescript(open(os.path.join(ROOT, "tests", "schema.sqlite.sql")).read())
seed = open(os.path.join(ROOT, "sql", "seed.sql")).read().replace("USE smart_campus_bukuru;", "")
con.executescript(seed)
con.commit(); con.close()

upload_dir = os.path.join(tmp, "uploads")
env = dict(os.environ, SC_DB_DSN="sqlite:" + dbfile, SC_DB_USER="", SC_DB_PASS="", SC_SECRET="test-secret", SC_UPLOAD_DIR=upload_dir)
server = subprocess.Popen(["php", "-S", "127.0.0.1:8099", "-t", ROOT], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
BASE = "http://127.0.0.1:8099/api/index.php"
time.sleep(1)

fails = 0
def call(method, path, body=None, token=None):
    req = urllib.request.Request(BASE + path, method=method, data=None if body is None else json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", **({"Authorization": "Bearer " + token} if token else {})})
    try:
        with urllib.request.urlopen(req) as r: return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b"{}")

def upload(path, fields, filename, content, token, content_type="application/pdf", file_field="file"):
    boundary = "----SmartCampusTestBoundary"
    parts = []
    for key, value in fields.items():
        parts.append(("--" + boundary + "\r\n").encode())
        parts.append(('Content-Disposition: form-data; name="%s"\r\n\r\n' % key).encode())
        parts.append(str(value).encode() + b"\r\n")
    parts.append(("--" + boundary + "\r\n").encode())
    parts.append(('Content-Disposition: form-data; name="%s"; filename="%s"\r\n' % (file_field, filename)).encode())
    parts.append(("Content-Type: " + content_type + "\r\n\r\n").encode() + content + b"\r\n")
    parts.append(("--" + boundary + "--\r\n").encode())
    data = b"".join(parts)
    req = urllib.request.Request(BASE + path, method="POST", data=data, headers={
        "Content-Type": "multipart/form-data; boundary=" + boundary,
        "Authorization": "Bearer " + token,
    })
    try:
        with urllib.request.urlopen(req) as r: return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b"{}")

def raw_call(path, token):
    req = urllib.request.Request(BASE + path, headers={"Authorization": "Bearer " + token})
    try:
        with urllib.request.urlopen(req) as r: return r.status, r.read(), r.headers
    except urllib.error.HTTPError as e: return e.code, e.read(), e.headers

def check(name, cond, extra=""):
    global fails
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else "  -> " + str(extra)))
    if not cond: fails += 1

try:
    s, meta = call("GET", "/meta")
    check("meta lists departments/programs/courses", s == 200 and len(meta["departments"]) == 5 and len(meta["courses"]) > 30, meta if s != 200 else s)
    dept = {d["code"]: d for d in meta["departments"]}
    ba_courses = [c for c in meta["courses"] if c["departmentId"] == dept["BA"]["id"]]
    check("business department has only business-coded courses", ba_courses and all(c["code"].startswith("BA-") for c in ba_courses))
    check("public meta hides lecturers", all(c["lecturers"] == [] for c in meta["courses"]))
    pdf = b"%PDF-1.4\n% Smart Campus test document\n"

    # No demo data
    s, r = call("POST", "/auth/login", {"identifier": "s.akimana@smartcampus.ac", "password": "Student2026!"})
    check("old demo student cannot sign in", s == 401, r)

    # Student registration
    prog_ba = [p for p in meta["programs"] if p["departmentId"] == dept["BA"]["id"]][0]
    reg = {"fullName": "Aline Uwase", "personalEmail": "aline@example.com", "phone": "+250 788 111 222",
           "departmentId": dept["BA"]["id"], "programId": prog_ba["id"], "password": "Strong#Pass1"}
    s, r = call("POST", "/auth/register", reg)
    check("student registers", s == 201 and r["user"]["role"] == "student" and re.match(r"SCU-\d{4}-BA-0001$", r["user"]["id"]), r)
    stu_token = r.get("token"); stu = r.get("user", {})
    s, r = call("POST", "/auth/register", reg)
    check("duplicate email rejected", s == 409, r)
    s, r = call("POST", "/auth/register", {**reg, "personalEmail": "x@example.com", "password": "weak"})
    check("weak password rejected", s == 422, r)
    prog_it = [p for p in meta["programs"] if p["departmentId"] == dept["IT"]["id"]][0]
    s, r = call("POST", "/auth/register", {**reg, "personalEmail": "y@example.com", "programId": prog_it["id"]})
    check("program must belong to department", s == 422, r)
    s, r = call("POST", "/auth/register", {**reg, "personalEmail": "bad", })
    check("invalid email rejected", s == 422, r)

    s, b = call("GET", "/bootstrap", token=stu_token)
    names = [c["code"] for c in b.get("myCourses", [])]
    check("student auto-enrolled in own department's first-year courses only",
          s == 200 and names and all(n.startswith("BA-1") for n in names), names)
    sem = meta["semester"]
    check("enrolled courses match current semester", all(c["semester"] == sem for c in b["myCourses"]))
    # Student cannot use registrar powers
    for method, path, body in [("POST", "/lecturers", {}), ("POST", "/departments", {}), ("POST", "/courses", {}), ("POST", "/programs", {}), ("POST", "/users/SCU-REG-001/reset-password", {})]:
        s, r = call(method, path, body, stu_token)
        check(f"student forbidden: {method} {path}", s == 403, (s, r))
    s, r = call("POST", "/lecturers", {})
    check("anonymous gets 401 on lecturer create", s == 401, r)
    s, r = call("GET", "/bootstrap", token=stu_token + "x")
    check("tampered token rejected", s == 401, r)

    # Default registrar
    s, r = call("POST", "/auth/login", {"identifier": "registrar@smartcampus.ac", "password": "Registrar@2026"})
    check("default registrar signs in and must change password", s == 200 and r["user"]["role"] == "registrar" and r["user"]["mustChangePassword"] is True, r)
    reg_token = r["token"]
    s, r = call("POST", "/me/password", {"currentPassword": "Registrar@2026", "newPassword": "Registrar@2026"}, reg_token)
    check("new password must differ", s == 422, r)
    s, r = call("POST", "/me/password", {"currentPassword": "wrong", "newPassword": "Newer#Pass99"}, reg_token)
    check("wrong current password rejected", s == 403, r)
    s, r = call("POST", "/me/password", {"currentPassword": "Registrar@2026", "newPassword": "Newer#Pass99"}, reg_token)
    check("registrar changes password", s == 200, r)
    s, r = call("POST", "/auth/login", {"identifier": "SCU-REG-001", "password": "Newer#Pass99"})
    check("sign in by ID with new password", s == 200 and r["user"]["mustChangePassword"] is False, r)
    s, r = upload("/timetables", {"title": "BA Semester Timetable", "departmentId": dept["BA"]["id"],
                                  "academicYear": meta["academicYear"], "semester": sem}, "timetable.pdf", pdf, reg_token)
    check("registrar uploads department timetable", s == 201, r)
    timetable_id = 1
    s, r = call("POST", "/announcements", {"title": "Campus update", "content": "The library is open."}, reg_token)
    check("registrar publishes campus announcement", s == 201, r)
    s, r = call("POST", "/announcements", {"title": "BA course update", "content": "Bring your notes.", "courseId": ba_courses[0]["id"]}, reg_token)
    check("registrar publishes course announcement", s == 201, r)
    s, r = call("POST", "/announcements", {"audienceType": "faculty", "faculty": "Faculty of Business & Economics",
                                          "title": "Business faculty notice", "content": "A faculty meeting is scheduled."}, reg_token)
    check("registrar publishes faculty announcement", s == 201, r)
    s, r = call("POST", "/announcements", {"audienceType": "faculty", "faculty": "Faculty of Computing & Informatics",
                                          "title": "Computing faculty notice", "content": "Computing faculty update."}, reg_token)
    check("registrar publishes another faculty announcement", s == 201, r)
    s, r = call("POST", "/announcements", {"audienceType": "faculty", "faculty": "Unknown Faculty",
                                          "title": "Invalid faculty", "content": "This should fail."}, reg_token)
    check("invalid faculty audience rejected", s == 422, r)
    s, r = call("POST", "/announcements", {"audienceType": "department", "departmentId": dept["BA"]["id"],
                                          "title": "Business department notice", "content": "Department-specific information."}, reg_token)
    check("registrar publishes department announcement", s == 201, r)
    s, r = call("POST", "/announcements", {"audienceType": "department", "departmentId": dept["IT"]["id"],
                                          "title": "IT department notice", "content": "IT department-specific information."}, reg_token)
    check("registrar publishes another department announcement", s == 201, r)
    s, r = upload("/timetables", {"title": "Invalid timetable", "departmentId": "", "academicYear": meta["academicYear"],
                                  "semester": sem}, "not-allowed.exe", b"no", reg_token)
    check("invalid timetable file type rejected", s == 422, r)

    # Registrar creates lecturer
    it_courses = [c for c in meta["courses"] if c["departmentId"] == dept["IT"]["id"]]
    ba_id = ba_courses[0]["id"]
    s, r = call("POST", "/lecturers", {"fullName": "Jean Claude", "personalEmail": "jc@example.com", "title": "Lecturer", "departmentId": dept["IT"]["id"], "courseIds": [ba_id]}, reg_token)
    check("lecturer cannot be given another department's course", s == 422, r)
    s, r = call("POST", "/lecturers", {"fullName": "Jean Claude", "personalEmail": "jc@example.com", "title": "Lecturer", "departmentId": dept["IT"]["id"], "courseIds": [it_courses[0]["id"], it_courses[1]["id"]]}, reg_token)
    check("registrar creates lecturer record", s == 201 and r["credentials"]["id"] == "SCU-LEC-001" and len(r["credentials"]["password"]) >= 12, r)
    cred = r.get("credentials", {})
    s, r = call("POST", "/lecturers", {"fullName": "Jean Claude", "personalEmail": "jc@example.com", "title": "Lecturer", "departmentId": dept["IT"]["id"]}, reg_token)
    check("duplicate lecturer email rejected", s == 409, r)
    s, r = call("POST", "/auth/login", {"identifier": cred["email"], "password": cred["password"]})
    check("lecturer signs in with temp password and is told to change it", s == 200 and r["user"]["role"] == "lecturer" and r["user"]["mustChangePassword"] is True, r)
    lec_token = r["token"]
    s, r = upload("/materials", {"courseId": it_courses[0]["id"], "title": "Week 1 notes"}, "week1.pdf", pdf, lec_token)
    check("lecturer uploads learning material to assigned course", s == 201, r)
    material_id = 1
    s, r = upload("/materials", {"courseId": ba_courses[0]["id"], "title": "Unauthorized notes"}, "notes.pdf", pdf, lec_token)
    check("lecturer cannot upload materials to another course", s == 403, r)
    s, r = call("POST", "/announcements", {"courseId": it_courses[0]["id"], "title": "IT class update", "content": "Read chapter one."}, lec_token)
    check("lecturer publishes assigned-course announcement", s == 201, r)
    s, r = call("POST", "/announcements", {"courseId": ba_courses[0]["id"], "title": "Other course", "content": "Not allowed."}, lec_token)
    check("lecturer cannot announce to another course", s == 403, r)
    s, b = call("GET", "/bootstrap", token=lec_token)
    check("lecturer sees campus, faculty, department and own-course announcements",
          s == 200 and len(b["resources"]) == 1 and len(b["announcements"]) == 4
          and any(a["title"] == "Computing faculty notice" for a in b["announcements"])
          and any(a["title"] == "IT department notice" for a in b["announcements"])
          and all(a["title"] != "Business faculty notice" for a in b["announcements"]), b.get("announcements"))
    s, content, headers = raw_call(f"/files/materials/{material_id}", lec_token)
    check("lecturer downloads own course material", s == 200 and content == pdf and headers.get_content_type() == "application/pdf")
    s, b = call("GET", "/bootstrap", token=stu_token)
    check("student sees campus, faculty, department and own-course announcements",
          len(b["announcements"]) == 4 and all(a["title"] != "IT class update" for a in b["announcements"]))
    check("announcement audience labels identify faculty and department",
          any(a["category"] == "Faculty • Faculty of Business & Economics" for a in b["announcements"])
          and any(a["category"] == "Department • BA" for a in b["announcements"]))
    check("student sees only matching department timetable", len(b["timetables"]) == 1 and b["timetables"][0]["id"] == timetable_id)
    s, content, headers = raw_call(f"/files/timetables/{timetable_id}", stu_token)
    check("student downloads own department timetable", s == 200 and content == pdf)
    s, content, headers = raw_call(f"/files/materials/{material_id}", stu_token)
    check("student cannot download material for a course they do not take", s == 403)
    s, r = call("POST", "/lecturers", {"fullName": "X Y", "personalEmail": "xy@example.com", "title": "Lecturer", "departmentId": dept["IT"]["id"]}, lec_token)
    check("lecturer cannot create lecturers", s == 403, r)
    s, b = call("GET", "/bootstrap", token=lec_token)
    check("lecturer bootstrap lists assigned courses", s == 200 and len(b["teaching"]) == 2, b)

    # Roster permissions
    cid = it_courses[0]["id"]
    s, r = call("GET", f"/courses/{cid}/roster", token=lec_token)
    check("lecturer sees roster of own course", s == 200 and r["students"] == [], r)
    s, r = call("GET", f"/courses/{ba_id}/roster", token=lec_token)
    check("lecturer blocked from other course roster", s == 403, r)
    s, r = call("GET", f"/courses/{cid}/roster", token=stu_token)
    check("student blocked from roster", s == 403, r)

    # Registrar catalog admin
    s, r = call("POST", "/departments", {"code": "LAW", "name": "Law", "faculty": "Faculty of Law"}, reg_token)
    check("registrar adds department", s == 201, r)
    s, r = call("POST", "/departments", {"code": "LAW", "name": "Law 2", "faculty": "Faculty of Law"}, reg_token)
    check("duplicate department rejected", s == 409, r)
    s, meta2 = call("GET", "/meta"); law = [d for d in meta2["departments"] if d["code"] == "LAW"][0]
    s, r = call("POST", "/programs", {"departmentId": law["id"], "name": "LL.B. Law", "durationYears": 4}, reg_token)
    check("registrar adds program", s == 201, r)
    s, r = call("POST", "/courses", {"code": "LAW-101", "title": "Introduction to Law", "departmentId": law["id"], "credits": 3, "yearLevel": 1, "semester": sem}, reg_token)
    check("registrar adds course", s == 201, r)
    s, r = call("POST", "/courses", {"code": "bad", "title": "x", "departmentId": law["id"], "credits": 3, "yearLevel": 1, "semester": 1}, reg_token)
    check("bad course code rejected", s == 422, r)

    # Assign courses to an existing lecturer
    s, r = call("PUT", "/lecturers/%s/courses" % cred["id"], {"courseIds": [it_courses[2]["id"]]}, stu_token)
    check("student cannot assign courses", s == 403, r)
    s, r = call("PUT", "/lecturers/%s/courses" % cred["id"], {"courseIds": [ba_id]}, reg_token)
    check("assignment rejects other department's course", s == 422, r)
    s, r = call("PUT", "/lecturers/%s/courses" % cred["id"], {"courseIds": [it_courses[2]["id"]]}, reg_token)
    s, b = call("GET", "/bootstrap", token=lec_token)
    check("registrar replaces lecturer's courses", s == 200 and [c["code"] for c in b["teaching"]] == [it_courses[2]["code"]], b)

    # Registrar overview
    s, b = call("GET", "/bootstrap", token=reg_token)
    check("registrar sees students, lecturers and stats", s == 200 and b["stats"]["students"] == 1 and b["stats"]["lecturers"] == 1 and b["lecturers"][0]["courses"], b.get("stats"))
    check("lecturer course codes are IT courses", all(c.startswith("IT-") for c in b["lecturers"][0]["courses"]))
    check("registrar sees all published campus content",
          len(b["announcements"]) == 7 and len(b["resources"]) == 1 and len(b["timetables"]) == 1)
    it_program = [p for p in meta["programs"] if p["departmentId"] == dept["IT"]["id"]][0]
    s, r = call("POST", "/auth/register", {**reg, "fullName": "IT Student", "personalEmail": "it@example.com",
                                           "departmentId": dept["IT"]["id"], "programId": it_program["id"]})
    it_student_token = r.get("token")
    s, b = call("GET", "/bootstrap", token=it_student_token)
    check("student sees materials and announcements for enrolled courses",
          s == 200 and len(b["resources"]) == 1 and len(b["announcements"]) == 4
          and any(a["title"] == "IT class update" for a in b["announcements"])
          and any(a["title"] == "Computing faculty notice" for a in b["announcements"])
          and any(a["title"] == "IT department notice" for a in b["announcements"])
          and all(a["title"] != "Business faculty notice" for a in b["announcements"]), b.get("announcements"))
    pulse_course_id = b["myCourses"][0]["id"]
    s, r = call("PUT", "/lecturers/%s/courses" % cred["id"], {"courseIds": [pulse_course_id]}, reg_token)
    check("assign a course for Lecture Pulse tests", s == 200, r)
    s, staff_bootstrap = call("GET", "/bootstrap", token=reg_token)
    lec_user_id = staff_bootstrap["lecturers"][0]["userId"]
    schedule_data = {"courseId": pulse_course_id, "lecturerId": lec_user_id, "weekday": "Mon",
                     "startsAt": "09:00", "endsAt": "10:30", "classroom": "IT-201",
                     "academicYear": meta["academicYear"], "semester": sem}
    s, r = call("POST", "/schedules", schedule_data, stu_token)
    check("student cannot publish a lecture schedule", s == 403, r)
    s, r = call("POST", "/schedules", {**schedule_data, "endsAt": "09:00"}, reg_token)
    check("schedule rejects invalid lecture times", s == 422, r)
    s, r = call("POST", "/schedules", schedule_data, reg_token)
    check("registrar publishes a conflict-free class schedule", s == 201, r)
    schedule_id = r.get("scheduleId")
    conflict_data = {**schedule_data, "startsAt": "10:00", "endsAt": "11:00", "classroom": "IT-202"}
    s, conflict = call("POST", "/schedules", conflict_data, reg_token)
    check("schedule detector blocks lecturer and student overlap and suggests alternatives",
          s == 409 and {c["type"] for c in conflict.get("conflicts", [])} >= {"lecturer", "students"}
          and bool(conflict.get("alternatives")), conflict)
    second_lecturer, second_token = None, None
    s, created = call("POST", "/lecturers", {"fullName": "Another IT Lecturer", "personalEmail": "another-it@example.com",
                                               "title": "Lecturer", "departmentId": dept["IT"]["id"],
                                               "courseIds": [pulse_course_id]}, reg_token)
    check("registrar creates a second lecturer for classroom conflict test", s == 201, created)
    s, staff_bootstrap = call("GET", "/bootstrap", token=reg_token)
    second_lecturer = next(l["userId"] for l in staff_bootstrap["lecturers"] if l["id"] == created["credentials"]["id"])
    room_conflict = {**schedule_data, "lecturerId": second_lecturer, "classroom": "it-201"}
    s, conflict = call("POST", "/schedules", room_conflict, reg_token)
    check("schedule detector compares classroom names without case sensitivity",
          s == 409 and "classroom" in {c["type"] for c in conflict.get("conflicts", [])}, conflict)
    s, student_schedules = call("GET", "/schedules", token=it_student_token)
    check("student sees scheduled slots for enrolled courses", s == 200 and any(x["id"] == schedule_id for x in student_schedules["schedules"]), student_schedules)
    s, lecturer_schedules = call("GET", "/schedules", token=lec_token)
    check("lecturer sees only their assigned teaching schedule",
          s == 200 and any(x["id"] == schedule_id for x in lecturer_schedules["schedules"])
          and all(x["lecturerId"] == lec_user_id for x in lecturer_schedules["schedules"]), lecturer_schedules)
    s, r = call("POST", "/lecture-pulse/sessions", {"courseId": pulse_course_id}, stu_token)
    check("student cannot start a Lecture Pulse session", s == 403, r)
    s, r = call("POST", "/lecture-pulse/sessions", {"courseId": ba_id}, lec_token)
    check("lecturer cannot start a session for an unassigned course", s == 403, r)
    s, pulse = call("POST", "/lecture-pulse/sessions", {"courseId": pulse_course_id}, lec_token)
    check("lecturer starts a Lecture Pulse session", s == 201 and re.fullmatch(r"[A-HJ-NP-Z2-9]{6}", pulse.get("code", "")), pulse)
    pulse_id = pulse.get("sessionId")
    pulse_code = pulse.get("code")
    s, r = call("GET", f"/lecture-pulse/sessions/{pulse_id}", token=lec_token)
    check("lecturer sees session roster and anonymous confidence totals",
         s == 200 and r["expectedStudents"] == 1 and r["attendance"] == []
         and r["confidence"] == {"unsure": 0, "getting_it": 0, "confident": 0}
         and "studentId" not in r, r)
    s, r = call("POST", "/lecture-pulse/join", {"code": pulse_code}, stu_token)
    check("student outside course cannot check in", s == 403, r)
    s, r = call("POST", "/lecture-pulse/join", {"code": pulse_code}, it_student_token)
    check("enrolled student checks in with class code", s == 200 and r["sessionId"] == pulse_id and not r["alreadyResponded"], r)
    s, repeated = call("POST", "/lecture-pulse/join", {"code": pulse_code}, it_student_token)
    check("repeated check-in does not duplicate attendance", s == 200 and repeated["sessionId"] == pulse_id and repeated["alreadyCheckedIn"], repeated)
    s, r = call("POST", f"/lecture-pulse/sessions/{pulse_id}/response", {"confidence": "unknown"}, it_student_token)
    check("Lecture Pulse rejects invalid confidence choices", s == 422, r)
    s, r = call("POST", f"/lecture-pulse/sessions/{pulse_id}/response", {"confidence": "getting_it"}, it_student_token)
    check("student submits a confidence response", s == 201, r)
    s, r = call("POST", "/lecture-pulse/join", {"code": pulse_code}, it_student_token)
    check("student can recover their poll state by rejoining", s == 200 and r["alreadyResponded"], r)
    s, r = call("POST", f"/lecture-pulse/sessions/{pulse_id}/response", {"confidence": "confident"}, it_student_token)
    check("student cannot submit a second confidence response", s == 409, r)
    s, r = call("GET", f"/lecture-pulse/sessions/{pulse_id}", token=lec_token)
    check("lecturer receives updated attendance and grouped poll totals",
         s == 200 and len(r["attendance"]) == 1 and r["confidence"] == {"unsure": 0, "getting_it": 1, "confident": 0}
         and "confidence" not in r["attendance"][0], r)
    s, history = call("GET", "/lecture-pulse/history", token=lec_token)
    history_session = next((x for x in history.get("sessions", []) if x["sessionId"] == pulse_id), {})
    check("lecturer can review anonymous Lecture Pulse session history",
          s == 200 and history_session.get("attendanceCount") == 1 and history_session.get("responseCount") == 1
          and history_session.get("confidence") == {"unsure": 0, "getting_it": 1, "confident": 0}, history)
    s, r = call("GET", "/lecture-pulse/history", token=it_student_token)
    check("students cannot access lecturer session history", s == 403, r)
    s, r = call("GET", f"/lecture-pulse/sessions/{pulse_id}", token=it_student_token)
    check("student cannot read lecturer session results", s == 403, r)
    s, r = call("POST", f"/lecture-pulse/sessions/{pulse_id}/close", {}, lec_token)
    check("lecturer closes the session", s == 200, r)
    s, r = call("POST", "/lecture-pulse/join", {"code": pulse_code}, it_student_token)
    check("closed session no longer accepts check-ins", s == 404, r)
    s, r = call("POST", f"/lecture-pulse/sessions/{pulse_id}/response", {"confidence": "confident"}, it_student_token)
    check("closed session no longer accepts poll responses", s == 404, r)
    assignment_payload = {"courseId": pulse_course_id, "title": "Network design assignment",
                          "instructions": "Submit your network design as a PDF.", "dueAt": "2099-12-31T23:59",
                          "maxScore": 100}
    s, r = call("POST", "/assignments", assignment_payload, it_student_token)
    check("student cannot publish assignments", s == 403, r)
    s, r = call("POST", "/assignments", {**assignment_payload, "courseId": ba_id}, lec_token)
    check("lecturer cannot publish an assignment for another course", s == 403, r)
    s, r = call("POST", "/assignments", assignment_payload, lec_token)
    check("lecturer publishes an assignment to an assigned course", s == 201, r)
    assignment_id = r.get("assignmentId")
    s, visible_assignments = call("GET", "/assignments", token=it_student_token)
    check("student sees published assignments for enrolled courses",
          s == 200 and any(a["id"] == assignment_id and a["mySubmission"] is None for a in visible_assignments["assignments"]), visible_assignments)
    s, r = upload(f"/assignments/{assignment_id}/submissions", {}, "network-design.pdf", pdf, stu_token)
    check("student outside course cannot submit assignment", s == 403, r)
    s, submission = upload(f"/assignments/{assignment_id}/submissions", {}, "network-design.pdf", pdf, it_student_token)
    check("enrolled student submits assignment file", s == 201 and submission["revision"] == 1, submission)
    submission_id = submission.get("submissionId")
    s, content, headers = raw_call(f"/files/assignment-submissions/{submission_id}", lec_token)
    check("assigned lecturer can download submission", s == 200 and content == pdf, content if s != 200 else "")
    s, content, headers = raw_call(f"/files/assignment-submissions/{submission_id}", stu_token)
    check("other student cannot download private submission", s == 403, content)
    s, r = call("PUT", f"/assignment-submissions/{submission_id}/grade", {"grade": 101, "feedback": "Too high"}, lec_token)
    check("grade cannot exceed assignment maximum", s == 422, r)
    s, r = call("PUT", f"/assignment-submissions/{submission_id}/grade", {"grade": 85, "feedback": "Good work."}, stu_token)
    check("student cannot grade assignment submission", s == 403, r)
    s, r = call("PUT", f"/assignment-submissions/{submission_id}/grade", {"grade": 85, "feedback": "Good work."}, lec_token)
    check("assigned lecturer grades submitted work", s == 200, r)
    s, r = call("PUT", f"/assignment-submissions/{submission_id}/grade", {"grade": 90, "feedback": "Excellent improvement."}, lec_token)
    check("lecturer can update grade while preserving history", s == 200, r)
    s, history = call("GET", f"/assignment-submissions/{submission_id}/history", token=it_student_token)
    check("student can view their complete grade history",
          s == 200 and [x["grade"] for x in history["history"]] == [85, 90], history)
    s, latest = call("GET", "/assignments", token=it_student_token)
    assigned_item = next((a for a in latest["assignments"] if a["id"] == assignment_id), {})
    check("student sees the latest published grade and feedback",
          s == 200 and assigned_item.get("mySubmission", {}).get("grade") == 90
          and assigned_item["mySubmission"].get("feedback") == "Excellent improvement.", assigned_item)
    s, revisions = upload(f"/assignments/{assignment_id}/submissions", {}, "network-design-v2.pdf", pdf, it_student_token)
    check("student resubmission is retained as a new revision", s == 201 and revisions["revision"] == 2, revisions)
    s, r = call("PUT", "/academic-warnings/settings",
                {"maxAbsences": 1, "maxMissingAssignments": 1, "minAverageGrade": 95}, stu_token)
    check("students cannot configure academic warning criteria", s == 403, r)
    s, r = call("PUT", "/academic-warnings/settings",
                {"maxAbsences": 1, "maxMissingAssignments": 1, "minAverageGrade": 101}, reg_token)
    check("warning criteria reject out-of-range grade threshold", s == 422, r)
    s, settings = call("PUT", "/academic-warnings/settings",
                       {"maxAbsences": 1, "maxMissingAssignments": 1, "minAverageGrade": 95}, reg_token)
    check("registrar configures human-review warning thresholds", s == 200 and settings["settings"]["maxAbsences"] == 1, settings)
    s, r = call("POST", "/assignments", {"courseId": pulse_course_id, "title": "Overdue work",
                                          "instructions": "Submit the missed exercise.", "dueAt": "2000-01-01T00:00",
                                          "maxScore": 100}, lec_token)
    check("lecturer publishes overdue assignment for warning scan", s == 201, r)
    s, missed_session = call("POST", "/lecture-pulse/sessions", {"courseId": pulse_course_id}, lec_token)
    missed_session_id = missed_session.get("sessionId")
    s, r = call("POST", f"/lecture-pulse/sessions/{missed_session_id}/close", {}, lec_token)
    check("lecturer closes an additional session for absence analysis", s == 200, r)
    s, r = call("POST", "/academic-warnings/scan", {}, stu_token)
    check("student cannot trigger academic warning scan", s == 403, r)
    s, scan = call("POST", "/academic-warnings/scan", {}, reg_token)
    check("scan uses attendance, missing work, and grades to flag real records",
          s == 200 and scan["created"] >= 3, scan)
    s, warning_data = call("GET", "/academic-warnings", token=lec_token)
    categories = {w["category"] for w in warning_data.get("warnings", [])}
    check("assigned lecturer can review course warnings", s == 200 and
          {"repeated_absences", "missing_assignments", "low_assessment_average"}.issubset(categories), warning_data)
    s, r = call("GET", "/academic-warnings", token=it_student_token)
    check("students cannot view staff academic warning records", s == 403, r)
    s, second_scan = call("POST", "/academic-warnings/scan", {}, reg_token)
    check("repeat scans refresh existing warnings without creating duplicates",
          s == 200 and second_scan["created"] == 0 and second_scan["refreshed"] >= 3, second_scan)
    warning_id = next(w["id"] for w in warning_data["warnings"] if w["category"] == "repeated_absences")
    s, r = call("POST", f"/academic-warnings/{warning_id}/follow-up",
                {"status": "reviewed", "note": "Scheduled a student support meeting."}, lec_token)
    check("lecturer records a follow-up for an assigned course", s == 200, r)
    s, warning_data = call("GET", "/academic-warnings", token=lec_token)
    reviewed = next(w for w in warning_data["warnings"] if w["id"] == warning_id)
    check("follow-up history and review status persist", reviewed["status"] == "reviewed"
          and reviewed["followUpNote"] == "Scheduled a student support meeting.", reviewed)
    s, current_student = call("GET", "/bootstrap", token=it_student_token)
    other_course_id = next(c["id"] for c in current_student["myCourses"] if c["id"] != pulse_course_id)
    exam_payload = {"courseId": pulse_course_id, "title": "End-of-term examination",
                    "startsAt": "2099-12-15T10:00", "endsAt": "2099-12-15T12:00",
                    "venue": "Main Exam Hall", "academicYear": meta["academicYear"], "semester": sem}
    s, r = call("POST", "/exams", exam_payload, it_student_token)
    check("student cannot schedule examinations", s == 403, r)
    s, r = call("POST", "/exams", {**exam_payload, "endsAt": "2099-12-15T10:00"}, reg_token)
    check("exam duration validation rejects zero-length exams", s == 422, r)
    s, exam = call("POST", "/exams", exam_payload, reg_token)
    check("registrar schedules an examination for an enrolled course", s == 201, exam)
    exam_id = exam.get("examId")
    s, exam_conflict = call("POST", "/exams", {**exam_payload, "courseId": other_course_id,
                                                 "startsAt": "2099-12-15T11:00", "endsAt": "2099-12-15T13:00",
                                                 "venue": "main exam hall"}, reg_token)
    check("exam conflict detector blocks shared-room and student overlaps",
          s == 409 and {x["type"] for x in exam_conflict.get("conflicts", [])} >= {"venue", "students"}, exam_conflict)
    s, student_exams = call("GET", "/exams", token=it_student_token)
    check("student sees exams only for enrolled courses", s == 200 and any(x["id"] == exam_id for x in student_exams["examinations"]), student_exams)
    s, other_exams = call("GET", "/exams", token=stu_token)
    check("student cannot see an exam for another department", s == 200 and all(x["id"] != exam_id for x in other_exams["examinations"]), other_exams)
    s, lecturer_exams = call("GET", "/exams", token=lec_token)
    check("lecturer sees exams for assigned courses only", s == 200 and any(x["id"] == exam_id for x in lecturer_exams["examinations"]), lecturer_exams)
    changed_exam = {**exam_payload, "startsAt": "2099-12-15T13:00", "endsAt": "2099-12-15T15:00"}
    s, r = call("PUT", f"/exams/{exam_id}", changed_exam, reg_token)
    check("registrar reschedules an examination", s == 200, r)
    s, r = call("PUT", f"/exams/{exam_id}", {"status": "cancelled"}, stu_token)
    check("student cannot cancel an examination", s == 403, r)
    s, r = call("PUT", f"/exams/{exam_id}", {"status": "cancelled"}, reg_token)
    check("registrar cancels exam and notifies enrolled students", s == 200, r)
    s, student_exams = call("GET", "/exams", token=it_student_token)
    check("cancelled exam remains visible with status", s == 200 and
          next(x for x in student_exams["examinations"] if x["id"] == exam_id)["status"] == "cancelled", student_exams)
    s, exam_notifications = call("GET", "/notifications", token=it_student_token)
    check("exam scheduling and changes generate notifications",
          s == 200 and any(n["kind"] == "exam_scheduled" for n in exam_notifications["notifications"])
          and any(n["kind"] == "exam_update" for n in exam_notifications["notifications"]), exam_notifications)
    issue_payload = {"category": "IT & Wi-Fi", "title": "Lecture room Wi-Fi outage",
                     "location": "IT Block 2.14", "description": "The campus network disconnects repeatedly during class."}
    s, issue = call("POST", "/issues", issue_payload, it_student_token)
    check("student submits a persistent campus issue ticket", s == 201 and issue["ticketCode"].startswith("ISS-"), issue)
    issue_code = issue.get("ticketCode")
    s, other_issue = call("POST", "/issues", {**issue_payload, "title": "Library network outage"}, stu_token)
    check("another student can submit an independent campus ticket", s == 201, other_issue)
    s, own_issues = call("GET", "/issues", token=it_student_token)
    check("students see only their own issue tickets", s == 200 and len(own_issues["issues"]) == 1
          and own_issues["issues"][0]["id"] == issue_code, own_issues)
    s, all_issues = call("GET", "/issues", token=reg_token)
    issue_record = next((x for x in all_issues["issues"] if x["id"] == issue_code), {})
    check("registrar sees campus issue tickets", s == 200 and len(all_issues["issues"]) == 2, all_issues)
    s, r = call("PUT", f"/issues/{issue_record.get('recordId')}", {"status": "resolved", "note": "Access point was reset."}, it_student_token)
    check("student cannot change issue dispatch status", s == 403, r)
    s, r = call("PUT", f"/issues/{issue_record.get('recordId')}", {"status": "resolved", "note": "Access point was reset."}, reg_token)
    check("registrar resolves issue ticket and records note", s == 200, r)
    s, own_issues = call("GET", "/issues", token=it_student_token)
    check("student can track resolution note", s == 200 and own_issues["issues"][0]["status"] == "resolved"
          and own_issues["issues"][0]["resolution"] == "Access point was reset.", own_issues)
    s, notifications = call("GET", "/notifications", token=it_student_token)
    issue_notice = next((n for n in notifications.get("notifications", []) if n["kind"] == "issue_update"), {})
    check("issue update creates a private notification", s == 200 and issue_notice and not issue_notice["read"], notifications)
    s, r = call("POST", f"/notifications/{issue_notice.get('id')}/read", {}, stu_token)
    check("another user cannot mark private notification as read", s == 404, r)
    s, r = call("POST", f"/notifications/{issue_notice.get('id')}/read", {}, it_student_token)
    check("notification owner marks their notification as read", s == 200, r)
    s, notifications = call("GET", "/notifications", token=it_student_token)
    check("notification read state persists", s == 200 and next(n for n in notifications["notifications"] if n["id"] == issue_notice["id"])["read"], notifications)
    s, queue_bootstrap = call("GET", "/bootstrap", token=it_student_token)
    service = next((x for x in queue_bootstrap.get("queueServices", []) if x["active"]), {})
    service_id = service.get("id")
    check("campus services and queue services come from persistent configuration",
          s == 200 and len(queue_bootstrap.get("queueServices", [])) >= 5 and service_id is not None, queue_bootstrap)
    s, ticket = call("POST", "/queues/tickets", {"serviceId": service_id}, it_student_token)
    first_ticket = ticket.get("ticket", {})
    check("student joins a service queue and receives a ticket", s == 201 and ticket["ticketCode"].startswith("Q-")
          and first_ticket["position"] == 1, ticket)
    first_ticket_id = first_ticket.get("id")
    s, r = call("POST", "/queues/tickets", {"serviceId": service_id}, it_student_token)
    check("student cannot hold duplicate active queue tickets", s == 409, r)
    s, r = call("POST", f"/queues/tickets/{first_ticket_id}/cancel", {}, stu_token)
    check("another user cannot cancel a queue ticket", s == 404, r)
    s, second = call("POST", "/queues/tickets", {"serviceId": service_id}, stu_token)
    second_ticket = second.get("ticket", {})
    check("second student receives correct queue position and wait estimate",
          s == 201 and second_ticket.get("position") == 2 and second_ticket.get("estimatedWaitMinutes") == service["estimatedMinutes"] * 2,
          second)
    s, r = call("GET", f"/queues/services/{service_id}", token=it_student_token)
    check("students cannot access staff queue board", s == 403, r)
    s, board = call("GET", f"/queues/services/{service_id}", token=reg_token)
    check("registrar sees queue order and service statistics",
          s == 200 and board["stats"]["waiting"] == 2 and board["tickets"][0]["ticketCode"] == ticket["ticketCode"], board)
    s, r = call("POST", f"/queues/services/{service_id}/call-next", {}, stu_token)
    check("students cannot call the next queue ticket", s == 403, r)
    s, called = call("POST", f"/queues/services/{service_id}/call-next", {}, reg_token)
    check("registrar atomically calls the next ticket", s == 200 and called["ticketCode"] == ticket["ticketCode"], called)
    s, r = call("POST", f"/queues/services/{service_id}/call-next", {}, reg_token)
    check("service cannot call a second student before closing the current ticket", s == 409, r)
    s, user_bootstrap = call("GET", "/bootstrap", token=it_student_token)
    check("called ticket appears in student queue view", s == 200 and user_bootstrap["myQueueTicket"]["status"] == "called", user_bootstrap)
    s, r = call("POST", f"/queues/tickets/{first_ticket_id}/close", {"status": "skipped"}, reg_token)
    check("staff must record a reason when skipping a ticket", s == 422, r)
    s, r = call("POST", f"/queues/tickets/{first_ticket_id}/close", {"status": "completed", "note": ""}, reg_token)
    check("registrar completes the called ticket", s == 200, r)
    s, queue_notices = call("GET", "/notifications", token=it_student_token)
    check("queue call and completion generate user notifications",
          s == 200 and {n["kind"] for n in queue_notices["notifications"]} >= {"queue_called", "queue_update"}, queue_notices)
    s, board = call("GET", f"/queues/services/{service_id}", token=reg_token)
    check("queue completion metrics report completed service today",
          s == 200 and board["stats"]["completedToday"] >= 1, board)
    s, r = call("POST", f"/queues/tickets/{second_ticket.get('id')}/cancel", {}, stu_token)
    check("student cancels their own waiting ticket", s == 200, r)
    s, r = call("PUT", f"/queues/services/{service_id}", {"active": False}, stu_token)
    check("student cannot change service availability", s == 403, r)
    s, r = call("PUT", f"/queues/services/{service_id}", {"active": False}, reg_token)
    check("registrar can close a service queue", s == 200, r)
    s, r = call("POST", "/queues/tickets", {"serviceId": service_id}, stu_token)
    check("closed queue refuses new tickets", s == 409, r)
    s, r = call("PUT", f"/queues/services/{service_id}", {"active": True}, reg_token)
    check("registrar can reopen a service queue", s == 200, r)
    event_date = time.strftime("%Y-%m-%d")
    lost_payload = {"type": "lost", "itemName": "Blue leather wallet", "category": "Accessories",
                    "description": "Dark blue leather wallet with silver snap and university card inside.",
                    "location": "Central Library lounge", "eventDate": event_date}
    png = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000b49444154789c636000020000050001a5f645400000000049454e44ae426082")
    s, lost_report = upload("/lost-found/reports", lost_payload, "wallet.png", png, stu_token, "image/png", "photo")
    check("student creates a lost-item report", s == 201 and lost_report["reportCode"].startswith("LOST-"), lost_report)
    found_payload = {"type": "found", "itemName": "Blue wallet", "category": "Accessories",
                     "description": "Blue leather wallet with silver snap closure and a student card.",
                     "location": "Central Library lounge", "eventDate": event_date}
    s, found_report = call("POST", "/lost-found/reports", found_payload, it_student_token)
    check("found report creates a ranked candidate match", s == 201 and found_report["reportCode"].startswith("FOUND-"), found_report)
    lost_id = lost_report.get("reportId")
    found_id = found_report.get("reportId")
    s, photo, headers = raw_call(f"/files/lost-found/{lost_id}", stu_token)
    check("item reporter can download their private photo", s == 200 and photo == png, photo if s != 200 else "")
    s, photo, headers = raw_call(f"/files/lost-found/{lost_id}", it_student_token)
    check("other users cannot download a photo before ownership verification", s == 403, photo)
    s, lost_bootstrap = call("GET", "/bootstrap", token=stu_token)
    claimed_match = next((x for x in lost_bootstrap.get("lostFound", {}).get("matches", [])
                          if x["lostReportId"] == lost_id and x["foundReportId"] == found_id), {})
    check("possible match is visible to the report owners without revealing identities",
          s == 200 and claimed_match.get("canClaim") and all("reportedBy" not in item for item in lost_bootstrap["lostFound"]["reports"]),
          lost_bootstrap.get("lostFound"))
    s, found_bootstrap = call("GET", "/bootstrap", token=it_student_token)
    found_match = next((x for x in found_bootstrap.get("lostFound", {}).get("matches", []) if x["id"] == claimed_match.get("id")), {})
    check("finder sees candidate but not claimant identity or private claim details",
          s == 200 and found_match.get("status") == "suggested" and "claimNote" not in found_match, found_match)
    s, r = call("POST", f"/lost-found/matches/{claimed_match.get('id')}/claim",
                {"ownershipDetails": "The campus card inside has my student ID and a handwritten emergency contact."}, it_student_token)
    check("finder cannot claim a lost item on the owner's behalf", s == 404, r)
    claim_note = "The wallet has a small initials engraving on the inside and my student card in the hidden pocket."
    s, r = call("POST", f"/lost-found/matches/{claimed_match.get('id')}/claim",
                {"ownershipDetails": claim_note}, stu_token)
    check("owner submits private evidence for staff verification", s == 200, r)
    s, found_bootstrap = call("GET", "/bootstrap", token=it_student_token)
    found_match = next((x for x in found_bootstrap.get("lostFound", {}).get("matches", []) if x["id"] == claimed_match["id"]), {})
    check("private claimant evidence is hidden from the finder", found_match.get("status") == "claimed" and "claimNote" not in found_match, found_match)
    s, staff_lost_found = call("GET", "/bootstrap", token=reg_token)
    staff_match = next((x for x in staff_lost_found.get("lostFound", {}).get("matches", []) if x["id"] == claimed_match["id"]), {})
    check("registrar can review private ownership evidence", s == 200 and staff_match.get("claimNote") == claim_note, staff_match)
    s, r = call("PUT", f"/lost-found/matches/{claimed_match['id']}/review",
                {"status": "returned", "note": "Return requires prior verification."}, reg_token)
    check("staff cannot return property before verifying ownership", s == 409, r)
    s, r = call("PUT", f"/lost-found/matches/{claimed_match['id']}/review",
                {"status": "verified", "note": "Claim details matched the item markings."}, it_student_token)
    check("students cannot verify ownership", s == 403, r)
    s, r = call("PUT", f"/lost-found/matches/{claimed_match['id']}/review",
                {"status": "verified", "note": "Claim details matched the item markings."}, reg_token)
    check("registrar verifies ownership and records review", s == 200, r)
    s, photo, headers = raw_call(f"/files/lost-found/{lost_id}", it_student_token)
    check("verified match parties can access item photos", s == 200 and photo == png, photo if s != 200 else "")
    s, r = call("PUT", f"/lost-found/matches/{claimed_match['id']}/review",
                {"status": "returned", "note": "Item handed to verified owner at the registrar desk."}, reg_token)
    check("registrar records the completed item handover", s == 200, r)
    s, lost_bootstrap = call("GET", "/bootstrap", token=stu_token)
    returned_match = next((x for x in lost_bootstrap["lostFound"]["matches"] if x["id"] == claimed_match["id"]), {})
    check("both reports and match history retain returned status",
          s == 200 and returned_match.get("status") == "returned"
          and all(item["status"] == "returned" for item in lost_bootstrap["lostFound"]["reports"]
                  if item["id"] in (lost_id, found_id)), returned_match)
    s, notifications = call("GET", "/notifications", token=stu_token)
    check("possible matches and review actions create notifications",
          s == 200 and any(n["kind"] == "lost_found_match" for n in notifications["notifications"])
          and any(n["kind"] == "lost_found_review" for n in notifications["notifications"]), notifications)

    # Anonymous lecturer evaluations
    evaluation_payload = {"courseId": pulse_course_id, "title": "End-of-term course feedback",
                          "opensAt": "2020-01-01T00:00", "closesAt": "2099-12-31T23:59"}
    s, r = call("POST", "/evaluations", evaluation_payload, it_student_token)
    check("students cannot publish lecturer evaluations", s == 403, r)
    s, r = call("POST", "/evaluations", {**evaluation_payload, "opensAt": "not-a-date"}, reg_token)
    check("invalid evaluation window rejected", s == 422, r)
    s, evaluation = call("POST", "/evaluations", evaluation_payload, reg_token)
    check("registrar publishes evaluation and notifies course students", s == 201, evaluation)
    evaluation_id = evaluation.get("evaluationId")
    s, evaluation_bootstrap = call("GET", "/bootstrap", token=it_student_token)
    student_evaluation = next((e for e in evaluation_bootstrap.get("lecturerEvaluations", [])
                               if e["id"] == evaluation_id), {})
    check("student sees only enrolled-course evaluations", s == 200 and student_evaluation.get("acceptingResponses"), student_evaluation)
    s, r = call("POST", f"/evaluations/{evaluation_id}/responses",
                {"lessonClarity": 6, "communication": 4, "learningMaterials": 4, "engagement": 4}, it_student_token)
    check("evaluation rating outside 1-5 rejected", s == 422, r)
    response_payload = {"lessonClarity": 5, "communication": 4, "learningMaterials": 4,
                        "engagement": 5, "comment": "Clear explanations and useful materials."}
    s, r = call("POST", f"/evaluations/{evaluation_id}/responses", response_payload, it_student_token)
    check("enrolled student submits anonymous evaluation response", s == 200, r)
    s, r = call("POST", f"/evaluations/{evaluation_id}/responses", response_payload, it_student_token)
    check("student can submit evaluation only once", s == 409, r)
    s, r = call("GET", f"/evaluations/{evaluation_id}/results", token=it_student_token)
    check("students cannot view lecturer evaluation results", s == 403, r)
    s, lecturer_results = call("GET", f"/evaluations/{evaluation_id}/results", token=lec_token)
    check("lecturer sees evaluation results suppressed below five responses",
          s == 200 and lecturer_results["results"]["suppressed"]
          and lecturer_results["results"]["averages"] is None
          and lecturer_results["results"]["comments"] == [], lecturer_results)
    s, r = call("POST", f"/evaluations/{evaluation_id}/responses", response_payload, stu_token)
    check("student outside the course cannot submit evaluation", s == 403, r)
    evaluation_tokens = [it_student_token]
    for i in range(4):
        created_student = call("POST", "/auth/register", {
            **reg, "fullName": f"IT Evaluation Student {i + 1}",
            "personalEmail": f"it-evaluation-{i + 1}@example.com",
            "departmentId": dept["IT"]["id"], "programId": it_program["id"]
        })
        if created_student[0] == 201:
            evaluation_tokens.append(created_student[1]["token"])
    check("four additional course students created for anonymity threshold", len(evaluation_tokens) == 5)
    for token in evaluation_tokens[1:]:
        s, r = call("POST", f"/evaluations/{evaluation_id}/responses", response_payload, token)
        check("additional enrolled student submits anonymous feedback", s == 200, r)
    s, lecturer_results = call("GET", f"/evaluations/{evaluation_id}/results", token=lec_token)
    aggregate = lecturer_results.get("results", {})
    check("aggregate results and comments appear at five responses",
          s == 200 and not aggregate.get("suppressed") and aggregate.get("responseCount") == 5
          and aggregate.get("averages", {}).get("lessonClarity") == 5
          and len(aggregate.get("comments", [])) == 5
          and all(comment == response_payload["comment"] for comment in aggregate.get("comments", [])), aggregate)
    response_columns = {row[1] for row in sqlite3.connect(dbfile).execute(
        "PRAGMA table_info(lecturer_evaluation_responses)").fetchall()}
    check("anonymous response rows contain no student identifier or submission timestamp",
          "student_id" not in response_columns and "submitted_at" not in response_columns, response_columns)
    s, r = call("PUT", f"/evaluations/{evaluation_id}", {"status": "closed"}, reg_token)
    check("registrar can close an evaluation", s == 200, r)
    s, r = call("POST", f"/evaluations/{evaluation_id}/responses", response_payload, evaluation_tokens[0])
    check("closed evaluation rejects new responses", s == 409, r)
    s, r = call("GET", "/notifications", token=it_student_token)
    check("evaluation publication creates student notification",
          s == 200 and any(n["kind"] == "lecturer_evaluation" for n in r["notifications"]), r)

    s, content, headers = raw_call(f"/files/materials/{material_id}", it_student_token)
    check("student downloads enrolled-course material", s == 200 and content == pdf)
    s, r = call("POST", f"/users/{stu['id']}/reset-password", {}, reg_token)
    check("registrar resets a student's password", s == 200 and r["credentials"]["password"], r)
    s, r2 = call("POST", "/auth/login", {"identifier": stu["id"], "password": "Strong#Pass1"})
    check("old student password no longer works", s == 401, r2)
    s, r = call("POST", "/users/SCU-REG-001/reset-password", {}, reg_token)
    check("registrar account cannot be reset this way", s == 404, r)

    # Lockout
    for _ in range(5): call("POST", "/auth/login", {"identifier": cred["email"], "password": "nope"})
    s, r = call("POST", "/auth/login", {"identifier": cred["email"], "password": cred["password"]})
    check("account locks after repeated failures", s == 429, r)
    s, r = call("GET", "/nope")
    check("unknown route is 404", s == 404, r)
finally:
    server.terminate()
print("\n%d failure(s)" % fails)
sys.exit(1 if fails else 0)
