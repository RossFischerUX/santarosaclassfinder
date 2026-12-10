// Course description and prerequisite text as the fetch script caches it (HTML already stripped).
// Copied from Spring 2027 data/details/202730.json.

// CCN course: statewide description, then SRJC's addition on its own line.
export const englC1000 = {
  description:
    'CCN Desc: In this course, students receive instruction in academic reading and writing.\n' +
    'Additionally, at SRJC, students will compose primarily argumentative and analytical writing.',
  prerequisites: 'ENGL C1000 Prerequisite: Placement as determined by the colleges multiple measures assessment process.',
};

// SRJC addition first, then CCN Desc, Rec Prep and section notes on their own lines (PSYC C1000).
export const psycC1000 = {
  description:
    'Additionally at SRJC, topics will be covered using variety of methods.\n' +
    'CCN Desc: This course is an introduction to psychology.\n' +
    'Rec Prep: Eligibility for college-level writing (ENGL C1000 or equivalent)\n' +
    'Section information text:\nThis is a regular start, short term section that has no scheduled meetings.',
  prerequisites: 'No prerequisite was defined for this course. Please contact the Registrars Office.',
};

// Plain course: Rec Prep inline, then section notes (NRM 84, fetched with CRN 31812).
export const nrm84 = {
  crn: '31812',
  description:
    'Introduction to the study of fish and wildlife conservation. Rec Prep: Eligibility for ENGL 100 OR EMLS 100 (formerly ESL 100).\n' +
    'Section information text:\nLab portion will take place in person at Shone Farm and will include two field trips.',
  prerequisites: null,
};

// Entities left in older cached text, and a doubled period after Rec Prep (AGRI 30).
export const withEntities = {
  description: 'Bust through writer&rsquo;s block. Rec Prep: Eligibility for ENGL C1000 or EMLS 10..',
  prerequisites: 'No prerequisite information available.',
};
