// Day or night: the two rules, apart from the page so they can be checked on their own (src/app/light.ts uses them).

export type Light = 'day' | 'night';
/** Day or night as chosen on a device; `auto` follows what the device says. */
export type LightChoice = 'auto' | Light;

/** The light there is, from what was chosen and what the device says. */
export const lightOf = (choice: LightChoice, device: Light): Light => (choice === 'auto' ? device : choice);

/** What is kept when that light is asked for: nothing of its own when it is what the device says already. */
export const choiceFor = (wanted: Light, device: Light): LightChoice => (wanted === device ? 'auto' : wanted);
