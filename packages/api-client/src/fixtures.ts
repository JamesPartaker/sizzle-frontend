import type {
  TemplateSetDetails,
  Template,
  Design,
  PrintOrder,
  BrandAsset,
} from "@sizzle/schemas";
export const templates: Template[] = [
  {
    id: "sunday",
    name: "Sunday Table",
    style: "Elegant dining",
    type: "Food menu",
    color: "Warm",
    tag: "An invitation to slow down.",
    title: "Sunday<br>Table",
    kicker: "A PLACE AT THE TABLE, ALWAYS.",
    sub: "Good things, made slowly.",
    section: "For the table",
    items: [
      [
        "Burrata & tomatoes",
        "16",
        "Heirloom tomatoes, basil, extra virgin olive oil",
      ],
      ["Roasted squash", "18", "Whipped ricotta, sage, toasted hazelnuts"],
      [
        "Handmade pappardelle",
        "26",
        "Slow-braised ragù, parmesan, good olive oil",
      ],
      ["Lemon & olive oil cake", "12", "Crème fraîche, seasonal berries"],
    ],
    footer: "SEASONAL FOOD. GENEROUS SPIRIT.",
  },
  {
    id: "after",
    name: "After Hours",
    style: "Cocktail bar",
    type: "Drink menu",
    color: "Cool",
    tag: "A little mystery. A lot of character.",
    title: "After<br>Hours",
    kicker: "GOOD COMPANY · BETTER COCKTAILS",
    sub: "Stay for one more.",
    section: "The usual suspects",
    items: [
      ["Dirty Martini", "16", "Gin, dry vermouth, olive brine"],
      ["Midnight Negroni", "17", "Gin, bitter aperitivo, sweet vermouth"],
      ["Velvet Hour", "17", "Vodka, blackberry, lemon, vanilla"],
      ["Last Word", "16", "Gin, green herbal liqueur, lime"],
    ],
    footer: "SOMETHING GOOD AFTER DARK.",
  },
  {
    id: "stacked",
    name: "Stacked",
    style: "Sandwich shop",
    type: "Food menu",
    color: "Warm",
    tag: "Big type. Bigger personality.",
    title: "STACKED",
    kicker: "THE NEIGHBOURHOOD SANDWICH SHOP",
    sub: "Good bread. Great company.",
    section: "BETWEEN THE BREAD",
    items: [
      ["The Italian", "14", "Mortadella, salami, provolone, pepper relish"],
      ["Green Goddess", "13", "Avocado, cucumber, sprouts, herby mayo"],
      ["The Big Melt", "15", "Aged cheddar, caramelised onion, sourdough"],
      ["Hot Honey Club", "16", "Crispy chicken, hot honey, pickled slaw"],
    ],
    footer: "MADE FRESH. PILED HIGH.",
  },
  {
    id: "daybreak",
    name: "Daybreak",
    style: "Coffee shop",
    type: "Café menu",
    color: "Cool",
    tag: "For the everyday ritual.",
    title: "daybreak",
    kicker: "YOUR DAILY MOMENT OF GOOD.",
    sub: "Coffee & little pleasures.",
    section: "RISE & SHINE",
    items: [
      ["Espresso", "3.5", "A little pick-me-up, beautifully balanced"],
      ["Flat white", "4.5", "Double espresso, silky steamed milk"],
      ["Matcha latte", "5", "Ceremonial matcha, your favourite milk"],
      ["Butter croissant", "4", "Golden, flaky, baked this morning"],
    ],
    footer: "GOOD MORNINGS START HERE.",
  },
  {
    id: "pho",
    name: "Phở House",
    style: "Vietnamese",
    type: "Food menu",
    color: "Warm",
    tag: "Fresh, bold, and full of soul.",
    title: "PHỞ<br>HOUSE",
    kicker: "FRESH HERBS. SLOW BROTH. GOOD SOUL.",
    sub: "A little taste of home.",
    section: "FROM OUR KITCHEN",
    items: [
      ["Phở Bò", "17", "Slow-simmered beef broth, rice noodles, herbs"],
      ["Phở Gà", "16", "Chicken broth, ginger, fresh coriander"],
      ["Bún Chả", "18", "Grilled pork, vermicelli, nước chấm"],
      ["Gỏi Cuốn", "9", "Fresh rice paper rolls, peanut dipping sauce"],
    ],
    footer: "COME HUNGRY. LEAVE HAPPY.",
  },
  {
    id: "burger",
    name: "Good Burger",
    style: "Burger joint",
    type: "Takeout menu",
    color: "Warm",
    tag: "All flavour. No holding back.",
    title: "GOOD<br>BURGER",
    kicker: "SMASHED FRESH. STACKED PROPERLY.",
    sub: "The name says it all.",
    section: "THE GOOD STUFF",
    items: [
      ["The Original", "12", "Smashed beef, American cheese, special sauce"],
      ["Double Trouble", "16", "Two patties, double cheese, pickles"],
      ["The Green One", "13", "Crispy chickpea patty, lettuce, tahini"],
      ["Good Fries", "5", "Skin-on fries, sea salt, house ketchup"],
    ],
    footer: "GOOD FOOD. GREAT MOOD.",
  },
];

