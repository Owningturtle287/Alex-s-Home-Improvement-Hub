import type { ImageSourcePropType } from 'react-native';
import type { RoomArt } from './catalog';
import type { TaskArt } from './model';

export const brandIcon: ImageSourcePropType = require('../assets/favicon.png');

export const roomImages: Record<RoomArt, ImageSourcePropType> = {
  kitchen: require('../assets/room-kitchen.webp'),
  living: require('../assets/room-living.webp'),
  bedroom: require('../assets/room-bedroom.webp'),
  bathroom: require('../assets/room-bathroom.webp'),
  dining: require('../assets/room-dining.webp'),
  office: require('../assets/room-office.webp'),
  garage: require('../assets/room-garage.webp'),
  outdoor: require('../assets/room-outdoor.webp'),
  laundry: require('../assets/room-laundry.webp'),
  entry: require('../assets/room-entry.webp'),
  hobby: require('../assets/room-hobby.webp'),
  home: require('../assets/room-home.webp'),
};

export const taskImages: Record<TaskArt, ImageSourcePropType> = {
  paint: require('../assets/task-paint.webp'),
  tools: require('../assets/task-tools.webp'),
  plumbing: require('../assets/task-plumbing.webp'),
  lighting: require('../assets/task-lighting.webp'),
  flooring: require('../assets/task-flooring.webp'),
  storage: require('../assets/task-storage.webp'),
  garden: require('../assets/task-garden.webp'),
  shopping: require('../assets/task-shopping.webp'),
  custom: require('../assets/task-custom.webp'),
};
