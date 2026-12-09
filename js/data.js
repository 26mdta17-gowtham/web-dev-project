/* SoleStyle — product catalog
 * Featured products ship an 8-frame turntable (frames 00-07) for drag-to-rotate 360.
 * Catalog products ship a single hero image with pointer-zoom.
 */
window.PRODUCTS = [
  {
    id: "aether",
    name: "Aether Runner",
    collection: "sneakers",
    category: "Sneakers / Running",
    colorway: "Bone / Charcoal",
    price: 189,
    featured: true,
    frames: 8,
    dir: "aether",
    tagline: "Weightless propulsion for the long haul.",
    description:
      "A featherlight engineered knit upper wraps the foot while a sculpted energy-return midsole turns every stride into forward momentum. Built for runners who never stop.",
    specs: [
      ["Weight", "248 g"],
      ["Drop", "8 mm"],
      ["Upper", "Engineered knit"],
      ["Midsole", "PEBA energy foam"],
    ],
  },
  {
    id: "onyx",
    name: "Onyx Court",
    collection: "baseball",
    category: "Baseball & Court Collection",
    colorway: "Triple Black",
    price: 215,
    featured: true,
    frames: 8,
    dir: "onyx",
    tagline: "Minimalism, cut in premium leather.",
    description:
      "Full-grain matte leather, tonal stitching and a whisper-quiet cup sole. A blank-canvas silhouette inspired by vintage baseball cleats and court footwear.",
    specs: [
      ["Weight", "372 g"],
      ["Upper", "Full-grain leather"],
      ["Lining", "Vegetable-tanned"],
      ["Sole", "Vulcanised rubber"],
    ],
  },
  {
    id: "sierra",
    name: "Sierra Trail",
    collection: "trail",
    category: "Trail & Outdoor",
    colorway: "Sand / Gum",
    price: 205,
    featured: true,
    frames: 8,
    dir: "sierra",
    tagline: "Grip the wild, look refined doing it.",
    description:
      "Water-resistant suede and ripstop meet an aggressive gum-rubber lug pattern. Rugged traction with a heritage finish that belongs on the trail and in the city.",
    specs: [
      ["Weight", "318 g"],
      ["Drop", "10 mm"],
      ["Upper", "Suede / ripstop"],
      ["Outsole", "4 mm gum lugs"],
    ],
  },
  {
    id: "cloud",
    name: "Cloud Lite",
    collection: "sneakers",
    category: "Everyday Sneakers",
    colorway: "Heather Grey",
    price: 145,
    featured: false,
    image: "cloud.png",
    tagline: "Your softest daily driver.",
    description:
      "A plush heather-knit upper over a pillowy foam base. Slip it on for the commute, keep it on all day.",
    specs: [
      ["Weight", "262 g"],
      ["Upper", "Recycled knit"],
      ["Midsole", "Soft EVA"],
    ],
  },
  {
    id: "meridian",
    name: "Meridian Low",
    collection: "sneakers",
    category: "Low-Top Sneakers",
    colorway: "Off White",
    price: 165,
    featured: false,
    image: "meridian.png",
    tagline: "The clean white sneaker, perfected.",
    description:
      "Smooth off-white leather on a slim, low-profile sole. Understated, versatile and endlessly wearable.",
    specs: [
      ["Weight", "298 g"],
      ["Upper", "Premium leather"],
      ["Sole", "Slim rubber"],
    ],
  },
  {
    id: "vega",
    name: "Vega Mid",
    collection: "hightop",
    category: "High-Top & Mid Category",
    colorway: "Cream / Charcoal",
    price: 175,
    featured: false,
    image: "vega.png",
    tagline: "Heritage mid-top, modern comfort.",
    description:
      "Cream canvas and nubuck with a vintage gum sole. A timeless mid-cut that pairs with everything.",
    specs: [
      ["Weight", "340 g"],
      ["Upper", "Canvas / nubuck"],
      ["Sole", "Gum rubber"],
    ],
  },
];

window.SIZES = [7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 12, 13];
