// Trimmed Banner records shaped like real Spring 2027 rows (fields the normalizer reads).
const meeting = (t) => ({ meetingTime: t });

export const inPerson = {
  term: '202730', courseReferenceNumber: '31684', partOfTerm: '1', courseNumber: '21', subject: 'AJ',
  subjectDescription: 'Administration of Justice', sequenceNumber: '01', campusDescription: 'Santa Rosa Campus',
  scheduleTypeDescription: 'Lecture', courseTitle: 'Introduction to Administration of Justice', creditHours: null,
  maximumEnrollment: 35, enrollment: 30, seatsAvailable: 5, waitCapacity: 22, waitCount: 0, waitAvailable: 22,
  creditHourHigh: null, creditHourLow: 3, linkIdentifier: null, isSectionLinked: false,
  instructionalMethod: '0', instructionalMethodDescription: 'Classroom/Lab (Face to Face)',
  faculty: [{ displayName: 'Anderson, Joseph', primaryIndicator: true }],
  sectionAttributes: [
    { code: 'CSU', description: 'Transferable to CSU' },
    { code: 'UC', description: 'Transferable to UC' },
    { code: 'ZTC', description: 'Zero Textbook Cost' },
  ],
  meetingsFaculty: [meeting({
    beginTime: '1030', endTime: '1145', buildingDescription: 'Kunde Hall', room: '203',
    campusDescription: 'Santa Rosa Campus', startDate: '01/19/2027', endDate: '05/19/2027',
    meetingTypeDescription: 'Class', tuesday: true, thursday: true,
  })],
};

export const onlineSelfPaced = {
  ...inPerson, courseReferenceNumber: '31685', sequenceNumber: '02', campusDescription: 'Online',
  maximumEnrollment: 35, enrollment: 35, seatsAvailable: 0, waitCount: 4, waitAvailable: 18,
  instructionalMethod: '1', instructionalMethodDescription: 'Exclusively Online',
  sectionAttributes: [{ code: 'CSU', description: 'Transferable to CSU' }],
  meetingsFaculty: [meeting({
    beginTime: null, endTime: null, campusDescription: 'Online', startDate: '01/19/2027', endDate: '05/19/2027',
    meetingTypeDescription: 'Online Lecture',
  })],
};

export const onlineLive = {
  ...inPerson, courseReferenceNumber: '32140', subject: 'ASL', courseNumber: '1', subjectDescription: 'American Sign Language',
  courseTitle: 'American Sign Language 1', creditHourLow: 4, sequenceNumber: '05', campusDescription: 'Online',
  instructionalMethod: '1', instructionalMethodDescription: 'Exclusively Online',
  sectionAttributes: [
    { code: 'CG3B', description: 'CalGETC Area 3B' },
    { code: 'AA', description: 'AA/AS Area 3B' },
    { code: 'SPAN', description: 'Taught in Spanish' },
  ],
  meetingsFaculty: [meeting({
    beginTime: '1800', endTime: '2050', campusDescription: 'Online', startDate: '01/19/2027', endDate: '05/19/2027',
    meetingTypeDescription: 'Online Lecture Synchronous', monday: true,
  })],
};

export const hybrid = {
  ...inPerson, courseReferenceNumber: '31761', subject: 'AGRI', courseNumber: '20', subjectDescription: 'Agriculture',
  courseTitle: 'Introduction to Agriculture', sequenceNumber: '01', instructionalMethod: '2', instructionalMethodDescription: 'Hybrid',
  meetingsFaculty: [
    meeting({ beginTime: null, endTime: null, startDate: '01/19/2027', endDate: '05/19/2027', meetingTypeDescription: 'Online Lecture' }),
    meeting({ beginTime: '0900', endTime: '1150', buildingDescription: 'Shone Farm', room: '1', startDate: '01/19/2027', endDate: '05/19/2027', meetingTypeDescription: 'Lab', friday: true }),
  ],
};

export const hyflex = { ...inPerson, courseReferenceNumber: '30366', instructionalMethod: 'HF', instructionalMethodDescription: 'Hyflex' };

export const noncredit = {
  ...inPerson, courseReferenceNumber: '32398', subject: 'LL', courseNumber: '501', subjectDescription: 'Lifelong Learning',
  courseTitle: 'Creative Writing for Older Adults', creditHourLow: 0, sectionAttributes: [], faculty: [],
  seatsAvailable: 0, waitCapacity: 0, waitAvailable: 0,
};

