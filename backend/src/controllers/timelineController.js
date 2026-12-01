const MemoryEvent = require('../models/MemoryEvent');
const Patient = require('../models/Patient');
const { parseMemoryDate } = require('../utils/dateParser');

const selectTodaysMemory = (events = []) => {
  if (!events.length) return null;
  const now = new Date();
  const monthDay = `${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;

  // Prefer an anniversary match (same MM-DD)
  const anniversary = events.find((e) => typeof e.date === 'string' && e.date.includes(monthDay));
  if (anniversary) return anniversary;

  // Otherwise pick a deterministic daily spotlight from confirmed memories
  const startOfYear = new Date(Date.UTC(now.getUTCFullYear(), 0, 0));
  const dayOfYear = Math.floor((now - startOfYear) / (1000 * 60 * 60 * 24));
  return events[dayOfYear % events.length];
};

exports.getTimeline = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const { includeUnreviewed } = req.query;

    const filter = { patientId };
    if (req.patientAccess || includeUnreviewed !== 'true') {
      filter.caregiverReviewed = true;
    }

    const rawEvents = await MemoryEvent.find(filter).populate('sourceFiles');

    // Sort chronologically using parsed sortDate (unknown dates placed at the end)
    const events = rawEvents.sort((a, b) => {
      const dateA = a.sortDate || parseMemoryDate(a.date);
      const dateB = b.sortDate || parseMemoryDate(b.date);
      if (dateA && dateB) return dateA.getTime() - dateB.getTime();
      if (dateA && !dateB) return -1;
      if (!dateA && dateB) return 1;
      return new Date(a.createdAt) - new Date(b.createdAt);
    });

    const patient = await Patient.findById(patientId);

    const stageOrder = ['childhood', 'education', 'career', 'marriage', 'family', 'travel', 'achievements', 'friends', 'other'];
    const groupedByStage = {};
    stageOrder.forEach((st) => { groupedByStage[st] = []; });

    events.forEach((evt) => {
      const stage = evt.lifeStage || 'other';
      if (!groupedByStage[stage]) groupedByStage[stage] = [];
      groupedByStage[stage].push(evt);
    });

    const confirmedOnly = events.filter((e) => e.caregiverReviewed);
    const todaysMemory = selectTodaysMemory(confirmedOnly);

    res.status(200).json({
      success: true,
      patient: patient ? {
        id: patient._id,
        name: patient.name,
        dateOfBirth: patient.dateOfBirth,
        importantPeople: patient.importantPeople || [],
        importantPlaces: patient.importantPlaces || []
      } : null,
      count: events.length,
      timeline: events,
      groupedByStage,
      todaysMemory
    });
  } catch (err) {
    next(err);
  }
};
