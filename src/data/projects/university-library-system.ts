import { defineFlow, defineProject } from './schema'

export default defineProject({
  title: 'University Library System',
  description: 'A console library system in Java where adults, students and children each borrow under their own rules.',
  tags: ['Java', 'OOP', 'JUnit', 'File I/O'],
  link: 'https://github.com/omorros/UniversityLibrarySystem',
  slug: 'university-library-system',
  lastModified: '2026-12-25',
  category: 'personal',
  date: '2025-11',
  endDate: '2025-12',
  caseStudy: {
    reportUrl: '/reports/university-library-report.pdf',
    story: {
      insight: 'The borrower carries the rules, not the front desk.',
      facts: [
        { label: 'Stack', value: 'Java 17, JUnit 4, CSV files' },
        { label: 'Module', value: 'Object-oriented programming' },
        { label: 'Tests', value: '7 unit tests' },
      ],
      context: 'This was coursework. The library lends to adults, students and children, and each has a different limit. The real question was where those rules should live in the code.',
      flow: defineFlow({
        tones: {
          catalogue: { mark: 'dot' },
          request: { mark: 'dot' },
          rules: { mark: 'dot' },
          loan: { mark: 'dot' },
        },
        nodes: [
          { id: 'csv', label: 'CSV files', note: 'Books, CDs, DVDs and audiobooks', say: 'The catalogue lives in four CSV files.', tone: 'catalogue', col: 0, row: 0 },
          { id: 'loader', label: 'Data loader', note: 'Turns each line into an object', live: 'Total products: 35', say: 'The loader turns each line into an object.', tone: 'catalogue', col: 1, row: 0 },
          { id: 'login', label: 'Login menu', note: 'Adult, child or student', live: 'Logged in as Student: Oriol', say: 'You log in as an adult, a child or a student.', tone: 'request', col: 0, row: 1 },
          { id: 'menu', label: 'Borrow menu', note: 'Shows what that user can browse', steps: ['pick a category', 'type a product ID'], say: 'The menu shows the categories for that kind of user.', tone: 'request', col: 1, row: 1 },
          { id: 'system', label: 'LibrarySystem', note: 'Finds the item and checks it is in', say: 'LibrarySystem finds the item and checks that nobody has it.', tone: 'request', col: 2, row: 1 },
          { id: 'user', label: 'User class', note: 'Adult, student and child each check their own rules', steps: ['under the limit', 'guardian, if a child'], say: 'The class for that kind of user checks its own rules.', tone: 'rules', col: 3, row: 1, focal: true },
          { id: 'loan', label: 'Loan', note: 'Records the item and a due date', live: 'Borrowed successfully: The Hobbit', say: 'The loan is recorded with a due date.', tone: 'loan', col: 4, row: 1 },
        ],
        edges: [
          ['csv', 'loader'],
          ['loader', 'system'],
          ['login', 'menu'],
          ['menu', 'system'],
          ['system', 'user'],
          ['user', 'loan'],
        ],
      }),
      technical:
        'The borrowing rules could have been one long check in LibrarySystem, with a branch for every kind of user. Instead, the adult, student and child classes each override the same borrow method with their own limit of ten, five or three items. A child also needs a guardian. LibrarySystem calls that method without knowing who is asking. The limits and the guardian rule each have a JUnit test that calls the class directly.',
    },
    awards: [
      {
        title: 'Distinction Grade (80%)',
        description: 'Marked at 80 percent, a First-Class grade.',
      },
    ],
  },
})
