import type { Allergen, DietType, ExpiryKind, FoodSuggestion, MealSlot, StorageLocation, Urgency, WeeklyFeedbackKind } from '../api'
import type { Encouragement } from '../lib/wasteStats'

const locale = 'en-GB'
const shortDate = (date: Date) => date.toLocaleDateString(locale, { day: 'numeric', month: 'short' })

// English is the source language: the other languages must have exactly the same keys (see Strings).
export const en = {
  locale,
  appName: 'EatUp',
  nav: { food: 'My food', cook: 'Cook now', plan: 'Plan', profile: 'Profile' },

  inventory: {
    title: 'My food',
    heading: "What's in the kitchen?",
    today: (d: Date) => d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }),
    add: 'Add food',
    empty: 'Nothing here yet. Add what you bought and EatUp will remind you before it goes off.',
    all: 'All',
    markUsed: (name: string) => `Mark ${name} as eaten`,
    markTossed: (name: string) => `Throw out ${name}`,
    opened: 'opened',
    urgentBanner: (n: number) => `${n} ${n === 1 ? 'thing wants' : 'things want'} eating soon`,
    urgentNames: (names: string[]) =>
      names.length <= 3 ? names.join(', ') : `${names.slice(0, 3).join(', ')} and ${names.length - 3} more`,
    seeIdeas: 'Ideas →',
    search: 'Search',
    searchPlaceholder: 'Search your food',
    clearSearch: 'Clear search',
    closeSearch: 'Close search',
    noResults: (query: string) => `No food matches “${query.trim()}”.`,
    tonight: 'Tonight, maybe?',
    seeRecipe: 'See recipe →',
    lookSmellTaste: 'Look, smell and taste before you eat it.',
    checkPackage: 'Check the package first: if it says best before, change it.',
    estimated: 'Estimated date: check the package',
  },

  urgency: {
    Expired: 'Throw away :(',
    CheckPackage: 'Check the package',
    Today: 'Eat now',
    Soon: 'Within 2 days',
    Later: 'Later',
  } satisfies Record<Urgency, string>,

  location: {
    Fridge: 'Fridge',
    Freezer: 'Freezer',
    Cupboard: 'Cupboard',
    Counter: 'Counter',
  } satisfies Record<StorageLocation, string>,

  form: {
    addTitle: 'Add food',
    editTitle: 'Edit food',
    name: 'What is it?',
    namePlaceholder: 'e.g. Eggs, Avocado, Milk',
    quantity: 'Amount',
    unit: 'Unit',
    location: 'Where is it kept?',
    expiry: 'Best before / use by',
    expiryHint: 'Suggested from typical shelf life. Check the package!',
    matchesPackage: 'Matches the package',
    kindLegend: 'The package says',
    kind: { UseBy: 'Use by', BestBefore: 'Best before' } satisfies Record<ExpiryKind, string>,
    kindHint: {
      UseBy: 'Not safe to eat after this date.',
      BestBefore: 'Often fine after this date: look, smell and taste first.',
    } satisfies Record<ExpiryKind, string>,
    opened: "It's opened",
    openedOn: 'Opened on',
    movedOnOpening: (place: string) => `Moved to ${place}: keep it there once opened.`,
    save: 'Save',
    saving: 'Saving…',
    delete: 'Delete',
    useSome: 'Used some of it?',
    amountUsed: 'Amount',
    markAmountUsed: 'Mark this much eaten',
    markAllUsed: 'Mark all of it eaten',
    markTossed: 'Thrown away',
    units: { pcs: 'pcs', can: 'can' },
  },

  confirm: {
    eaten: 'Eaten?',
    eatenAmount: (amount: number, unit: string) => `${amount} ${unit} eaten?`,
    eatenAll: 'All of it eaten?',
    throwOut: 'Throw out?',
    delete: 'Delete for good?',
  },

  weeklyFeedback: {
    kind: {
      NoOmega3: () => 'No omega-3 source this week.',
      LowProteinDays: (days: number) => `Low on protein on ${days} days.`,
      FastFood: (meals: number) => `Fast food ${meals} times this week.`,
      RedMeat: (meals: number, swap: number) => `Red or processed meat ${meals} times this week. How about swapping ${swap} of them?`,
    } satisfies Record<WeeklyFeedbackKind, (count: number, swap: number) => string>,
    tryFoods: (foods: string[]) => `Try ${new Intl.ListFormat(locale, { type: 'disjunction' }).format(foods)}.`,
    foods: {
      OilyFish: 'oily fish',
      Walnuts: 'walnuts',
      Flaxseed: 'flaxseed',
      ChiaSeeds: 'chia seeds',
      Legumes: 'beans and lentils',
      Eggs: 'eggs',
      Dairy: 'dairy',
    } satisfies Record<FoodSuggestion, string>,
  },

  planner: {
    title: 'Plan the week',
    intro: "Pick a recipe or write what you'll eat, and see how the week looks.",
    week: (monday: Date, sunday: Date) => `${shortDate(monday)} – ${shortDate(sunday)}`,
    previousWeek: 'Previous week',
    nextWeek: 'Next week',
    thisWeek: 'This week',
    day: (date: Date) => date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'short' }),
    slot: { Breakfast: 'Breakfast', Lunch: 'Lunch', Dinner: 'Dinner' } satisfies Record<MealSlot, string>,
    add: 'Add',
    addTo: (slot: string, day: string) => `Add ${slot.toLowerCase()} on ${day}`,
    recipe: 'Recipe',
    chooseRecipe: 'Choose a recipe',
    orWrite: "Or write what you'll eat",
    freeTextPlaceholder: 'e.g. Leftover soup',
    fastFood: 'Fast food (takeaway, ready meal)',
    fastFoodTag: 'fast food',
    save: 'Add to the plan',
    saving: 'Adding…',
    cancel: 'Cancel',
    remove: (meal: string) => `Remove ${meal}`,
    feedbackTitle: 'How the week looks',
    verdict: {
      empty: 'Plan some meals to get feedback on the week.',
      notChecked: 'Only recipes can be checked. Pick one to see how the week looks.',
      partlyChecked: "The recipes look balanced so far. Meals you typed in yourself can't be checked.",
      balanced: 'Looks balanced so far.',
    },
  },

  scan: {
    button: 'Scan barcode',
    reading: 'Reading barcode…',
    found: (product: string | null) =>
      product ? `Found ${product}. Check the details and add the date from the package.` : 'Found it. Check the details below.',
    noBarcode: "Couldn't see a barcode. Try again closer, with the barcode flat and sharp.",
    unknownProduct: "This product isn't in Open Food Facts yet. Fill in the details below.",
    failed: "Couldn't look up the product. Fill in the details yourself.",
    fillName: 'Please type what it is.',
    fillExpiry: 'Please add the date from the package.',
  },

  cook: {
    title: 'Cook now',
    intro: 'Recipes that use up what expires in the next 2 days.',
    empty: 'Nothing is about to expire. Nice work!',
    uses: 'Uses your',
    alsoNeed: "You'll also need",
    minutes: (m: number) => `${m} min`,
    meatFree: 'Meat-free',
    steps: 'How to make it',
  },

  profile: {
    title: 'Profile',
    diet: 'How do you eat?',
    allergies: 'Allergies & intolerances',
    allergiesHint: 'Recipes with these are never suggested.',
    notifications: 'Daily reminder',
    notificationTime: 'Remind me at',
    timeZone: (tz: string) => `Time zone: ${tz}`,
    saved: 'Saved',
    language: 'Language',
  },

  auth: {
    logInTitle: 'Log in',
    registerTitle: 'Create an account',
    welcome: 'Keep track of your food and eat it before it goes off.',
    email: 'Email',
    password: 'Password',
    passwordHint: 'At least 8 characters.',
    logIn: 'Log in',
    register: 'Create account',
    toRegister: 'New here? Create an account',
    toLogIn: 'Already have an account? Log in',
    or: 'or',
    wrongPassword: 'Wrong email or password. After 5 wrong tries, wait a few minutes.',
    signUpsClosed: "New accounts can't be created here.",
    googleEmailTaken: 'This email already has an account. Log in with its password.',
    continueAsDemo: 'Continue as the demo account',
    googleFailed: "Google sign-in didn't work. Try again, or use your email.",
    retry: 'Try again',
    account: 'Account',
    signedInAs: (email: string) => `Signed in as ${email}`,
    logOut: 'Log out',
  },

  waste: {
    title: 'Your food',
    thisMonth: (month: string) => `In ${month}`,
    used: (n: number) => (n === 1 ? '1 item eaten' : `${n} items eaten`),
    discarded: (n: number) => (n === 1 ? '1 item thrown out' : `${n} items thrown out`),
    lastMonth: (month: string, used: number, discarded: number) => `In ${month}: ${used} eaten, ${discarded} thrown out`,
    empty: 'Nothing here yet. Mark food as eaten or thrown out, and your month shows up here.',
    encouragement: {
      quietMonth: 'Nothing recorded yet this month. Mark what you eat or throw out to see it here.',
      nothingWasted: 'Nothing thrown out this month. Brilliant!',
      lessThanLastMonth: 'Less thrown out than last month. Keep it up!',
      moreUsedThanWasted: 'You ate more than you threw out. Nice work!',
      keepGoing: 'Every item you eat in time counts. Keep going!',
    } satisfies Record<Encouragement, string>,
  },

  diet: {
    Omnivore: { label: 'Omnivore', hint: 'I eat everything (plant-based ideas still come first)' },
    Flexitarian: { label: 'Flexitarian', hint: 'Mostly plants, meat or fish now and then' },
    Pescatarian: { label: 'Pescatarian', hint: 'Vegetarian plus fish' },
    Vegetarian: { label: 'Vegetarian', hint: 'No meat or fish' },
    Vegan: { label: 'Vegan', hint: 'No animal products' },
  } satisfies Record<DietType, { label: string; hint: string }>,

  allergen: {
    Gluten: 'Gluten', Crustaceans: 'Crustaceans', Eggs: 'Eggs', Fish: 'Fish', Peanuts: 'Peanuts',
    Soy: 'Soy', Milk: 'Milk', TreeNuts: 'Tree nuts', Celery: 'Celery', Mustard: 'Mustard',
    Sesame: 'Sesame', Sulphites: 'Sulphites', Lupin: 'Lupin', Molluscs: 'Molluscs',
  } satisfies Record<Allergen, string>,

  push: {
    pitch: 'Get a heads-up before food goes off',
    pitchDetail: 'One notification a day, only when something needs using.',
    enable: 'Turn on notifications',
    enabled: 'Notifications are on for this device.',
    disable: 'Turn off',
    denied: 'Notifications are blocked. Allow them for this site in your browser settings.',
    unsupported: "This browser doesn't support notifications.",
    iosInstall: 'To get notifications on iPhone, add EatUp to your home screen first: tap Share, then "Add to Home Screen". Then open EatUp from there.',
  },

  dev: {
    title: 'Developer tools',
    testPush: 'Send test notification',
    runDailyCheck: 'Run daily check now',
    reset: 'Reset demo data',
    sent: (n: number) => `Sent to ${n} device(s).`,
    nothingUrgent: 'Nothing urgent, so no notification.',
    resetDone: 'Demo data restored.',
  },

  errors: {
    offline: "Can't reach the EatUp backend. Is `npm run dev` running?",
    requestFailed: (status: number) => `Request failed (${status})`,
    /** Errors without a field, by HTTP status. */
    byStatus: {
      403: 'The request was blocked. Reload the page and try again.',
      404: 'Not found. It may have been removed.',
      409: 'This was changed somewhere else. The list is up to date now; try again if needed.',
      502: "Couldn't reach the product database. Fill in the details yourself.",
    } as Record<number, string | undefined>,
  },

  /** Validation errors from the backend, by field name. */
  apiErrors: {
    name: 'Name is required.',
    expiryDate: 'Expiry date is required.',
    amount: 'Amount must be more than zero.',
    barcode: 'Barcode must be 8 to 14 digits.',
    meal: "Choose a recipe or write what you'll eat.",
    slot: 'Choose breakfast, lunch or dinner.',
    date: "The day must be in the week you're planning.",
    recipeKey: 'That recipe is no longer available.',
    freeText: 'Write at most 200 characters.',
    email: 'Enter a valid email address. Already have an account with it? Log in instead.',
    password: 'Use at least 8 characters.',
  } as Record<string, string | undefined>,

  daysLeft: (days: number) => {
    if (days < -1) return `Expired ${-days} days ago`
    if (days === -1) return 'Expired yesterday'
    if (days === 0) return 'Today'
    if (days === 1) return 'Tomorrow'
    return `In ${days} days`
  },

  /** Label for best-before food past its date that is still worth checking; days is negative. */
  pastBestBefore: (days: number) => (days === -1 ? 'Best before yesterday' : `Best before ${-days} days ago`),
}

export type Strings = typeof en
