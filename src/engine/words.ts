export type CategoryId =
  | 'mix'
  | 'food'
  | 'places'
  | 'movies'
  | 'everyday'
  | 'animals'
  | 'holidays'
  | 'sports'
  | 'famous'
  | 'custom'

export type WordCategory = {
  id: Exclude<CategoryId, 'mix' | 'custom'>
  label: string
  words: string[]
}

export const CATEGORIES: WordCategory[] = [
  {
    id: 'food',
    label: 'Food & Drinks',
    words: [
      'Pizza',
      'Tacos',
      'Ice Cream',
      'Pancakes',
      'Popcorn',
      'Lemonade',
      'Spaghetti',
      'Burger',
      'Gas Station Sushi',
      'Hot Chocolate',
      'Airport Pretzel',
      'Nachos',
      'Smoothie',
      'Grilled Cheese',
      'Donuts',
      'Watermelon',
      'Mac and Cheese',
      'Milkshake',
      'Garlic Bread',
      'Chicken Nuggets',
      'Waffles',
      'Cupcakes',
      'French Fries',
      'Quesadilla',
      'Trail Mix',
      'Hot Dogs',
      'Birthday Cake',
      'Leftover Pizza',
      'Breakfast for Dinner',
      'Diet Starts Monday',
      'Gas Station Hot Dog',
      'Fancy Cheese Board',
      'Kids Menu',
      'Free Sample',
    ],
  },
  {
    id: 'places',
    label: 'Places & Travel',
    words: [
      'Beach',
      'Airport',
      'Library',
      'Zoo',
      'IKEA',
      'Farm',
      'Castle',
      'Campground',
      'DMV',
      'Theme Park',
      'Grocery Store',
      'Movie Theater',
      'HOA Meeting',
      'Island',
      'Lighthouse',
      'Playground',
      'Aquarium',
      'Bakery',
      'Fire Station',
      'Space Station',
      'Waterfall',
      'Subway',
      'Hotel',
      'School',
      'Park',
      'Cruise Ship',
      'Treehouse',
      'Gas Station',
      'Waiting Room',
      'Lost and Found',
      'Middle Seat',
      'Buffet Line',
      'Parking Garage',
      'Family Road Trip',
    ],
  },
  {
    id: 'movies',
    label: 'Movies & TV',
    words: [
      'Frozen',
      'Toy Story',
      'The Lion King',
      'Finding Nemo',
      'Harry Potter',
      'Star Wars',
      'Jurassic Park',
      'Home Alone',
      'The Wizard of Oz',
      'Shrek',
      'Moana',
      'Encanto',
      'Spider-Man',
      'SpongeBob',
      'Sesame Street',
      'Bluey',
      'Back to the Future',
      'The Incredibles',
      'Coco',
      'Inside Out',
      'Minions',
      'Pokemon',
      'Paddington',
      'Jumanji',
      'The Parent Trap',
      'Shark Tank',
      'The Office',
      'Planet Earth',
      'Reality TV Reunion',
      'Plot Twist',
      'Cliffhanger',
      'Binge Watch',
      'Spoiler Alert',
      'Director Commentary',
    ],
  },
  {
    id: 'everyday',
    label: 'Everyday Things',
    words: [
      'Toothbrush',
      'Umbrella',
      'Backpack',
      'Alarm Clock',
      'Remote Control',
      'Sunglasses',
      'House Keys',
      'Emotional Support Water Bottle',
      'Pillow',
      'Headphones',
      'Flashlight',
      'Reply All',
      'Group Chat',
      'Unpaid Intern',
      '3 AM Infomercial',
      'Tax Audit',
      'Midlife Crisis',
      'IKEA Assembly',
      'Coffee Mug',
      'Laundry Basket',
      'Doorbell',
      'Shopping Cart',
      'Wallet',
      'Rubber Duck',
      'Houseplant',
      'Password Reset',
      'Low Battery',
      'Autocorrect',
      'Read Receipt',
      'Calendar Invite',
      'Junk Drawer',
      'That One Allen Wrench',
      'Mystery Leftover',
      'Unread Emails',
      'Hold Music',
      'Terms and Conditions',
    ],
  },
  {
    id: 'animals',
    label: 'Animals',
    words: [
      'Penguin',
      'Dolphin',
      'Elephant',
      'Owl',
      'Kangaroo',
      'Octopus',
      'Giraffe',
      'Panda',
      'Flamingo',
      'Hedgehog',
      'Koala',
      'Shark',
      'Butterfly',
      'Turtle',
      'Wolf',
      'Eagle',
      'Frog',
      'Zebra',
      'Otter',
      'Peacock',
      'Camel',
      'Sloth',
      'Fox',
      'Whale',
      'Bee',
      'Horse',
      'Rabbit',
      'Crocodile',
      'Parrot',
      'Polar Bear',
      'Goose',
      'Raccoon',
      'Seagull',
      'Emotional Support Goose',
      'Judgmental Cat',
    ],
  },
  {
    id: 'holidays',
    label: 'Holidays & Traditions',
    words: [
      'Halloween',
      'Thanksgiving',
      'Christmas Tree',
      'Fireworks',
      'Easter Eggs',
      'Birthday Party',
      'Pumpkin Carving',
      'Trick or Treat',
      "New Year's Eve",
      'Fourth of July',
      'Hanukkah',
      'Diwali',
      "Valentine's Day",
      'April Fools',
      'Snow Day',
      'Family Reunion',
      'Sunday Dinner',
      'Graduation',
      'Wedding',
      'Costume Party',
      'Gingerbread House',
      'Parade',
      'Picnic',
      'Caroling',
      'Fruitcake',
      'Ugly Sweater',
      'Office Holiday Party',
      'New Year Resolution',
      'Regift',
      'Plus One',
      'Awkward Family Photo',
      'Kids Table',
    ],
  },
  {
    id: 'sports',
    label: 'Sports & Hobbies',
    words: [
      'Soccer',
      'Basketball',
      'Baseball',
      'Swimming',
      'Yoga',
      'Chess',
      'Fishing',
      'Hiking',
      'Dancing',
      'Painting',
      'Gardening',
      'Bowling',
      'Skateboarding',
      'Tennis',
      'Golf',
      'Photography',
      'Baking',
      'Knitting',
      'Surfing',
      'Skiing',
      'Video Games',
      'Board Games',
      'Karaoke',
      'Camping',
      'Cycling',
      'Ice Skating',
      'Bird Watching',
      'Pickleball',
      'Fantasy Football',
      'Couch 5K',
      'Participation Trophy',
      'Referee',
      'Air Guitar',
      'Speed Puzzle',
    ],
  },
  {
    id: 'famous',
    label: 'Famous People & Characters',
    words: [
      'Mickey Mouse',
      'Elsa',
      'Mario',
      'Pikachu',
      'Sherlock Holmes',
      'Darth Vader',
      'Wonder Woman',
      'Yoda',
      'Barbie',
      'Superman',
      'Buzz Lightyear',
      'Hello Kitty',
      'Sonic',
      'Batman',
      'Cinderella',
      'Peter Pan',
      'Robin Hood',
      'Albert Einstein',
      'Cleopatra',
      'Leonardo da Vinci',
      'Amelia Earhart',
      'Frida Kahlo',
      'Marie Curie',
      'Dolly Parton',
      'Guy Fieri',
      'The Rock',
      'Weird Al',
      'Mr. Rogers',
      'Bob Ross',
      'SpongeBob SquarePants',
      'Patrick Star',
      'Shrek',
      'The Lorax',
      'Mary Poppins',
    ],
  },
]

