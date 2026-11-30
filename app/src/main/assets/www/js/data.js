// Smart Campus - data container.
// There are NO demo records here any more. Departments, programs, courses,
// students and lecturers are loaded from the MySQL database through the
// Smart Campus API (see js/api.js and backend/). App.resetData() puts this
// object back to the empty state below on sign-out.

const CampusData = {
  university: {
    name: "Smart Campus University",
    shortName: "SCU",
    tagline: "Your campus, all in one place.",
    academicYear: "",
    currentSemester: ""
  },

  // Signed-in profile for the active role (filled after sign-in).
  users: { student: {}, lecturer: {}, staff: {} },

  // From the database.
  departments: [],   // { id, code, name, faculty, description }
  programs: [],      // { id, departmentId, name, durationYears }
  courses: [],       // the signed-in user's courses (student: enrolled, lecturer: teaching, registrar: all)
  allStudents: [],   // registrar only
  allLecturers: [],  // registrar only
  roster: {},        // { [courseId]: [students] } loaded on demand for lecturers
  totalStudents: 0,  // lecturer: students across their courses
  analytics: { totalStudents: 0, totalLecturers: 0, activeCourses: 0, totalDepartments: 0, departmentDistribution: [] },

  // Schedules and campus content loaded from the API.
  timetables: { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [] },
  schedules: [],
  lecturerTimetable: [],
  examinations: [],
  lecturerEvaluations: [],
  evaluationResults: {},
  announcements: [],
  resources: [],
  assignments: [],
  publishedTimetables: [],
  services: [],
  issues: [],
  notifications: [],
  queueServices: [],
  myQueueTicket: null,
  queueBoard: null,
  queueBoardLoading: false,
  queueBoardError: null,
  academicWarnings: [],
  academicWarningSettings: null,
  lostFound: { reports: [], matches: [] },
  messages: [],
  attendanceStudents: [],
  lecturePulse: { studentSession: null, lecturerSession: null, responseSubmitted: false },
  academicRequests: [],
  calendarEvents: {},
  calendarMilestones: []
};
