// Split Calendar Days — outputs 1 item per day
const prev = $input.first().json;
const strategy = prev.strategy;
const calendar = $('Prepare Strategy').item.json.calendar;

return calendar.map((day, index) => ({
  json: {
    ...day,
    strategy: strategy[index] || {},
    dayIndex: index
  },
  pairedItem: { item: 0 }
}));
