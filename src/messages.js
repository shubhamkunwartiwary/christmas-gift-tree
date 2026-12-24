// Edit your messages here. Everything on the site reads from this file.
//
// - recipient: the name shown at the top of the page.
// - gifts: 6 gifts. Each gift has a wrapping colour, a ribbon colour,
//   a short greeting, and a paragraph. Keep the same 6 objects.
// - finale: the message shown after all 6 gifts are opened.

export const recipient = "My Khuii";

export const gifts = [
  {
    id: 1,
    wrap: "#b8322c",
    ribbon: "#f6c76a",
    greeting: "Merry Christmas, my Khuii",
    paragraph:
      "Every Christmas feels warmer with you in it. This year I wanted to give you something made just for you. Six small gifts, and one big feeling behind all of them. Thank you for being my favourite person.",
  },
  {
    id: 2,
    wrap: "#1f6b47",
    ribbon: "#f3e2b3",
    greeting: "You make my days brighter",
    paragraph:
      "Even a normal day feels better when I hear from you. A small message, a laugh, or just your voice can fix a slow afternoon. I hope tonight makes you smile as much as you make me smile.",
  },
  {
    id: 3,
    wrap: "#2f4f9e",
    ribbon: "#f6c76a",
    greeting: "Thank you for being you",
    paragraph:
      "Thank you for your patience, your kindness, and the way you listen. You make hard days lighter without even trying. I notice it every time, and I am so lucky to have you.",
  },
  {
    id: 4,
    wrap: "#7a2e5c",
    ribbon: "#e9c46a",
    greeting: "A promise for the year ahead",
    paragraph:
      "Here is my promise for next year: more time together, more silly photos, more late talks, and more small surprises. I want to keep choosing you, every single day.",
  },
  {
    id: 5,
    wrap: "#b5622a",
    ribbon: "#fff1d6",
    greeting: "Something small and silly",
    paragraph:
      "You are cute when you are focused, when you are sleepy, and even when you are grumpy. Yes, even then. I hope this little gift makes you laugh, and I hope you know I am always on your side.",
  },
  {
    id: 6,
    wrap: "#1f6e78",
    ribbon: "#f6c76a",
    greeting: "The one I mean the most",
    paragraph:
      "Of all the things I could say, this one matters most: you are my home. Every plan, every holiday, every quiet evening is better with you in it. Merry Christmas, my Khuii.",
  },
];

// Lines the snowman says every 20-25 seconds. Add or change them freely.
export const snowmanLines = [
  "Well, hello there, pretty lady!",
  "Who's this cutie?",
  "Someone is glowing brighter than the star tonight!",
  "Careful, the tree is not the prettiest thing here.",
  "I helped with the snow. The gifts are all him.",
  "Bundle up and stay warm, cutie!",
];

export const finale = {
  greeting: "You opened every gift",
  paragraph:
    "You found every message, and the star is shining just for you. Thank you for making this Christmas special. I love you more than these words can say. Here is to many more holidays together.",
  signature: "— Always yours",
};
