const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Patient = require('../models/Patient');
const MediaFile = require('../models/MediaFile');
const MemoryEvent = require('../models/MemoryEvent');
const embeddingService = require('../services/ai/embeddingService');
const { parseMemoryDate } = require('../utils/dateParser');

const DEMO_MEMORIES = [
  {
    filename: 'demo_rajesh_01_childhood_1960.jpg',
    eventName: 'Childhood Days in Punjab',
    date: '1960',
    lifeStage: 'childhood',
    location: 'Punjab, India',
    people: ['Rajesh Sharma', 'Childhood Friends', 'Family'],
    summary:
      'Rajesh grew up in a small village in Punjab. He enjoyed playing cricket with his friends and spending time with his family.',
    accent: '#0d9488',
    bg: '#f0fdfa',
    sceneLabel: 'Village Cricket Ground • Punjab'
  },
  {
    filename: 'demo_rajesh_02_school_1967.jpg',
    eventName: 'School Memories',
    date: '1967',
    lifeStage: 'education',
    location: 'Punjab, India',
    people: ['Rajesh Sharma', 'Classmates'],
    summary:
      'Rajesh was an enthusiastic student who enjoyed mathematics and playing sports with his classmates.',
    accent: '#2563eb',
    bg: '#eff6ff',
    sceneLabel: 'School Classroom & Sports Field'
  },
  {
    filename: 'demo_rajesh_03_college_1972.jpg',
    eventName: 'College Days',
    date: '1972',
    lifeStage: 'education',
    location: 'Chandigarh, India',
    people: ['Rajesh Sharma', 'College Friends'],
    summary:
      'Rajesh completed his college education and developed lifelong friendships.',
    accent: '#4f46e5',
    bg: '#eef2ff',
    sceneLabel: 'University Campus Group Photo'
  },
  {
    filename: 'demo_rajesh_04_first_job_1975.jpg',
    eventName: 'First Job',
    date: '1975',
    lifeStage: 'career',
    location: 'Punjab, India',
    people: ['Rajesh Sharma'],
    summary:
      'Rajesh started his career as a government school teacher and was excited about beginning his professional journey.',
    accent: '#0284c7',
    bg: '#f0f9ff',
    sceneLabel: 'Government School Teacher • First Posting'
  },
  {
    filename: 'demo_rajesh_05_wedding_1978.jpg',
    eventName: 'Wedding Day',
    date: '1978',
    lifeStage: 'marriage',
    location: 'Chandigarh, India',
    people: ['Rajesh Sharma', 'Sunita Sharma', 'Family'],
    summary:
      'Rajesh married Sunita Sharma in a traditional Indian wedding ceremony attended by family and friends.',
    accent: '#e11d48',
    bg: '#fff1f2',
    sceneLabel: 'Traditional Indian Wedding Ceremony'
  },
  {
    filename: 'demo_rajesh_06_birth_ananya_1982.jpg',
    eventName: 'Birth of Daughter',
    date: '1982',
    lifeStage: 'family',
    location: 'Chandigarh, India',
    people: ['Rajesh Sharma', 'Sunita Sharma', 'Ananya Sharma'],
    summary:
      'Rajesh and Sunita welcomed their daughter Ananya. It was one of the happiest moments in their lives.',
    accent: '#db2777',
    bg: '#fdf2f8',
    sceneLabel: 'Welcoming Baby Daughter Ananya'
  },
  {
    filename: 'demo_rajesh_07_shimla_1995.jpg',
    eventName: 'Family Trip to Shimla',
    date: '1995',
    lifeStage: 'travel',
    location: 'Shimla, India',
    people: ['Rajesh Sharma', 'Sunita Sharma', 'Ananya Sharma'],
    summary:
      'The family enjoyed a vacation in Shimla, visited beautiful places, and took photographs together.',
    accent: '#059669',
    bg: '#ecfdf5',
    sceneLabel: 'Himalayan Hills Family Vacation • Shimla'
  },
  {
    filename: 'demo_rajesh_08_retirement_2012.jpg',
    eventName: 'Retirement Celebration',
    date: '2012',
    lifeStage: 'achievements',
    location: 'Chandigarh, India',
    people: ['Rajesh Sharma', 'Colleagues', 'Students'],
    summary:
      'Rajesh retired after years of teaching. His colleagues and students organized a small celebration.',
    accent: '#7c3aed',
    bg: '#f5f3ff',
    sceneLabel: 'Teaching Retirement Farewell Celebration'
  },
  {
    filename: 'demo_rajesh_09_diwali_2018.jpg',
    eventName: 'Diwali Celebration',
    date: '2018',
    lifeStage: 'family',
    location: 'Chandigarh, India',
    people: ['Rajesh Sharma', 'Sunita Sharma', 'Ananya Sharma'],
    summary:
      'The entire family celebrated Diwali together by decorating the house, lighting diyas, and sharing sweets.',
    accent: '#d97706',
    bg: '#fffbeb',
    sceneLabel: 'Family Diwali • Diyas, Lights & Sweets'
  },
  {
    filename: 'demo_rajesh_10_birthday_2024.jpg',
    eventName: 'Birthday Celebration',
    date: '2024',
    lifeStage: 'family',
    location: 'Chandigarh, India',
    people: ['Rajesh Sharma', 'Sunita Sharma', 'Ananya Sharma'],
    summary:
      'Rajesh celebrated his birthday with his family. Everyone gathered to cut a cake and spend time together.',
    accent: '#0891b2',
    bg: '#ecfeff',
    sceneLabel: 'Family Birthday Cake Celebration'
  }
];