export const CATEGORY_OPTIONS: { id: CategoryId; label: string }[] = [
  { id: 'mix', label: 'Mix All' },
  ...CATEGORIES.map((category) => ({ id: category.id, label: category.label })),
  { id: 'custom', label: 'Custom Words' },
]

export type DealtWord = {
  word: string
  categoryLabel: string
}

export const MAX_CUSTOM_WORD_LENGTH = 40
export const MAX_CUSTOM_WORDS = 60
export const MAX_CUSTOM_CATEGORY_LENGTH = 32
export const DEFAULT_CUSTOM_CATEGORY_LABEL = 'Custom Words'

export function clampCustomCategoryName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').slice(0, MAX_CUSTOM_CATEGORY_LENGTH)
}

export function parseCustomWords(raw: string): string[] {
  const seen = new Set<string>()
  const words: string[] = []
  for (const part of raw.split(/[\n,]+/)) {
    const word = part.trim().replace(/\s+/g, ' ').slice(0, MAX_CUSTOM_WORD_LENGTH)
    if (!word) continue
    const key = word.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    words.push(word)
    if (words.length >= MAX_CUSTOM_WORDS) break
  }
  return words
}

export function serializeCustomWords(words: readonly string[]): string {
  return words.join(', ')
}

function uniqueWords(entries: DealtWord[]): DealtWord[] {
  const seen = new Set<string>()
  const unique: DealtWord[] = []
  for (const entry of entries) {
    const key = entry.word.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(entry)
  }
  return unique
}

export function getWordPool(
  categoryId: CategoryId,
  customWords: readonly string[],
  customCategoryName = DEFAULT_CUSTOM_CATEGORY_LABEL,
): DealtWord[] {
  if (categoryId === 'custom') {
    const categoryLabel =
      clampCustomCategoryName(customCategoryName) || DEFAULT_CUSTOM_CATEGORY_LABEL
    return uniqueWords(
      customWords.map((word) => ({ word, categoryLabel })),
    )
  }

  if (categoryId === 'mix') {
    return uniqueWords(
      CATEGORIES.flatMap((category) =>
        category.words.map((word) => ({
          word,
          categoryLabel: category.label,
        })),
      ),
    )
  }

  const category = CATEGORIES.find((item) => item.id === categoryId)
  if (!category) {
    return getWordPool('mix', customWords)
  }
  return category.words.map((word) => ({
    word,
    categoryLabel: category.label,
  }))
}

export function countBuiltInWords(): number {
  return getWordPool('mix', []).length
}

export function isCategoryId(value: string): value is CategoryId {
  return CATEGORY_OPTIONS.some((option) => option.id === value)
}
