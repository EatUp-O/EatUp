import type { Strings } from './en'

const locale = 'nb-NO'
const shortDate = (date: Date) => date.toLocaleDateString(locale, { day: 'numeric', month: 'short' })

// Norwegian Bokmål. Drafted from the English text; have a native speaker review changes.
export const nb: Strings = {
  locale,
  appName: 'EatUp',
  nav: { food: 'Maten min', cook: 'Lag mat', plan: 'Ukeplan', profile: 'Profil' },

  inventory: {
    title: 'Maten min',
    heading: 'Hva har du på kjøkkenet?',
    today: (d: Date) => d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }),
    add: 'Legg til mat',
    empty: 'Ingenting her ennå. Legg inn det du har kjøpt, så minner EatUp deg på det før det blir dårlig.',
    all: 'Alle',
    markUsed: (name: string) => `Merk ${name} som spist`,
    markTossed: (name: string) => `Kast ${name}`,
    opened: 'åpnet',
    urgentBanner: (n: number) => `${n} ${n === 1 ? 'vare' : 'varer'} bør spises snart`,
    urgentNames: (names: string[]) =>
      names.length <= 3 ? names.join(', ') : `${names.slice(0, 3).join(', ')} og ${names.length - 3} til`,
    seeIdeas: 'Ideer →',
    search: 'Søk',
    searchPlaceholder: 'Søk i maten din',
    clearSearch: 'Tøm søket',
    closeSearch: 'Lukk søket',
    noResults: (query: string) => `Fant ingen mat som passer til «${query.trim()}».`,
    tonight: 'I kveld, kanskje?',
    seeRecipe: 'Se oppskriften →',
    lookSmellTaste: 'Se, lukt og smak før du spiser den.',
    checkPackage: 'Sjekk pakken først: står det best før, endre det.',
    estimated: 'Anslått dato: sjekk pakken',
  },

  urgency: {
    Expired: 'Kast :(',
    CheckPackage: 'Sjekk pakken',
    Today: 'Spis nå',
    Soon: 'Innen 2 dager',
    Later: 'Senere',
  },

  location: {
    Fridge: 'Kjøleskap',
    Freezer: 'Fryser',
    Cupboard: 'Skap',
    Counter: 'Benk',
  },

  form: {
    addTitle: 'Legg til mat',
    editTitle: 'Rediger mat',
    name: 'Hva er det?',
    namePlaceholder: 'f.eks. Egg, Avokado, Melk',
    quantity: 'Mengde',
    unit: 'Enhet',
    location: 'Hvor oppbevares det?',
    expiry: 'Best før / siste forbruksdag',
    expiryHint: 'Foreslått ut fra vanlig holdbarhet. Sjekk pakken!',
    matchesPackage: 'Stemmer med pakken',
    kindLegend: 'På pakken står det',
    kind: { UseBy: 'Siste forbruksdag', BestBefore: 'Best før' },
    kindHint: {
      UseBy: 'Ikke trygt å spise etter denne datoen.',
      BestBefore: 'Ofte god etter datoen: se, lukt og smak først.',
    },
    opened: 'Den er åpnet',
    openedOn: 'Åpnet',
    movedOnOpening: (place: string) => `Flyttet til ${place.toLowerCase()}: oppbevares der etter åpning.`,
    save: 'Lagre',
    saving: 'Lagrer…',
    delete: 'Slett',
    useSome: 'Brukt litt av den?',
    amountUsed: 'Mengde',
    markAmountUsed: 'Merk mengden som spist',
    markAllUsed: 'Merk alt som spist',
    markTossed: 'Kastet',
    units: { pcs: 'stk', can: 'boks' },
  },

  confirm: {
    eaten: 'Spist?',
    eatenAmount: (amount: number, unit: string) => `${amount} ${unit} spist?`,
    eatenAll: 'Alt spist?',
    throwOut: 'Kaste?',
    delete: 'Slette for godt?',
  },

  weeklyFeedback: {
    kind: {
      NoOmega3: () => 'Ingen omega-3-kilde denne uka.',
      LowProteinDays: (days: number) => `Lite protein på ${days} av dagene.`,
      FastFood: (meals: number) => `Hurtigmat ${meals} ganger denne uka.`,
      RedMeat: (meals: number, swap: number) => `Rødt eller bearbeidet kjøtt ${meals} ganger denne uka. Bytt gjerne ut ${swap} av dem.`,
    },
    tryFoods: (foods: string[]) => `Prøv ${new Intl.ListFormat(locale, { type: 'disjunction' }).format(foods)}.`,
    foods: {
      OilyFish: 'fet fisk',
      Walnuts: 'valnøtter',
      Flaxseed: 'linfrø',
      ChiaSeeds: 'chiafrø',
      Legumes: 'bønner og linser',
      Eggs: 'egg',
      Dairy: 'meieriprodukter',
    },
  },

  planner: {
    title: 'Planlegg uka',
    intro: 'Velg en oppskrift eller skriv hva du skal spise, og se hvordan uka ser ut.',
    week: (monday: Date, sunday: Date) => `${shortDate(monday)} – ${shortDate(sunday)}`,
    previousWeek: 'Forrige uke',
    nextWeek: 'Neste uke',
    thisWeek: 'Denne uka',
    day: (date: Date) => date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'short' }),
    slot: { Breakfast: 'Frokost', Lunch: 'Lunsj', Dinner: 'Middag' },
    add: 'Legg til',
    addTo: (slot: string, day: string) => `Legg til ${slot.toLowerCase()} ${day}`,
    recipe: 'Oppskrift',
    chooseRecipe: 'Velg en oppskrift',
    orWrite: 'Eller skriv hva du skal spise',
    freeTextPlaceholder: 'f.eks. Suppe fra i går',
    fastFood: 'Hurtigmat (takeaway, ferdigmat)',
    fastFoodTag: 'hurtigmat',
    save: 'Legg til i planen',
    saving: 'Legger til…',
    cancel: 'Avbryt',
    remove: (meal: string) => `Fjern ${meal}`,
    feedbackTitle: 'Slik ser uka ut',
    verdict: {
      empty: 'Legg inn noen måltider, så får du tilbakemelding på uka.',
      notChecked: 'Bare oppskrifter kan sjekkes. Velg en, så ser du hvordan uka ligger an.',
      partlyChecked: 'Oppskriftene ser balanserte ut så langt. Måltider du har skrevet inn selv, kan ikke sjekkes.',
      balanced: 'Ser balansert ut så langt.',
    },
  },

  scan: {
    button: 'Skann strekkode',
    reading: 'Leser strekkoden…',
    found: (product: string | null) =>
      product ? `Fant ${product}. Sjekk detaljene og legg inn datoen fra pakken.` : 'Funnet. Sjekk detaljene nedenfor.',
    noBarcode: 'Fant ingen strekkode. Prøv igjen nærmere, med strekkoden flat og skarp.',
    unknownProduct: 'Denne varen finnes ikke i Open Food Facts ennå. Fyll inn detaljene nedenfor.',
    failed: 'Kunne ikke slå opp varen. Fyll inn detaljene selv.',
    fillName: 'Skriv hva det er.',
    fillExpiry: 'Legg inn datoen fra pakken.',
  },

  cook: {
    title: 'Lag mat',
    intro: 'Oppskrifter som bruker opp det som går ut på dato de neste 2 dagene.',
    empty: 'Ingenting er i ferd med å gå ut. Bra jobba!',
    uses: 'Bruker',
    alsoNeed: 'Du trenger også',
    minutes: (m: number) => `${m} min`,
    meatFree: 'Kjøttfri',
    steps: 'Slik gjør du',
  },

  profile: {
    title: 'Profil',
    diet: 'Hvordan spiser du?',
    allergies: 'Allergier og intoleranser',
    allergiesHint: 'Oppskrifter med disse blir aldri foreslått.',
    notifications: 'Daglig påminnelse',
    notificationTime: 'Minn meg på kl.',
    timeZone: (tz: string) => `Tidssone: ${tz}`,
    saved: 'Lagret',
    language: 'Språk',
  },

  auth: {
    logInTitle: 'Logg inn',
    registerTitle: 'Opprett konto',
    welcome: 'Hold styr på maten og spis den før den blir dårlig.',
    email: 'E-post',
    password: 'Passord',
    passwordHint: 'Minst 8 tegn.',
    logIn: 'Logg inn',
    register: 'Opprett konto',
    toRegister: 'Ny her? Opprett konto',
    toLogIn: 'Har du allerede konto? Logg inn',
    or: 'eller',
    wrongPassword: 'Feil e-post eller passord. Etter 5 feil forsøk må du vente noen minutter.',
    signUpsClosed: 'Det går ikke an å opprette nye kontoer her.',
    googleEmailTaken: 'Det finnes allerede en konto med denne e-postadressen. Logg inn med passordet ditt.',
    continueAsDemo: 'Fortsett med demokontoen',
    googleFailed: 'Innlogging med Google fungerte ikke. Prøv igjen, eller bruk e-posten din.',
    retry: 'Prøv igjen',
    account: 'Konto',
    signedInAs: (email: string) => `Logget inn som ${email}`,
    logOut: 'Logg ut',
  },

  waste: {
    title: 'Maten din',
    thisMonth: (month: string) => `I ${month}`,
    used: (n: number) => (n === 1 ? '1 vare spist' : `${n} varer spist`),
    discarded: (n: number) => (n === 1 ? '1 vare kastet' : `${n} varer kastet`),
    lastMonth: (month: string, used: number, discarded: number) => `I ${month}: ${used} spist, ${discarded} kastet`,
    empty: 'Ingenting her ennå. Merk mat som spist eller kastet, så dukker måneden din opp her.',
    encouragement: {
      quietMonth: 'Ingenting registrert ennå denne måneden. Merk det du spiser eller kaster, så ser du det her.',
      nothingWasted: 'Ingenting kastet denne måneden. Strålende!',
      lessThanLastMonth: 'Mindre kastet enn forrige måned. Fortsett sånn!',
      moreUsedThanWasted: 'Du har spist mer enn du har kastet. Bra jobba!',
      keepGoing: 'Hver vare du spiser i tide teller. Fortsett!',
    },
  },

  diet: {
    Omnivore: { label: 'Altetende', hint: 'Jeg spiser alt (plantebaserte ideer kommer likevel først)' },
    Flexitarian: { label: 'Fleksitarianer', hint: 'Mest planter, kjøtt eller fisk av og til' },
    Pescatarian: { label: 'Pescetarianer', hint: 'Vegetarianer, men spiser fisk' },
    Vegetarian: { label: 'Vegetarianer', hint: 'Ikke kjøtt eller fisk' },
    Vegan: { label: 'Veganer', hint: 'Ingen animalske produkter' },
  },

  allergen: {
    Gluten: 'Gluten', Crustaceans: 'Skalldyr', Eggs: 'Egg', Fish: 'Fisk', Peanuts: 'Peanøtter',
    Soy: 'Soya', Milk: 'Melk', TreeNuts: 'Nøtter', Celery: 'Selleri', Mustard: 'Sennep',
    Sesame: 'Sesam', Sulphites: 'Sulfitt', Lupin: 'Lupin', Molluscs: 'Bløtdyr',
  },

  push: {
    pitch: 'Få beskjed før maten blir dårlig',
    pitchDetail: 'Ett varsel om dagen, bare når noe bør brukes.',
    enable: 'Slå på varsler',
    enabled: 'Varsler er på for denne enheten.',
    disable: 'Slå av',
    denied: 'Varsler er blokkert. Tillat dem for dette nettstedet i nettleserinnstillingene.',
    unsupported: 'Denne nettleseren støtter ikke varsler.',
    iosInstall: 'For å få varsler på iPhone må du først legge EatUp til på Hjem-skjermen: trykk Del, deretter «Legg til på Hjem-skjerm». Åpne så EatUp derfra.',
  },

  dev: {
    title: 'Utviklerverktøy',
    testPush: 'Send testvarsel',
    runDailyCheck: 'Kjør daglig sjekk nå',
    reset: 'Tilbakestill demodata',
    sent: (n: number) => `Sendt til ${n} enhet(er).`,
    nothingUrgent: 'Ingenting haster, så ikke noe varsel.',
    resetDone: 'Demodata er tilbakestilt.',
  },

  errors: {
    offline: 'Får ikke kontakt med EatUp-serveren. Kjører `npm run dev`?',
    requestFailed: (status: number) => `Forespørselen feilet (${status})`,
    byStatus: {
      403: 'Forespørselen ble blokkert. Last inn siden på nytt og prøv igjen.',
      404: 'Ikke funnet. Den kan ha blitt fjernet.',
      409: 'Dette ble endret et annet sted. Listen er oppdatert nå; prøv igjen om nødvendig.',
      502: 'Fikk ikke kontakt med produktdatabasen. Fyll inn opplysningene selv.',
    },
  },

  apiErrors: {
    name: 'Navn må fylles ut.',
    expiryDate: 'Datoen må fylles ut.',
    amount: 'Mengden må være større enn null.',
    barcode: 'Strekkoden må ha 8 til 14 sifre.',
    meal: 'Velg en oppskrift eller skriv hva du skal spise.',
    slot: 'Velg frokost, lunsj eller middag.',
    date: 'Dagen må være i uka du planlegger.',
    recipeKey: 'Den oppskriften finnes ikke lenger.',
    freeText: 'Skriv høyst 200 tegn.',
    email: 'Skriv inn en gyldig e-postadresse. Har du allerede konto med den? Logg inn i stedet.',
    password: 'Bruk minst 8 tegn.',
  },

  daysLeft: (days: number) => {
    if (days < -1) return `Gikk ut for ${-days} dager siden`
    if (days === -1) return 'Gikk ut i går'
    if (days === 0) return 'I dag'
    if (days === 1) return 'I morgen'
    return `Om ${days} dager`
  },

  pastBestBefore: (days: number) => (days === -1 ? 'Best før i går' : `Best før for ${-days} dager siden`),
}
