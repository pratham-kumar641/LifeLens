const MemoryEvent = require('../models/MemoryEvent');
const Patient = require('../models/Patient');

exports.getTimeline = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const { includeUnreviewed } = req.query;

    const filter = { patientId };
    if (includeUnreviewed !== 'true') {
      filter.caregiverReviewed = true; // Digital Memory Twin only displays confirmed memories
    }

    const events = await MemoryEvent.find(filter)
      .populate('sourceFiles')
      .sort({ date: 1, createdAt: 1 });

    const patient = await Patient.findById(patientId);

    // Grouping by life stages or eras
    const stageOrder = ['childhood', 'education', 'career', 'marriage', 'family', 'travel', 'achievements', 'friends', 'other'];

    const groupedByStage = {};
    stageOrder.forEach(st => groupedByStage[st] = []);

    events.forEach(evt => {
      const stage = evt.lifeStage || 'other';
      if (!groupedByStage[stage]) groupedByStage[stage] = [];
      groupedByStage[stage].push(evt);
    });

    res.status(200).json({
      success: true,
      patient: patient ? { id: patient._id, name: patient.name, dateOfBirth: patient.dateOfBirth } : null,
      count: events.length,
      timeline: events,
      groupedByStage
    });
  } catch (err) {
    next(err);
  }
};