// CHEM 12B: lecture (A1) carries 0 TO 5 units; its labs (B1) show 0.
export const linkedLecture = {
  ...inPerson, courseReferenceNumber: '31296', subject: 'CHEM', courseNumber: '12B', subjectDescription: 'Chemistry',
  courseTitle: 'Organic Chemistry', sequenceNumber: '01', creditHourLow: 0, creditHourHigh: 5,
  isSectionLinked: true, linkIdentifier: 'A1', sectionAttributes: [],
};
export const linkedLab = {
  ...linkedLecture, courseReferenceNumber: '31354', sequenceNumber: '02', scheduleTypeDescription: 'Lab',
  creditHourLow: 0, creditHourHigh: null, linkIdentifier: 'B1',
};

// --- Edge cases added for build task 1 (data script fixes) ---

// New statewide number: Banner's courseNumber is "1000", courseDisplay is "C1000".
export const renumbered = {
  ...inPerson, courseReferenceNumber: '30650', subject: 'ENGL', courseNumber: '1000', courseDisplay: 'C1000',
  subjectDescription: 'English', courseTitle: 'College Composition', creditHourLow: 3, sequenceNumber: '01',
};
// Course not on the renumbering list keeps its number and has no old code.
export const notRenumbered = { ...inPerson, courseDisplay: '21' };

// Titles arrive HTML-encoded (AGBU 151A, ATHL 11).
export const entityTitle = {
  ...inPerson, courseReferenceNumber: '30101', subject: 'AGBU', courseNumber: '151A', courseDisplay: '151A',
  subjectDescription: 'Agriculture Business', courseTitle: 'Agriculture Leadership &amp; Mentor Training Level 1',
  faculty: [{ displayName: 'O&#39;Brien, Pat', primaryIndicator: true }],
};
export const entityTitle2 = {
  ...entityTitle, courseReferenceNumber: '30102', subject: 'ATHL', courseNumber: '11', courseDisplay: '11',
  courseTitle: 'Men&#39;s Varsity Baseball', faculty: [],
};

// NRM 84, CRN 31812: weekly lab plus two Saturday field trips (one-day meetings).
// Banner's per-meeting faculty lists are empty, which its UI shows as "Instructor not available".
const fieldTrip = (date) => ({
  meetingTime: {
    beginTime: '0900', endTime: '1650', buildingDescription: 'Field Excursion', room: null,
    startDate: date, endDate: date, meetingTypeDescription: 'Class', saturday: true,
  },
  faculty: [],
});
export const nrm84 = {
  ...inPerson, courseReferenceNumber: '31812', subject: 'NRM', courseNumber: '84', courseDisplay: '84',
  subjectDescription: 'Natural Resources', courseTitle: 'Wildlife Management', campusDescription: 'Shone Farm',
  instructionalMethod: '2', instructionalMethodDescription: 'Hybrid', partOfTerm: '12', sectionAttributes: [],
  faculty: [{ displayName: 'Walla-Murphy, Meghan', primaryIndicator: true }],
  meetingsFaculty: [
    { meetingTime: { beginTime: '0900', endTime: '1150', buildingDescription: 'Dutton Pavilion', room: 'CFPAV2', startDate: '02/22/2027', endDate: '05/21/2027', meetingTypeDescription: 'Lab', thursday: true }, faculty: [] },
    fieldTrip('03/06/2027'),
    fieldTrip('05/08/2027'),
    { meetingTime: { beginTime: null, endTime: null, buildingDescription: 'Online Asynchronous', startDate: '02/22/2027', endDate: '05/21/2027', meetingTypeDescription: 'Online Lecture' }, faculty: [] },
  ],
};

// Same meeting sent twice (seen on ENGR 49 CRN 31680 and NRA 150A CRN 32049).
export const duplicateMeetings = {
  ...inPerson, courseReferenceNumber: '31680', subject: 'ENGR', courseNumber: '49', courseDisplay: '49',
  meetingsFaculty: [inPerson.meetingsFaculty[0], inPerson.meetingsFaculty[0]],
};

// No instructor assigned yet (50 sections in Spring 2027), and a placeholder name.
export const noInstructor = { ...inPerson, courseReferenceNumber: '31700', faculty: [] };
export const placeholderInstructor = {
  ...inPerson, courseReferenceNumber: '31701', faculty: [{ displayName: 'Instructor not available', primaryIndicator: true }],
};

// Times arranged with the instructor: in-person "Lab Hours by Arrangement" with no days or times.
export const arranged = {
  ...inPerson, courseReferenceNumber: '31900', subject: 'WEOC', courseNumber: '99', courseDisplay: '99',
  meetingsFaculty: [meeting({
    beginTime: null, endTime: null, startDate: '01/19/2027', endDate: '05/19/2027', meetingTypeDescription: 'Lab Hours by Arrangement',
  })],
};
// A class with set times plus arranged lab hours is not "times arranged".
export const timedPlusArranged = {
  ...inPerson, courseReferenceNumber: '31901', meetingsFaculty: [...inPerson.meetingsFaculty, ...arranged.meetingsFaculty],
};
