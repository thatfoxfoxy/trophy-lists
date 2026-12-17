/** The most entries a list can have; keeps posters readable and storage small. */
export const MAX_ENTRIES = 200

/** Maximum lengths of text fields, shared by the editor inputs and import validation. */
export const TEXT_LIMITS = { title: 120, subtitle: 160, author: 60, entryTitle: 120, platform: 20, slot: 3 } as const
