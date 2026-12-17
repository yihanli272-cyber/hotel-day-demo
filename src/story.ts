export const scenes = [
  {
    start: 0, image: 'night', title: 'The night shift.',
    text: 'A late arrival is on the way. The night team checks the reservation and confirms the room is ready.',
  },
  {
    start: 6, image: 'hotel', title: 'One room left.',
    text: 'The morning shift checks today’s arrivals. Just one room is still available for tonight.',
  },
  {
    start: 8, image: 'lobby', title: 'The last room sells.',
    text: 'A booking comes in through the hotel website. Smart Order updates availability across connected booking sites.',
  },
  {
    start: 11, image: 'suite', title: 'Time for checkout.',
    text: 'The previous guest checks out. The front desk can see which room needs cleaning before the next arrival.',
  },
  {
    start: 14, image: 'suite', title: 'Ready for arrival.',
    text: 'Housekeeping finishes the room. The team marks it clean in the calendar for the front desk to see.',
  },
  {
    start: 15, image: 'lobby', title: 'An easy check-in.',
    text: 'The guest arrives. The front desk opens this morning’s reservation and completes check-in.',
  },
  {
    start: 18, image: 'terrace', title: 'A dinner request.',
    text: 'A guest asks about dining on the terrace. The team replies from a shared inbox for connected booking sites.',
  },
  {
    start: 21, image: 'night', title: 'The day in review.',
    text: 'As the hotel settles down, the manager reviews occupancy and average daily rate in Smart Order’s reports.',
  },
] as const

export const spaces = [
  {
    name: 'Reservations', x: 28, y: 73,
    scenario: 'A guest wants to stay another night.',
    capability: 'Check availability and adjust the reservation in the same calendar that shows bookings from your connected channels.',
  },
  {
    name: 'Room Management', x: 65, y: 37,
    scenario: 'A room is ready ahead of schedule.',
    capability: 'Mark the room clean in Smart Order. The front desk can check its current status before handing over the key.',
  },
  {
    name: 'Distribution', x: 26, y: 52,
    scenario: 'Weekend rates have changed.',
    capability: 'Set the new rate in Smart Order’s Channel Manager. It syncs rates and availability across connected booking sites.',
  },
  {
    name: 'Hotel Operations', x: 67, y: 55,
    scenario: 'The evening shift is wrapping up.',
    capability: 'Review occupancy, average daily rate and revenue in Smart Order’s reports before the next shift begins.',
  },
]
