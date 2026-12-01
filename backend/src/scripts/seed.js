const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');
const Patient = require('../models/Patient');
const MediaFile = require('../models/MediaFile');
const MemoryEvent = require('../models/MemoryEvent');
const ChatSession = require('../models/ChatSession');
const embeddingService = require('../services/ai/embeddingService');
const { connectDB } = require('../config/db');
const { parseMemoryDate } = require('../utils/dateParser');
const { seedAnanyaAndRajesh } = require('./seedDemoAnanya');

// Helper to create sample placeholder image / media files
const ensureSampleMediaFiles = () => {
  const uploadsDir = path.join(__dirname, '../../uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // 1. Wedding photo placeholder SVG
  const weddingSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="100%" height="100%">
    <defs>
      <linearGradient id="gradWedding" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#fdf2f8;stop-opacity:1" />
        <stop offset="50%" style="stop-color:#ffe4e6;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#fef3c7;stop-opacity:1" />
      </linearGradient>
    </defs>
    <rect width="800" height="600" fill="url(#gradWedding)" />
    <circle cx="340" cy="260" r="70" fill="#f43f5e" opacity="0.8" />
    <circle cx="460" cy="260" r="70" fill="#e11d48" opacity="0.9" />
    <path d="M280 480 C280 370, 400 370, 400 480 Z" fill="#9f1239" />
    <path d="M400 480 C400 370, 520 370, 520 480 Z" fill="#be123c" />
    <text x="400" y="100" font-family="system-ui, sans-serif" font-size="32" font-weight="bold" fill="#881337" text-anchor="middle">Raj &amp; Sunita Wedding Ceremony</text>
    <text x="400" y="140" font-family="system-ui, sans-serif" font-size="20" fill="#9f1239" text-anchor="middle">February 15, 1985 &bull; Sector 23, Chandigarh</text>
    <circle cx="400" cy="270" r="28" fill="#fbbf24" stroke="#d97706" stroke-width="4" />
  </svg>`;
  fs.writeFileSync(path.join(uploadsDir, 'sample_wedding_photo.svg'), weddingSvg);

  // 2. School Childhood placeholder SVG
  const schoolSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="100%" height="100%">
    <rect width="800" height="600" fill="#f0fdf4" />
    <rect x="150" y="200" width="500" height="280" rx="12" fill="#dcfce7" stroke="#16a34a" stroke-width="3" />
    <text x="400" y="120" font-family="system-ui, sans-serif" font-size="28" font-weight="bold" fill="#15803d" text-anchor="middle">Govt Model Senior Secondary School</text>
    <text x="400" y="160" font-family="system-ui, sans-serif" font-size="18" fill="#166534" text-anchor="middle">Sector 16, Chandigarh &bull; Class of 1965</text>
    <circle cx="350" cy="340" r="45" fill="#22c55e" />
    <circle cx="450" cy="340" r="45" fill="#16a34a" />
    <text x="400" y="440" font-family="system-ui, sans-serif" font-size="20" fill="#14532d" text-anchor="middle">Raj Kumar &amp; Anand Swaroop</text>
  </svg>`;
  fs.writeFileSync(path.join(uploadsDir, 'sample_school_photo.svg'), schoolSvg);

  // 3. PEC College Degree placeholder SVG
  const degreeSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="100%" height="100%">
    <rect width="800" height="600" fill="#f8fafc" stroke="#94a3b8" stroke-width="8" />
    <rect x="40" y="40" width="720" height="520" fill="#ffffff" stroke="#cbd5e1" stroke-width="2" />
    <text x="400" y="130" font-family="Georgia, serif" font-size="28" font-weight="bold" fill="#0f172a" text-anchor="middle">PUNJAB ENGINEERING COLLEGE</text>
    <text x="400" y="170" font-family="Georgia, serif" font-size="16" fill="#475569" text-anchor="middle">CHANDIGARH &bull; ESTABLISHED 1921</text>
    <text x="400" y="240" font-family="system-ui, sans-serif" font-size="20" fill="#334155" text-anchor="middle">Bachelor of Science in Electrical Engineering</text>
    <text x="400" y="300" font-family="Georgia, serif" font-size="26" font-style="italic" fill="#0284c7" text-anchor="middle">Awarded to Raj Kumar with Distinction</text>
    <text x="400" y="360" font-family="system-ui, sans-serif" font-size="16" fill="#64748b" text-anchor="middle">Graduation: July 1979</text>
    <circle cx="400" cy="460" r="35" fill="#f59e0b" stroke="#b45309" stroke-width="3" />
    <text x="400" y="466" font-family="system-ui, sans-serif" font-size="14" font-weight="bold" fill="#ffffff" text-anchor="middle">SEAL</text>
  </svg>`;
  fs.writeFileSync(path.join(uploadsDir, 'sample_degree_document.svg'), degreeSvg);

  // 4. Appointment Letter placeholder SVG
  const jobSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="100%" height="100%">
    <rect width="800" height="600" fill="#f1f5f9" />
    <rect x="60" y="50" width="680" height="500" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="2" />
    <text x="100" y="110" font-family="monospace" font-size="20" font-weight="bold" fill="#1e293b">PUNJAB STATE ELECTRICITY BOARD</text>
    <text x="100" y="140" font-family="monospace" font-size="14" fill="#475569">SECTOR 17, CHANDIGARH &bull; DATE: 12 AUG 1980</text>
    <line x1="100" y1="160" x2="700" y2="160" stroke="#94a3b8" stroke-width="1.5" />
    <text x="100" y="210" font-family="system-ui, sans-serif" font-size="18" fill="#0f172a">Subject: Appointment as Assistant Engineer</text>
    <text x="100" y="260" font-family="system-ui, sans-serif" font-size="16" fill="#334155">To: Mr. Raj Kumar</text>
    <text x="100" y="300" font-family="system-ui, sans-serif" font-size="15" fill="#475569">You are hereby appointed as Assistant Electrical Engineer at PSEB.</text>
    <text x="100" y="340" font-family="system-ui, sans-serif" font-size="15" fill="#475569">Report to Sub-Division Office, Sector 17, Chandigarh.</text>
    <rect x="520" y="440" width="160" height="40" fill="#0284c7" rx="4" />
    <text x="600" y="465" font-family="system-ui, sans-serif" font-size="14" font-weight="bold" fill="#ffffff" text-anchor="middle">OFFICIAL ORDER</text>
  </svg>`;
  fs.writeFileSync(path.join(uploadsDir, 'sample_job_offer.svg'), jobSvg);

  // 5. Marriage Certificate placeholder SVG
  const certSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="100%" height="100%">
    <rect width="800" height="600" fill="#fffbeb" stroke="#d97706" stroke-width="4" />
    <text x="400" y="100" font-family="Georgia, serif" font-size="26" font-weight="bold" fill="#78350f" text-anchor="middle">UNION TERRITORY OF CHANDIGARH</text>
    <text x="400" y="140" font-family="Georgia, serif" font-size="20" fill="#92400e" text-anchor="middle">Certificate of Marriage Registration (Reg CHD/MR/1985/0429)</text>
    <rect x="80" y="180" width="640" height="280" fill="#ffffff" stroke="#fde68a" stroke-width="2" rx="8" />
    <text x="120" y="240" font-family="system-ui, sans-serif" font-size="18" fill="#1e293b">Groom: <tspan font-weight="bold">Raj Kumar</tspan> (Sector 22-A, Chandigarh)</text>
    <text x="120" y="290" font-family="system-ui, sans-serif" font-size="18" fill="#1e293b">Bride: <tspan font-weight="bold">Sunita Devi</tspan> (Sector 19, Chandigarh)</text>
    <text x="120" y="340" font-family="system-ui, sans-serif" font-size="18" fill="#1e293b">Date of Solemnization: <tspan font-weight="bold">15th February 1985</tspan></text>
    <text x="120" y="390" font-family="system-ui, sans-serif" font-size="18" fill="#1e293b">Location: <tspan font-weight="bold">Community Hall, Sector 23, Chandigarh</tspan></text>
    <circle cx="620" cy="500" r="30" fill="#dc2626" stroke="#991b1b" stroke-width="2" />
    <text x="620" y="505" font-family="system-ui, sans-serif" font-size="12" font-weight="bold" fill="#ffffff" text-anchor="middle">REGISTRAR</text>
  </svg>`;
  fs.writeFileSync(path.join(uploadsDir, 'sample_marriage_cert.svg'), certSvg);

  // 6. Audio placeholder file (empty or text marker)
  fs.writeFileSync(path.join(uploadsDir, 'sample_wedding_voice_note.mp3'), Buffer.from('RIFF....WAVEfmt ....data....'));
};

const seedDatabase = async () => {
  console.log('[Seed] Starting LifeLens demo dataset seeding...');
  ensureSampleMediaFiles();

  // Clear existing demo data
  await User.deleteMany({ email: 'caregiver@lifelens.health' });
  await Patient.deleteMany({ name: 'Raj Kumar' });

  // 1. Create Caregiver
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('Lifelens123!', salt);

  const caregiver = await User.create({
    name: 'Dr. Priya Sharma',
    email: 'caregiver@lifelens.health',
    passwordHash,
    role: 'caregiver'
  });
  console.log(`[Seed] Created Caregiver: ${caregiver.name} (${caregiver.email})`);

  // 2. Create Patient Raj Kumar
  const raj = await Patient.create({
    caregiverId: caregiver._id,
    name: 'Raj Kumar',
    dateOfBirth: new Date('1955-06-12'),
    gender: 'Male',
    relationship: 'Father',
    profilePhoto: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80',
    medicalNotes: 'Diagnosed with mild-to-moderate Alzheimer’s in 2023. Experiences episodic memory lapses regarding recent dates, but exhibits sharp long-term autobiographical recall when stimulated with personal photos, familiar music, and family voices.',
    importantPeople: ['Sunita Kumar (Wife)', 'Rahul Kumar (Son)', 'Pooja Kumar (Daughter)', 'Anand Swaroop (Childhood Friend)', 'H.R. Kumar (Father)'],
    importantPlaces: ['Chandigarh', 'Sector 16', 'Sector 17', 'Sector 22-A', 'Sector 23', 'Punjab Engineering College', 'Shimla'],
    additionalInfo: 'Retired Superintending Engineer. Passionate about classical Indian music, morning walks in the Rose Garden, and chess.',
    patientPin: '1234'
  });
  console.log(`[Seed] Created Patient: ${raj.name}`);

  // 3. Create Multi-source MediaFiles for the Wedding Memory (Stage 4 Demonstration)
  const weddingPhotoFile = await MediaFile.create({
    patientId: raj._id,
    fileType: 'image',
    fileUrl: '/uploads/sample_wedding_photo.svg',
    originalName: 'wedding_photo_raj_sunita.jpg',
    processingStatus: 'processed',
    title: 'Raj & Sunita Wedding Photo',
    approxDate: '1985-02-15',
    location: 'Sector 23, Chandigarh',
    people: ['Raj Kumar', 'Sunita Kumar'],
    category: 'marriage',
    description: 'Ceremony photograph of Raj and Sunita smiling on the ceremonial stage in Chandigarh.',
    aiMetadata: {
      stage2: {
        scene: 'Traditional Wedding Ceremony',
        objects: ['wedding attire', 'ceremonial stage', 'garlands'],
        people: ['Raj Kumar', 'Sunita Kumar']
      },
      structuredEvent: {
        eventName: 'Wedding Ceremony with Sunita',
        date: '1985-02-15',
        location: 'Chandigarh',
        people: ['Raj Kumar', 'Sunita Kumar'],
        lifeStage: 'marriage',
        summary: 'Wedding ceremony photograph of Raj Kumar and Sunita Kumar taken on February 15, 1985 in Chandigarh.',
        confidenceScore: 0.95
      }
    }
  });

  const marriageDocFile = await MediaFile.create({
    patientId: raj._id,
    fileType: 'document',
    fileUrl: '/uploads/sample_marriage_cert.svg',
    originalName: 'marriage_registration_certificate_1985.pdf',
    processingStatus: 'processed',
    title: 'Official Marriage Certificate CHD/MR/1985/0429',
    approxDate: '1985-02-15',
    location: 'Sector 23, Chandigarh',
    people: ['Raj Kumar', 'Sunita Devi'],
    category: 'marriage',
    extractedText: 'Union Territory Chandigarh Marriage Certificate Reg CHD/MR/1985/0429. Solemnized on 15 February 1985.',
    aiMetadata: {
      stage2: {
        text: 'Union Territory Chandigarh Marriage Certificate Reg CHD/MR/1985/0429. Groom: Raj Kumar, Bride: Sunita Devi.'
      },
      structuredEvent: {
        eventName: 'Wedding Ceremony with Sunita',
        date: '1985-02-15',
        location: 'Sector 23, Chandigarh',
        people: ['Raj Kumar', 'Sunita Devi'],
        lifeStage: 'marriage',
        summary: 'Official marriage registration certificate affirming the wedding of Raj Kumar and Sunita Devi on February 15, 1985.',
        confidenceScore: 0.98
      }
    }
  });

  const weddingAudioFile = await MediaFile.create({
    patientId: raj._id,
    fileType: 'audio',
    fileUrl: '/uploads/sample_wedding_voice_note.mp3',
    originalName: 'raj_voice_note_our_wedding_day.mp3',
    processingStatus: 'processed',
    title: 'Voice Note: Recollections of Our Wedding Day',
    approxDate: '1985-02-15',
    location: 'Sector 23, Chandigarh',
    people: ['Raj Kumar', 'Sunita Kumar'],
    category: 'marriage',
    transcription: 'This was our wedding day in Chandigarh back in February 1985. It was a crisp sunny afternoon. Sunita wore a bright red bridal lehenga and all our relatives from Ambala and Patiala traveled over. We had shehnai music playing and everyone danced till late evening.',
    aiMetadata: {
      stage2: {
        transcript: 'This was our wedding day in Chandigarh back in February 1985. Sunita wore a bright red bridal lehenga.'
      },
      structuredEvent: {
        eventName: 'Wedding Day Recollections',
        date: '1985-02-15',
        location: 'Chandigarh',
        people: ['Raj Kumar', 'Sunita Kumar'],
        lifeStage: 'marriage',
        summary: 'Voice recollection describing the bright sunny wedding day in Chandigarh with traditional shehnai music and family.',
        confidenceScore: 0.94
      }
    }
  });

  // Additional single-source media files
  const schoolPhotoFile = await MediaFile.create({
    patientId: raj._id,
    fileType: 'image',
    fileUrl: '/uploads/sample_school_photo.svg',
    originalName: 'govt_model_school_sector16_1965.jpg',
    processingStatus: 'processed',
    title: 'Govt Model School Classmates',
    approxDate: '1965',
    location: 'Sector 16, Chandigarh',
    people: ['Raj Kumar', 'Anand Swaroop'],
    category: 'childhood',
    description: 'School photograph in Sector 16 with friend Anand.',
    aiMetadata: {
      structuredEvent: {
        eventName: 'Childhood School Days in Sector 16',
        date: '1965',
        location: 'Sector 16, Chandigarh',
        people: ['Raj Kumar', 'Anand Swaroop'],
        lifeStage: 'childhood',
        summary: 'Childhood school days at Govt Model Senior Secondary School Chandigarh with friend Anand.',
        confidenceScore: 0.92
      }
    }
  });

  const degreeDocFile = await MediaFile.create({
    patientId: raj._id,
    fileType: 'document',
    fileUrl: '/uploads/sample_degree_document.svg',
    originalName: 'pec_btech_electrical_degree.pdf',
    processingStatus: 'processed',
    title: 'PEC Engineering Degree Certificate',
    approxDate: '1979-07',
    location: 'PEC Chandigarh',
    people: ['Raj Kumar'],
    category: 'education',
    extractedText: 'Punjab Engineering College Bachelor of Science in Electrical Engineering Honours 1979.',
    aiMetadata: {
      structuredEvent: {
        eventName: 'Graduation from Punjab Engineering College',
        date: '1979-07',
        location: 'PEC Chandigarh',
        people: ['Raj Kumar'],
        lifeStage: 'education',
        summary: 'Academic milestone earning a Bachelor of Science in Electrical Engineering from PEC Chandigarh.',
        confidenceScore: 0.96
      }
    }
  });

  const jobOfferFile = await MediaFile.create({
    patientId: raj._id,
    fileType: 'document',
    fileUrl: '/uploads/sample_job_offer.svg',
    originalName: 'pseb_appointment_letter_1980.pdf',
    processingStatus: 'processed',
    title: 'PSEB Assistant Engineer Appointment Letter',
    approxDate: '1980-08-12',
    location: 'Sector 17, Chandigarh',
    people: ['Raj Kumar'],
    category: 'career',
    extractedText: 'Punjab State Electricity Board Offer of Appointment as Assistant Engineer Sector 17 Chandigarh 1980.',
    aiMetadata: {
      structuredEvent: {
        eventName: 'First Job as Assistant Engineer at PSEB',
        date: '1980-08-12',
        location: 'Sector 17, Chandigarh',
        people: ['Raj Kumar'],
        lifeStage: 'career',
        summary: 'Starting his engineering career as Assistant Engineer at Punjab State Electricity Board.',
        confidenceScore: 0.94
      }
    }
  });

  // 4. Create the 6 Pre-Populated Reconstructed MemoryEvents
  const memoriesData = [
    {
      eventName: 'Childhood School Days in Sector 16',
      date: '1965',
      lifeStage: 'childhood',
      location: 'Sector 16, Chandigarh',
      people: ['Raj Kumar', 'Anand Swaroop'],
      summary: 'Fond recollections of childhood school days at Govt Model Senior Secondary School Chandigarh. Raj and his close friend Anand rode bicycles every morning past the Sector 16 Rose Garden before assembly and performed science experiments together with Mr. Sharma.',
      confidenceScore: 0.92,
      sourceFiles: [schoolPhotoFile._id],
      caregiverReviewed: true
    },
    {
      eventName: 'Graduation from Punjab Engineering College (PEC)',
      date: '1979-07',
      lifeStage: 'education',
      location: 'PEC Chandigarh',
      people: ['Raj Kumar', 'H.R. Kumar'],
      summary: 'Graduated from Punjab Engineering College (PEC) with a Bachelor of Science in Electrical Engineering with First Class Honours. His father H.R. Kumar attended the convocation ceremony with immense pride.',
      confidenceScore: 0.95,
      sourceFiles: [degreeDocFile._id],
      caregiverReviewed: true
    },
    {
      eventName: 'First Job as Assistant Engineer at PSEB',
      date: '1980-08-12',
      lifeStage: 'career',
      location: 'Sector 17, Chandigarh',
      people: ['Raj Kumar', 'H.R. Kumar'],
      summary: 'Joined Punjab State Electricity Board (PSEB) as an Assistant Engineer in Sector 17, Chandigarh. The day he received his official appointment order, his father distributed traditional Indian sweets throughout the neighborhood.',
      confidenceScore: 0.94,
      sourceFiles: [jobOfferFile._id],
      caregiverReviewed: true
    },
    {
      // FUSED MEMORY: Has 3 sources (Photo + Document + Audio Voice Note)
      eventName: 'Wedding Ceremony with Sunita',
      date: '1985-02-15',
      lifeStage: 'marriage',
      location: 'Community Hall, Sector 23, Chandigarh',
      people: ['Raj Kumar', 'Sunita Kumar', 'Anand Swaroop'],
      summary: 'A joyful wedding celebration in Chandigarh uniting Raj Kumar and Sunita Kumar in marriage. Reconstructed from three verified historical sources: official marriage certificate Reg CHD/MR/1985/0429, ceremonial stage photographs showing Sunita in her red bridal lehenga, and a voice recording recalling the crisp sunny afternoon with relatives visiting from Ambala and Patiala accompanied by live shehnai music.',
      confidenceScore: 0.98,
      sourceFiles: [weddingPhotoFile._id, marriageDocFile._id, weddingAudioFile._id],
      caregiverReviewed: true
    },
    {
      eventName: 'Birth of Son Rahul at PGI Hospital',
      date: '1990-10-04',
      lifeStage: 'family',
      location: 'PGI Hospital, Chandigarh',
      people: ['Raj Kumar', 'Sunita Kumar', 'Rahul Kumar'],
      summary: 'The birth of their firstborn son Rahul Kumar at PGI Hospital Chandigarh on October 4, 1990. Raj and Sunita were overcome with joy as the extended family gathered in the waiting hall to celebrate the new arrival.',
      confidenceScore: 0.96,
      sourceFiles: [],
      caregiverReviewed: true
    },
    {
      eventName: 'Distinguished Public Service Award',
      date: '2005-04',
      lifeStage: 'achievements',
      location: 'Chandigarh',
      people: ['Raj Kumar', 'Sunita Kumar', 'Rahul Kumar'],
      summary: 'Conferment of the Distinguished Public Service Award by the Chandigarh Industrial Development Forum in recognition of Raj Kumar’s engineering leadership in the modernization of the Northern Regional Power Grid.',
      confidenceScore: 0.93,
      sourceFiles: [],
      caregiverReviewed: true
    }
  ];

  for (const mData of memoriesData) {
    const textToEmbed = `${mData.eventName}. Date: ${mData.date}. Location: ${mData.location}. People: ${mData.people.join(', ')}. ${mData.summary}`;
    const embedding = await embeddingService.embed(textToEmbed);

    await MemoryEvent.create({
      patientId: raj._id,
      ...mData,
      sortDate: parseMemoryDate(mData.date),
      lastEditedBy: 'System Seed (Verified)',
      embedding
    });
  }

  console.log(`[Seed] Successfully seeded 6 timeline memory events (including multi-source fused Wedding Memory) for Raj Kumar!`);
  await seedAnanyaAndRajesh();
  return { success: true, patientId: raj._id, caregiverId: caregiver._id };
};

// If run directly from CLI
if (require.main === module) {
  (async () => {
    try {
      require('dotenv').config();
      await connectDB();
      await seedDatabase();
      console.log('[Seed] Seeding completed successfully. Exiting.');
      process.exit(0);
    } catch (err) {
      console.error('[Seed] Error during seeding:', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase };
