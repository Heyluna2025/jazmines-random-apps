'use strict';

// Everything guests see comes from this file. Edit it, commit, and the site
// updates on the next deploy.

module.exports = {
  // Shown small above the title, e.g. "Jazmine de Luna invites you to".
  invitedBy: 'You are invited to',
  title: 'Launch Night',
  blurb:
    'An evening of food, short talks and good company. Doors open at 6:00 PM and the program starts at 6:30 PM.',

  // Start and end with the UTC offset of the place the event happens in.
  start: '2027-01-16T18:00:00+08:00',
  end: '2027-01-16T21:00:00+08:00',
  // Times on the page are shown in this time zone, wherever the guest is.
  timeZone: 'Asia/Manila',

  venue: 'The Venue Name',
  address: '123 Sample Street, Makati City',
  // Optional. Leave '' to link to a map search for the address.
  mapUrl: '',

  dressCode: 'Smart casual',

  // Replies close at the end of this day (in the time zone above). '' = never.
  rsvpBy: '2027-01-09',

  // Largest party one reply can bring, the guest included.
  maxPartySize: 4,
  // Total seats. 0 = no limit. When full, new "yes" replies are turned away.
  capacity: 0,

  // Label for the free-text box. '' hides the box.
  noteLabel: 'Food allergies or a note for the host',

  // Show guests how many people are coming so far.
  showGuestCount: true,

  contact: '',
};
