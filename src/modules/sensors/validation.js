const { z } = require('zod');

const readingSchema = z.object({
  deviceId: z.string().trim().min(1).max(64).default('esp32-scd40-01'),
  co2: z.number().finite().int().min(0).max(40000).nullish(),
  temperature: z.number().finite().min(-40).max(85).nullish(),
  humidity: z.number().finite().min(0).max(100).nullish(),
  sht40Temperature: z.number().finite().min(-40).max(125).nullish(),
  sht40Humidity: z.number().finite().min(0).max(100).nullish(),
}).refine((data) => {
  const hasScd = data.co2 != null && data.temperature != null && data.humidity != null;
  const hasSht = data.sht40Temperature != null && data.sht40Humidity != null;
  return hasScd || hasSht;
}, {
  message: 'At least one complete sensor reading (SCD40 or SHT40) is required',
});

module.exports = { readingSchema };
