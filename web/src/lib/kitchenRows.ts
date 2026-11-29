import type { Urgency } from '../api'

// The food to eat comes first, from now to later; the clean-up groups follow on a row of their own.
// An urgency missing here would hide its food, which kitchenRows.test.ts guards against.
export const kitchenRows: Urgency[][] = [['Today', 'Soon', 'Later'], ['Expired', 'CheckPackage']]
