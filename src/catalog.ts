import type { Kind, Repeat, TaskArt } from './model';

export type RoomArt = 'kitchen' | 'living' | 'bedroom' | 'bathroom' | 'dining' | 'office' | 'garage' | 'outdoor' | 'laundry' | 'entry' | 'hobby' | 'home';

export const roomGroups = [
  { name: 'Living spaces', types: {
    'Kitchen': 'kitchen', 'Living room': 'living', 'Family room': 'living', 'Dining room': 'dining',
    'Breakfast nook': 'dining', 'Bedroom': 'bedroom', 'Primary bedroom': 'bedroom', 'Guest bedroom': 'bedroom',
    'Kids’ room': 'bedroom', 'Nursery': 'bedroom', 'Bathroom': 'bathroom', 'Primary bathroom': 'bathroom',
    'Guest bathroom': 'bathroom', 'Powder room': 'bathroom', 'Home office': 'office', 'Sunroom': 'living',
  } },
  { name: 'Work and storage', types: {
    'Laundry room': 'laundry', 'Pantry': 'kitchen', 'Mudroom': 'entry', 'Entryway': 'entry',
    'Hallway': 'entry', 'Staircase': 'entry', 'Walk-in closet': 'bedroom', 'Storage room': 'garage',
    'Garage': 'garage', 'Workshop': 'garage', 'Utility room': 'laundry', 'Basement': 'hobby',
    'Attic': 'home', 'Loft': 'living',
  } },
  { name: 'Hobbies and entertaining', types: {
    'Playroom': 'hobby', 'Craft room': 'hobby', 'Home gym': 'hobby', 'Media room': 'living',
    'Library': 'office', 'Music room': 'hobby', 'Guest suite': 'bedroom',
  } },
  { name: 'Outside', types: {
    'Front porch': 'outdoor', 'Patio': 'outdoor', 'Deck': 'outdoor', 'Balcony': 'outdoor',
    'Backyard': 'outdoor', 'Front yard': 'outdoor', 'Garden': 'outdoor', 'Shed': 'garage',
    'Driveway': 'home', 'Exterior': 'home',
  } },
] as const;

export const roomTypes = Object.assign({}, ...roomGroups.map(group => group.types)) as Record<string, RoomArt>;
export const roomArt = (type: string): RoomArt => Object.hasOwn(roomTypes, type) ? roomTypes[type]! : 'home';

export const kindNames: Record<Kind, string> = { task: 'Tasks', purchase: 'Shopping', custom: 'Custom' };
export const repeatNames: Record<Repeat, string> = {
  never: 'Doesn’t repeat', daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly',
};

export const taskGroups: { label: string; art: TaskArt; names: string[] }[] = [
  {label: 'Paint & finish', art: 'paint', names: ['Paint the walls', 'Paint the ceiling', 'Repaint trim', 'Refinish cabinets', 'Touch up paint', 'Remove wallpaper', 'Patch drywall', 'Caulk gaps', 'Stain wood']},
  {label: 'Repairs & hardware', art: 'tools', names: ['Install shelves', 'Replace cabinet hardware', 'Fix a squeaky door', 'Hang a mirror', 'Mount a TV', 'Replace weatherstripping', 'Install curtain rods', 'Fix a loose railing', 'Replace door handles', 'Test smoke alarms']},
  {label: 'Plumbing', art: 'plumbing', names: ['Replace the faucet', 'Fix a leaky tap', 'Replace the showerhead', 'Recaulk the tub', 'Unclog the drain', 'Replace the toilet seat', 'Check for leaks']},
  {label: 'Lighting & comfort', art: 'lighting', names: ['Replace light bulbs', 'Install a light fixture', 'Add under-cabinet lighting', 'Install a ceiling fan', 'Replace the HVAC filter', 'Install window coverings']},
  {label: 'Flooring & tile', art: 'flooring', names: ['Install flooring', 'Repair damaged flooring', 'Install a backsplash', 'Regrout tile', 'Clean tile grout', 'Replace baseboards', 'Seal tile or stone']},
  {label: 'Storage & organization', art: 'storage', names: ['Declutter the room', 'Organize the closet', 'Add drawer organizers', 'Install garage storage', 'Set up a workbench', 'Organize the pantry', 'Label storage bins']},
  {label: 'Outdoor upkeep', art: 'garden', names: ['Power wash the patio', 'Clean the gutters', 'Stain the deck', 'Repair the fence', 'Plant a garden', 'Trim shrubs', 'Mulch garden beds', 'Seal the driveway', 'Clean outdoor furniture']},
];

export const purchaseSuggestions = ['Paint & primer', 'Rollers & brushes', 'Sandpaper', 'Cabinet handles', 'Light bulbs', 'Light fixture', 'Faucet', 'Caulk', 'Tile & grout', 'Storage bins', 'Shelving', 'Plants & soil', 'Safety gear', 'Hardware'];
