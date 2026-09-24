const { seedDatabase } = require('../scripts/seed');

exports.runSeed = async (req, res, next) => {
  try {
    const result = await seedDatabase();
    res.status(200).json({
      success: true,
      message: 'Demo dataset seeded successfully with Patient Raj Kumar and 6 memory events.',
      data: result
    });
  } catch (err) {
    next(err);
  }
};