export const designs: Design[] = [
  {
    id: "d1",
    name: "Autumn dinner menu",
    template: "sunday",
    type: "Food menu",
    edited: 1793027801757,
    pages: 2,
    status: "Draft",
  },
  {
    id: "d2",
    name: "The cocktail collection",
    template: "after",
    type: "Drink menu",
    edited: 1793017721757,
    pages: 2,
    status: "Draft",
  },
  {
    id: "d3",
    name: "Weekend brunch",
    template: "daybreak",
    type: "Café menu",
    edited: 1792942121757,
    pages: 1,
    status: "Ready to print",
  },
  {
    id: "d4",
    name: "Summer dinner menu",
    template: "sunday",
    type: "Food menu",
    edited: 1791991721757,
    pages: 2,
    status: "Printed",
  },
  {
    id: "d5",
    name: "Lunch at the table",
    template: "stacked",
    type: "Food menu",
    edited: 1791473321757,
    pages: 1,
    status: "Draft",
  },
];

export const orders: PrintOrder[] = [
  {
    id: "SZ-2048",
    name: "Autumn dinner menu",
    template: "sunday",
    qty: 150,
    date: "Oct 22, 2026",
    status: "In production",
    total: 126,
    delivery: "Oct 28–30, 2026",
    paper: "350 gsm · Natural uncoated",
  },
  {
    id: "SZ-2016",
    name: "The cocktail collection",
    template: "after",
    qty: 100,
    date: "Oct 12, 2026",
    status: "Delivered",
    total: 89,
    delivery: "Oct 17, 2026",
    paper: "350 gsm · Soft touch",
  },
  {
    id: "SZ-1984",
    name: "Summer dinner menu",
    template: "sunday",
    qty: 200,
    date: "Jul 04, 2026",
    status: "Delivered",
    total: 158,
    delivery: "Jul 10, 2026",
    paper: "350 gsm · Natural uncoated",
  },
];

export const assets: BrandAsset[] = [
  {
    id: "logo",
    name: "Sunday Table logo",
    type: "Logos",
    size: "SVG · 12 KB",
  },
  {
    id: "olive",
    name: "Olive branch illustration",
    type: "Illustrations",
    size: "SVG · 8 KB",
  },
  {
    id: "palette",
    name: "Sunday Table palette",
    type: "Brand colours",
    size: "4 brand colours",
  },
  {
    id: "wordmark",
    name: "Sizzle wordmark",
    type: "Logos",
    size: "SVG · 24 KB",
  },
];

export const templateSets: TemplateSetDetails[] = templates.map((t) => {
  const stationeryType =
    t.id === "after"
      ? "drinks-menu"
      : t.id === "burger"
        ? "takeout-menu"
        : "dine-in-menu";
  t.stationeryType = stationeryType;
  t.setId = `set-${t.id}`;
  t.pages = 1;
  t.widthMm = 210;
  t.heightMm = 297;
  const sibling: Template = {
    ...t,
    id: `${t.id}-loyalty`,
    name: `${t.name} — Loyalty card`,
    stationeryType: "loyalty-card",
    type: "Loyalty card",
    section: "A LITTLE THANK YOU",
    items: [],
    sub: "Your next visit is on us.",
    widthMm: 88.9,
    heightMm: 50.8,
  };
  return {
    id: t.setId,
    key: t.id,
    name: t.name,
    description: t.tag,
    category: t.style,
    cuisine: "",
    style: t.style,
    tags: [t.style],
    status: "PUBLISHED",
    displayImageUrl: "",
    featuredTemplateId: t.id,
    templates: [t, sibling],
  };
});
// Include siblings in the independent template lookup used by existing designs.
templates.push(...templateSets.flatMap((s) => s.templates.slice(1)));
