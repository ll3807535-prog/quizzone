/**
 * Built-in QuizZone Question Packs for both Solo Mode and Live Classroom Multiplayer.
 */

export const QUIZ_PACKS = [
  {
    id: 'web-tech',
    title: 'Web & Tech Trivia',
    icon: '💻',
    description: 'HTML, CSS, JavaScript, networking, and modern computing.',
    questions: [
      {
        prompt: 'Which HTTP status code means "Not Found"?',
        options: ['200', '301', '404', '500'],
        correctIndex: 2,
        explanation: '404 indicates the server could not find the requested resource.',
      },
      {
        prompt: 'In CSS, which property turns an element into a flex container?',
        options: ['position: flex', 'display: flex', 'layout: flex', 'float: flex'],
        correctIndex: 1,
        explanation: 'Setting display: flex enables Flexbox layout for direct children.',
      },
      {
        prompt: 'Which JavaScript method converts a JSON string into an object?',
        options: ['JSON.parse()', 'JSON.stringify()', 'JSON.decode()', 'Object.fromJSON()'],
        correctIndex: 0,
        explanation: 'JSON.parse() parses a JSON string into a JavaScript value.',
      },
      {
        prompt: 'What does DOM stand for in web development?',
        options: ['Data Object Manager', 'Document Object Model', 'Dynamic Output Method', 'Display Order Map'],
        correctIndex: 1,
        explanation: 'The Document Object Model represents the page structure as nodes.',
      },
      {
        prompt: 'Which protocol secures web traffic with TLS encryption?',
        options: ['FTP', 'HTTP', 'HTTPS', 'SMTP'],
        correctIndex: 2,
        explanation: 'HTTPS wraps HTTP inside TLS/SSL encryption.',
      },
      {
        prompt: 'Which HTML element is used for the largest semantic page heading?',
        options: ['<head>', '<h1>', '<header>', '<title>'],
        correctIndex: 1,
        explanation: '<h1> defines the primary top-level heading in the document body.',
      },
      {
        prompt: 'Which data structure operates on a Last-In, First-Out (LIFO) principle?',
        options: ['Queue', 'Stack', 'Hash Table', 'Linked List'],
        correctIndex: 1,
        explanation: 'A stack pushes and pops items from the top (LIFO).',
      },
      {
        prompt: 'What port does standard HTTPS traffic use by default?',
        options: ['22', '80', '443', '8080'],
        correctIndex: 2,
        explanation: 'Port 443 is the default port for HTTPS.',
      },
    ],
  },
  {
    id: 'science-space',
    title: 'Science & Space',
    icon: '🪐',
    description: 'Physics, biology, chemistry, and cosmic discoveries.',
    questions: [
      {
        prompt: 'Which planet in our solar system has the most prominent ring system?',
        options: ['Mars', 'Saturn', 'Venus', 'Mercury'],
        correctIndex: 1,
        explanation: 'Saturn is famous for its bright rings of ice and rock.',
      },
      {
        prompt: 'What is the chemical symbol for Gold?',
        options: ['Gd', 'Ag', 'Au', 'Go'],
        correctIndex: 2,
        explanation: 'Au comes from the Latin word for gold, "aurum".',
      },
      {
        prompt: 'Which organelle is known as the powerhouse of the cell?',
        options: ['Nucleus', 'Ribosome', 'Mitochondrion', 'Golgi apparatus'],
        correctIndex: 2,
        explanation: 'Mitochondria generate most of the cell’s ATP energy.',
      },
      {
        prompt: 'Approximately how fast does light travel in a vacuum?',
        options: ['300,000 km/s', '30,000 km/s', '150,000 km/s', '3,000 km/s'],
        correctIndex: 0,
        explanation: 'Light travels at roughly 299,792 km per second in a vacuum.',
      },
      {
        prompt: 'Which gas makes up about 78% of Earth’s atmosphere?',
        options: ['Oxygen', 'Carbon Dioxide', 'Nitrogen', 'Argon'],
        correctIndex: 2,
        explanation: 'Earth’s atmosphere is ~78% nitrogen and ~21% oxygen.',
      },
      {
        prompt: 'What force keeps planets in orbit around the Sun?',
        options: ['Magnetism', 'Gravity', 'Friction', 'Nuclear force'],
        correctIndex: 1,
        explanation: 'Gravitational attraction pulls planets into stable orbits.',
      },
    ],
  },
  {
    id: 'world-geo',
    title: 'World Geography',
    icon: '🌍',
    description: 'Capitals, oceans, landmarks, and continents.',
    questions: [
      {
        prompt: 'Which is the largest ocean on Earth?',
        options: ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Arctic Ocean'],
        correctIndex: 2,
        explanation: 'The Pacific Ocean covers over 30% of Earth’s surface.',
      },
      {
        prompt: 'What is the capital city of Japan?',
        options: ['Kyoto', 'Osaka', 'Tokyo', 'Yokohama'],
        correctIndex: 2,
        explanation: 'Tokyo has been Japan’s capital since 1868.',
      },
      {
        prompt: 'Which continent is home to the Sahara Desert?',
        options: ['Asia', 'Africa', 'Australia', 'South America'],
        correctIndex: 1,
        explanation: 'The Sahara spans most of North Africa.',
      },
      {
        prompt: 'Mount Everest lies in which mountain range?',
        options: ['Andes', 'Alps', 'Rockies', 'Himalayas'],
        correctIndex: 3,
        explanation: 'Mount Everest sits on the Nepal–Tibet border in the Himalayas.',
      },
      {
        prompt: 'Which river flows through Cairo, Egypt?',
        options: ['Amazon', 'Nile', 'Danube', 'Mekong'],
        correctIndex: 1,
        explanation: 'The Nile flows northward through Egypt into the Mediterranean.',
      },
      {
        prompt: 'Which country is both a continent and a nation?',
        options: ['Brazil', 'Canada', 'Australia', 'India'],
        correctIndex: 2,
        explanation: 'Australia is the smallest continent and a single country.',
      },
    ],
  },
  {
    id: 'general-fun',
    title: 'General Knowledge',
    icon: '🧠',
    description: 'Quick-fire mix of history, arts, math, and culture.',
    questions: [
      {
        prompt: 'How many sides does a hexagon have?',
        options: ['5', '6', '7', '8'],
        correctIndex: 1,
        explanation: 'Hexa- means six, so a hexagon has 6 sides.',
      },
      {
        prompt: 'Who painted the Mona Lisa?',
        options: ['Vincent van Gogh', 'Pablo Picasso', 'Leonardo da Vinci', 'Claude Monet'],
        correctIndex: 2,
        explanation: 'Leonardo da Vinci painted the Mona Lisa in the early 1500s.',
      },
      {
        prompt: 'In music, how many notes are in a standard major scale octave?',
        options: ['6', '7', '8', '12'],
        correctIndex: 2,
        explanation: 'An octave spans 8 scale degrees (Do to Do).',
      },
      {
        prompt: 'Which sport uses the terms "love", "deuce", and "ace"?',
        options: ['Badminton', 'Tennis', 'Cricket', 'Golf'],
        correctIndex: 1,
        explanation: 'Tennis uses love (0), deuce (40-40), and ace.',
      },
      {
        prompt: 'What is 15% of 200?',
        options: ['25', '30', '35', '40'],
        correctIndex: 1,
        explanation: '10% of 200 is 20 and 5% is 10, totaling 30.',
      },
      {
        prompt: 'Which ancient civilization built Machu Picchu?',
        options: ['Maya', 'Aztec', 'Inca', 'Roman'],
        correctIndex: 2,
        explanation: 'Machu Picchu was built by the Inca Empire in the 15th century.',
      },
    ],
  },
];
