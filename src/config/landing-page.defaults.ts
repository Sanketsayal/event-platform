
export const defaultLandingPageSections = [
  {
    id: "hero",
    type: "HERO",
    title: "Hero Section",
    enabled: true,
    order: 0,
    content: {
      heading: "Your Event Title",
      subheading: "An unforgettable experience awaits.",
      buttonText: "Register Now",
    },
  },
  {
    id: "about",
    type: "ABOUT",
    title: "About the Event",
    enabled: true,
    order: 1,
    content: {
      description: "Tell visitors about your event.",
    },
  },
  {
    id: "highlights",
    type: "HIGHLIGHTS",
    title: "Event Highlights",
    enabled: true,
    order: 2,
    content: {
      items: ["Expert speakers", "Networking", "Learning"],
    },
  },
  {
    id: "schedule",
    type: "SCHEDULE",
    title: "Event Schedule",
    enabled: true,
    order: 3,
    content: {
      items: [],
    },
  },
  {
    id: "speakers",
    type: "SPEAKERS",
    title: "Speakers & Guests",
    enabled: true,
    order: 4,
    content: {
      items: [],
    },
  },
  {
    id: "sponsors",
    type: "SPONSORS",
    title: "Our Sponsors",
    enabled: true,
    order: 5,
    content: {
      items: [],
    },
  },
  {
    id: "venue",
    type: "VENUE",
    title: "Venue Details",
    enabled: true,
    order: 6,
    content: {
      address: "",
    },
  },
  {
    id: "faq",
    type: "FAQ",
    title: "Frequently Asked Questions",
    enabled: true,
    order: 7,
    content: {
      items: [],
    },
  },
  {
    id: "contact",
    type: "CONTACT",
    title: "Contact Information",
    enabled: true,
    order: 8,
    content: {
      email: "",
      phone: "",
    },
  },
];

export const defaultLandingPageTheme = {
  template: "CLASSIC",
  primaryColor: "#2563EB",
  backgroundColor: "#FFFFFF",
  textColor: "#111827",
  fontFamily: "INTER",
};
