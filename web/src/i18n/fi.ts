import type { Strings } from './en'

const locale = 'fi-FI'
const shortDate = (date: Date) => date.toLocaleDateString(locale, { day: 'numeric', month: 'numeric' })

// Every Finnish month name ends in "kuu", so "in <month>" is always "<Month>ssa" (marraskuu → Marraskuussa).
const inMonth = (month: string) => `${month.charAt(0).toUpperCase()}${month.slice(1)}ssa`

// Finnish. Drafted from the English text; have a native speaker review changes.
export const fi: Strings = {
  locale,
  appName: 'EatUp',
  nav: { food: 'Ruokani', cook: 'Kokkaa nyt', plan: 'Viikko', profile: 'Profiili' },

  inventory: {
    title: 'Ruokani',
    heading: 'Mitä keittiöstä löytyy?',
    today: (d: Date) => d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }),
    add: 'Lisää ruokaa',
    empty: 'Täällä ei ole vielä mitään. Lisää ostamasi ruoat, niin EatUp muistuttaa sinua ennen kuin ne pilaantuvat.',
    all: 'Kaikki',
    markUsed: (name: string) => `Merkitse syödyksi: ${name}`,
    markTossed: (name: string) => `Heitä pois: ${name}`,
    opened: 'avattu',
    urgentBanner: (n: number) => (n === 1 ? '1 tuote pitäisi syödä pian' : `${n} tuotetta pitäisi syödä pian`),
    urgentNames: (names: string[]) =>
      names.length <= 3 ? names.join(', ') : `${names.slice(0, 3).join(', ')} ja ${names.length - 3} muuta`,
    seeIdeas: 'Ideoita →',
    search: 'Hae',
    searchPlaceholder: 'Hae ruokiasi',
    clearSearch: 'Tyhjennä haku',
    closeSearch: 'Sulje haku',
    noResults: (query: string) => `Haulla ”${query.trim()}” ei löytynyt ruokaa.`,
    tonight: 'Ehkä tänä iltana?',
    seeRecipe: 'Katso resepti →',
    lookSmellTaste: 'Katso, haista ja maista ennen kuin syöt.',
    checkPackage: 'Tarkista pakkaus ensin: jos siinä lukee parasta ennen, muuta se.',
    estimated: 'Arvioitu päiväys: tarkista pakkaus',
  },

  urgency: {
    Expired: 'Heitä pois :(',
    CheckPackage: 'Tarkista pakkaus',
    Today: 'Syö nyt',
    Soon: '2 päivän sisällä',
    Later: 'Myöhemmin',
  },

  location: {
    Fridge: 'Jääkaappi',
    Freezer: 'Pakastin',
    Cupboard: 'Kaappi',
    Counter: 'Työtaso',
  },

  form: {
    addTitle: 'Lisää ruokaa',
    editTitle: 'Muokkaa ruokaa',
    name: 'Mikä se on?',
    namePlaceholder: 'esim. Kananmunat, Avokado, Maito',
    quantity: 'Määrä',
    unit: 'Yksikkö',
    location: 'Missä sitä säilytetään?',
    expiry: 'Parasta ennen / viimeinen käyttöpäivä',
    expiryHint: 'Ehdotettu tavallisen säilyvyyden mukaan. Tarkista pakkaus!',
    matchesPackage: 'Sama kuin pakkauksessa',
    kindLegend: 'Pakkauksessa lukee',
    kind: { UseBy: 'Viimeinen käyttöpäivä', BestBefore: 'Parasta ennen' },
    kindHint: {
      UseBy: 'Ei turvallista syödä päiväyksen jälkeen.',
      BestBefore: 'Usein hyvää päiväyksen jälkeenkin: katso, haista ja maista ensin.',
    },
    opened: 'Se on avattu',
    openedOn: 'Avattu',
    movedOnOpening: (place: string) => `Siirretty: ${place}. Säilytä siellä avaamisen jälkeen.`,
    save: 'Tallenna',
    saving: 'Tallennetaan…',
    delete: 'Poista',
    useSome: 'Käytitkö osan?',
    amountUsed: 'Määrä',
    markAmountUsed: 'Merkitse tämä määrä syödyksi',
    markAllUsed: 'Merkitse kaikki syödyksi',
    markTossed: 'Heitetty pois',
    units: { pcs: 'kpl', can: 'purkkia' },
  },

  confirm: {
    eaten: 'Syöty?',
    eatenAmount: (amount: number, unit: string) => `${amount} ${unit} syöty?`,
    eatenAll: 'Kaikki syöty?',
    throwOut: 'Heitetäänkö pois?',
    delete: 'Poistetaanko lopullisesti?',
  },

  weeklyFeedback: {
    kind: {
      NoOmega3: () => 'Tällä viikolla ei ole omega-3-lähdettä.',
      LowProteinDays: (days: number) => `Vähän proteiinia ${days} päivänä.`,
      FastFood: (meals: number) => `Pikaruokaa ${meals} kertaa tällä viikolla.`,
      RedMeat: (meals: number, swap: number) => `Punaista lihaa tai lihavalmisteita ${meals} kertaa tällä viikolla. Vaihtaisitko niistä ${swap}?`,
    },
    tryFoods: (foods: string[]) => `Kokeile ${new Intl.ListFormat(locale, { type: 'disjunction' }).format(foods)}.`,
    foods: {
      OilyFish: 'rasvaista kalaa',
      Walnuts: 'saksanpähkinöitä',
      Flaxseed: 'pellavansiemeniä',
      ChiaSeeds: 'chiansiemeniä',
      Legumes: 'papuja ja linssejä',
      Eggs: 'kananmunia',
      Dairy: 'maitotuotteita',
    },
  },

  planner: {
    title: 'Suunnittele viikko',
    intro: 'Valitse resepti tai kirjoita, mitä aiot syödä, ja katso, miltä viikko näyttää.',
    week: (monday: Date, sunday: Date) => `${shortDate(monday)}–${shortDate(sunday)}`,
    previousWeek: 'Edellinen viikko',
    nextWeek: 'Seuraava viikko',
    thisWeek: 'Tämä viikko',
    // With a numeric month the locale gives the essive "maanantaina"; a heading needs the plain weekday.
    day: (date: Date) => `${date.toLocaleDateString(locale, { weekday: 'long' })} ${shortDate(date)}`,
    slot: { Breakfast: 'Aamupala', Lunch: 'Lounas', Dinner: 'Päivällinen' },
    add: 'Lisää',
    addTo: (slot: string, day: string) => `Lisää ${slot.toLowerCase()}: ${day}`,
    recipe: 'Resepti',
    chooseRecipe: 'Valitse resepti',
    orWrite: 'Tai kirjoita, mitä aiot syödä',
    freeTextPlaceholder: 'esim. Keiton loput',
    fastFood: 'Pikaruoka (nouto- tai valmisruoka)',
    fastFoodTag: 'pikaruoka',
    save: 'Lisää suunnitelmaan',
    saving: 'Lisätään…',
    cancel: 'Peruuta',
    remove: (meal: string) => `Poista ${meal}`,
    feedbackTitle: 'Miltä viikko näyttää',
    verdict: {
      empty: 'Suunnittele muutama ateria, niin saat palautetta viikosta.',
      notChecked: 'Vain reseptit voi tarkistaa. Valitse resepti, niin näet, miltä viikko näyttää.',
      partlyChecked: 'Reseptit näyttävät toistaiseksi tasapainoisilta. Itse kirjoittamiasi aterioita ei voi tarkistaa.',
      balanced: 'Näyttää toistaiseksi tasapainoiselta.',
    },
  },

  scan: {
    button: 'Skannaa viivakoodi',
    reading: 'Luetaan viivakoodia…',
    found: (product: string | null) =>
      product ? `Löytyi: ${product}. Tarkista tiedot ja lisää päiväys pakkauksesta.` : 'Löytyi. Tarkista tiedot alta.',
    noBarcode: 'Viivakoodia ei näkynyt. Yritä uudelleen lähempää niin, että viivakoodi on suorassa ja tarkka.',
    unknownProduct: 'Tätä tuotetta ei vielä ole Open Food Factsissa. Täytä tiedot alle.',
    failed: 'Tuotetta ei voitu hakea. Täytä tiedot itse.',
    fillName: 'Kirjoita, mikä se on.',
    fillExpiry: 'Lisää päiväys pakkauksesta.',
  },

  cook: {
    title: 'Kokkaa nyt',
    intro: 'Reseptejä, joilla käytät seuraavan 2 päivän aikana vanhenevat ruoat.',
    empty: 'Mikään ei ole vanhenemassa. Hyvää työtä!',
    uses: 'Käyttää',
    alsoNeed: 'Tarvitset myös',
    minutes: (m: number) => `${m} min`,
    meatFree: 'Lihaton',
    steps: 'Valmistus',
  },

  profile: {
    title: 'Profiili',
    diet: 'Miten syöt?',
    allergies: 'Allergiat ja intoleranssit',
    allergiesHint: 'Näitä sisältäviä reseptejä ei koskaan ehdoteta.',
    notifications: 'Päivittäinen muistutus',
    notificationTime: 'Muistuta minua klo',
    timeZone: (tz: string) => `Aikavyöhyke: ${tz}`,
    saved: 'Tallennettu',
    language: 'Kieli',
  },

  auth: {
    logInTitle: 'Kirjaudu sisään',
    registerTitle: 'Luo tili',
    welcome: 'Pidä kirjaa ruoistasi ja syö ne ennen kuin ne pilaantuvat.',
    email: 'Sähköposti',
    password: 'Salasana',
    passwordHint: 'Vähintään 8 merkkiä.',
    logIn: 'Kirjaudu',
    register: 'Luo tili',
    toRegister: 'Ei vielä tiliä? Luo tili',
    toLogIn: 'Onko sinulla jo tili? Kirjaudu sisään',
    or: 'tai',
    wrongPassword: 'Väärä sähköposti tai salasana. Viiden väärän yrityksen jälkeen joudut odottamaan muutaman minuutin.',
    signUpsClosed: 'Uusia tilejä ei voi luoda täällä.',
    googleEmailTaken: 'Tällä sähköpostiosoitteella on jo tili. Kirjaudu sisään tilin salasanalla.',
    continueAsDemo: 'Jatka demotilillä',
    googleFailed: 'Kirjautuminen Googlella ei onnistunut. Yritä uudelleen tai kirjaudu sähköpostilla.',
    retry: 'Yritä uudelleen',
    account: 'Tili',
    signedInAs: (email: string) => `Kirjautuneena: ${email}`,
    logOut: 'Kirjaudu ulos',
  },

  waste: {
    title: 'Ruokasi',
    thisMonth: (month: string) => inMonth(month),
    used: (n: number) => (n === 1 ? '1 tuote syöty' : `${n} tuotetta syöty`),
    discarded: (n: number) => (n === 1 ? '1 tuote heitetty pois' : `${n} tuotetta heitetty pois`),
    lastMonth: (month: string, used: number, discarded: number) => `${inMonth(month)}: ${used} syöty, ${discarded} heitetty pois`,
    empty: 'Täällä ei ole vielä mitään. Merkitse ruoka syödyksi tai poisheitetyksi, niin kuukautesi näkyy täällä.',
    encouragement: {
      quietMonth: 'Tässä kuussa ei ole vielä merkintöjä. Merkitse, mitä syöt tai heität pois, niin näet sen täällä.',
      nothingWasted: 'Tässä kuussa ei ole heitetty mitään pois. Loistavaa!',
      lessThanLastMonth: 'Vähemmän hävikkiä kuin viime kuussa. Jatka samaan malliin!',
      moreUsedThanWasted: 'Olet syönyt enemmän kuin heittänyt pois. Hienoa!',
      keepGoing: 'Jokainen ajoissa syöty tuote on tärkeä. Jatka samaan malliin!',
    },
  },

  diet: {
    Omnivore: { label: 'Sekasyöjä', hint: 'Syön kaikkea (kasvisideat tulevat silti ensin)' },
    Flexitarian: { label: 'Fleksaaja', hint: 'Enimmäkseen kasviksia, lihaa tai kalaa silloin tällöin' },
    Pescatarian: { label: 'Pescovegetaristi', hint: 'Kasvissyöjä, joka syö kalaa' },
    Vegetarian: { label: 'Kasvissyöjä', hint: 'Ei lihaa eikä kalaa' },
    Vegan: { label: 'Vegaani', hint: 'Ei eläinperäisiä tuotteita' },
  },

  allergen: {
    Gluten: 'Gluteeni', Crustaceans: 'Äyriäiset', Eggs: 'Kananmuna', Fish: 'Kala', Peanuts: 'Maapähkinä',
    Soy: 'Soija', Milk: 'Maito', TreeNuts: 'Pähkinät', Celery: 'Selleri', Mustard: 'Sinappi',
    Sesame: 'Seesami', Sulphites: 'Sulfiitit', Lupin: 'Lupiini', Molluscs: 'Nilviäiset',
  },

  push: {
    pitch: 'Saat ilmoituksen ennen kuin ruoka pilaantuu',
    pitchDetail: 'Yksi ilmoitus päivässä, vain kun jotain pitää käyttää.',
    enable: 'Ota ilmoitukset käyttöön',
    enabled: 'Ilmoitukset ovat käytössä tällä laitteella.',
    disable: 'Poista käytöstä',
    denied: 'Ilmoitukset on estetty. Salli ne tälle sivustolle selaimen asetuksista.',
    unsupported: 'Tämä selain ei tue ilmoituksia.',
    iosInstall: 'Jotta saat ilmoituksia iPhonella, lisää EatUp ensin Koti-valikkoon: napauta Jaa ja sitten ”Lisää Koti-valikkoon”. Avaa EatUp sen jälkeen sieltä.',
  },

  dev: {
    title: 'Kehittäjätyökalut',
    testPush: 'Lähetä testi-ilmoitus',
    runDailyCheck: 'Suorita päivittäinen tarkistus nyt',
    reset: 'Palauta esimerkkidata',
    sent: (n: number) => `Lähetetty ${n} laitteelle.`,
    nothingUrgent: 'Ei mitään kiireellistä, joten ilmoitusta ei lähetetty.',
    resetDone: 'Esimerkkidata palautettu.',
  },

  errors: {
    offline: 'EatUp-palvelimeen ei saada yhteyttä. Onko `npm run dev` käynnissä?',
    requestFailed: (status: number) => `Pyyntö epäonnistui (${status})`,
    byStatus: {
      403: 'Pyyntö estettiin. Lataa sivu uudelleen ja yritä uudestaan.',
      404: 'Ei löytynyt. Se on ehkä poistettu.',
      409: 'Tätä muutettiin toisaalla. Lista on nyt ajan tasalla; yritä tarvittaessa uudelleen.',
      502: 'Tuotetietokantaan ei saatu yhteyttä. Täytä tiedot itse.',
    },
  },

  apiErrors: {
    name: 'Nimi on pakollinen.',
    expiryDate: 'Päiväys on pakollinen.',
    amount: 'Määrän on oltava suurempi kuin nolla.',
    barcode: 'Viivakoodissa on oltava 8–14 numeroa.',
    meal: 'Valitse resepti tai kirjoita, mitä aiot syödä.',
    slot: 'Valitse aamupala, lounas tai päivällinen.',
    date: 'Päivän on oltava valitulla viikolla.',
    recipeKey: 'Tätä reseptiä ei enää löydy.',
    freeText: 'Kirjoita enintään 200 merkkiä.',
    email: 'Anna kelvollinen sähköpostiosoite. Jos osoitteella on jo tili, kirjaudu sisään.',
    password: 'Käytä vähintään 8 merkkiä.',
  },

  daysLeft: (days: number) => {
    if (days < -1) return `Vanheni ${-days} päivää sitten`
    if (days === -1) return 'Vanheni eilen'
    if (days === 0) return 'Tänään'
    if (days === 1) return 'Huomenna'
    return `${days} päivän päästä`
  },

  pastBestBefore: (days: number) => (days === -1 ? 'Parasta ennen eilen' : `Parasta ennen ${-days} päivää sitten`),
}
