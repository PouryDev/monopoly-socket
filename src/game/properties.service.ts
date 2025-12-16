import { Injectable } from '@nestjs/common';

export interface Property {
  id: number;
  name: string;
  cost: number;
  rent: number;
  color: string;
}

@Injectable()
export class PropertiesService {
  private readonly PROPERTIES: Property[] = [
    { id: 1, name: 'Mediterranean Avenue', cost: 60, rent: 2, color: 'brown' },
    { id: 3, name: 'Baltic Avenue', cost: 60, rent: 4, color: 'brown' },
    { id: 6, name: 'Oriental Avenue', cost: 100, rent: 6, color: 'lightblue' },
    { id: 8, name: 'Vermont Avenue', cost: 100, rent: 6, color: 'lightblue' },
    {
      id: 9,
      name: 'Connecticut Avenue',
      cost: 120,
      rent: 8,
      color: 'lightblue',
    },
    { id: 11, name: 'St. Charles Place', cost: 140, rent: 10, color: 'pink' },
    { id: 13, name: 'States Avenue', cost: 140, rent: 10, color: 'pink' },
    { id: 14, name: 'Virginia Avenue', cost: 160, rent: 12, color: 'pink' },
    { id: 16, name: 'St. James Place', cost: 180, rent: 14, color: 'orange' },
    { id: 18, name: 'Tennessee Avenue', cost: 180, rent: 14, color: 'orange' },
    { id: 19, name: 'New York Avenue', cost: 200, rent: 16, color: 'orange' },
    { id: 21, name: 'Kentucky Avenue', cost: 220, rent: 18, color: 'red' },
    { id: 23, name: 'Indiana Avenue', cost: 220, rent: 18, color: 'red' },
    { id: 24, name: 'Illinois Avenue', cost: 240, rent: 20, color: 'red' },
    { id: 26, name: 'Atlantic Avenue', cost: 260, rent: 22, color: 'yellow' },
    { id: 27, name: 'Ventnor Avenue', cost: 260, rent: 22, color: 'yellow' },
    { id: 29, name: 'Marvin Gardens', cost: 280, rent: 24, color: 'yellow' },
    { id: 31, name: 'Pacific Avenue', cost: 300, rent: 26, color: 'green' },
    {
      id: 32,
      name: 'North Carolina Avenue',
      cost: 300,
      rent: 26,
      color: 'green',
    },
    {
      id: 34,
      name: 'Pennsylvania Avenue',
      cost: 320,
      rent: 28,
      color: 'green',
    },
    { id: 37, name: 'Park Place', cost: 350, rent: 35, color: 'blue' },
    { id: 39, name: 'Boardwalk', cost: 400, rent: 50, color: 'blue' },
  ];

  getAllProperties(): Property[] {
    return this.PROPERTIES;
  }

  getPropertyById(propertyId: number): Property | undefined {
    return this.PROPERTIES.find((p) => p.id === propertyId);
  }

  getPropertyByPosition(position: number): Property | undefined {
    return this.PROPERTIES.find((p) => p.id === position);
  }

  isValidProperty(propertyId: number): boolean {
    return this.PROPERTIES.some((p) => p.id === propertyId);
  }
}