const escapeXml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const createPlaceholderSvg = (mem) => {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 540" width="800" height="540">
  <rect width="800" height="540" fill="${mem.bg}" />
  <rect x="24" y="24" width="752" height="492" rx="24" fill="#ffffff" stroke="${mem.accent}" stroke-width="4" />
  <rect x="24" y="24" width="752" height="54" rx="18" fill="${mem.accent}" />
  <text x="400" y="58" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="800" fill="#ffffff" text-anchor="middle">
    LIFELENS MEMORY ARCHIVE • ${escapeXml(mem.date)}
  </text>
  <circle cx="400" cy="215" r="78" fill="${mem.bg}" stroke="${mem.accent}" stroke-width="3" />
  <circle cx="400" cy="195" r="28" fill="${mem.accent}" opacity="0.85" />
  <path d="M352 268 C352 232, 448 232, 448 268 Z" fill="${mem.accent}" opacity="0.75" />
  <text x="400" y="340" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="800" fill="#0f172a" text-anchor="middle">
    ${escapeXml(mem.eventName)} (${escapeXml(mem.date)})
  </text>
  <text x="400" y="382" font-family="system-ui, -apple-system, sans-serif" font-size="19" font-weight="600" fill="${mem.accent}" text-anchor="middle">
    ${escapeXml(mem.sceneLabel)}
  </text>
  <text x="400" y="422" font-family="system-ui, -apple-system, sans-serif" font-size="16" fill="#475569" text-anchor="middle">
    Location: ${escapeXml(mem.location)} • People: ${escapeXml(mem.people.join(', '))}
  </text>
  <text x="400" y="476" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="600" fill="#94a3b8" text-anchor="middle">
    Generated placeholder image (external image-generation service unavailable)
  </text>
</svg>`;
};

/**
 * Repeatable, non-destructive demo seeder for Ananya Sharma & Rajesh Sharma.
 * Safe to run multiple times without deleting existing users or creating duplicates.
 */
async function seedAnanyaAndRajesh() {
  const uploadsDir = path.join(__dirname, '../../uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // 1. Ensure Caregiver Ananya Sharma exists
  let caregiver = await User.findOne({ email: 'ananya.sharma@example.com' });
  if (!caregiver) {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('LifeLens@123', salt);
    caregiver = await User.create({
      name: 'Ananya Sharma',
      email: 'ananya.sharma@example.com',
      passwordHash,
      role: 'caregiver'
    });
    console.log('[SeedDemo] Created Caregiver: Ananya Sharma (ananya.sharma@example.com)');
  }

  // 2. Ensure Patient Rajesh Sharma exists for Ananya Sharma
  let patient = await Patient.findOne({
    caregiverId: caregiver._id,
    name: 'Rajesh Sharma'
  });

  if (!patient) {
    patient = await Patient.create({
      caregiverId: caregiver._id,
      name: 'Rajesh Sharma',
      dateOfBirth: new Date('1952-03-15'),
      gender: 'Male',
      relationship: 'Father',
      profilePhoto: '/uploads/demo_rajesh_10_birthday_2024.jpg',
      medicalNotes:
        '[FICTIONAL DEMONSTRATION DATA] Age: 74 years | Blood Group: B+ | Condition: Dementia (Early Stage) | Address: Chandigarh, India | Emergency Contact: Ananya Sharma (Relationship: Daughter, Phone: 9876543210).',
      importantPeople: ['Ananya Sharma (Daughter)', 'Sunita Sharma (Wife)'],
      importantPlaces: ['Punjab', 'Chandigarh', 'Shimla'],
      additionalInfo:
        'Fictional demonstration patient profile for LifeLens. Retired government school teacher who enjoys mathematics, cricket, and family celebrations.',
      patientPin: '1234'
    });
    console.log('[SeedDemo] Created Patient: Rajesh Sharma');
  }

  // 3. Ensure all 10 memories + placeholder photographs exist without duplicates
  let createdCount = 0;
  for (const mem of DEMO_MEMORIES) {
    const filePath = path.join(uploadsDir, mem.filename);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, createPlaceholderSvg(mem), 'utf8');
    }

    const fileUrl = `/uploads/${mem.filename}`;
    let mediaFile = await MediaFile.findOne({
      patientId: patient._id,
      fileUrl
    });

    if (!mediaFile) {
      mediaFile = await MediaFile.create({
        patientId: patient._id,
        fileType: 'image',
        fileUrl,
        originalName: mem.filename,
        processingStatus: 'processed',
        title: mem.eventName,
        approxDate: mem.date,
        location: mem.location,
        people: mem.people,
        description: mem.summary,
        category: mem.lifeStage,
        extractedText: `${mem.eventName} (${mem.date}) - ${mem.location}`
      });
    }

    const existingEvent = await MemoryEvent.findOne({
      patientId: patient._id,
      eventName: mem.eventName
    });

    if (!existingEvent) {
      const embedding = await embeddingService.embed(
        `${mem.eventName} ${mem.date} ${mem.location} ${mem.people.join(' ')} ${mem.summary}`
      );

      await MemoryEvent.create({
        patientId: patient._id,
        eventName: mem.eventName,
        date: mem.date,
        sortDate: parseMemoryDate(mem.date),
        lifeStage: mem.lifeStage,
        location: mem.location,
        people: mem.people,
        summary: mem.summary,
        confidenceScore: 0.9,
        sourceFiles: [mediaFile._id],
        caregiverReviewed: true,
        uncertainFields: [],
        conflicts: [],
        needsVerificationReason: '',
        lastEditedBy: 'System Seed',
        embedding
      });
      createdCount += 1;
    }
  }

  if (createdCount > 0) {
    console.log(`[SeedDemo] Seeded ${createdCount} demonstration memories for Rajesh Sharma.`);
  }

  return { caregiver, patient, createdCount };
}

module.exports = { seedAnanyaAndRajesh, DEMO_MEMORIES };
