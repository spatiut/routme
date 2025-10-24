import { Controller, Get, Query, BadRequestException, Logger } from '@nestjs/common';
import { PlacesService } from './places.service';

@Controller('places')
export class PlacesController {
  private readonly logger = new Logger(PlacesController.name);

  constructor(private readonly placesService: PlacesService) {}

  @Get('search')
  async searchPlaces(@Query('query') query: string) {
    this.logger.debug(`Searching places with query: ${query}`);
    
    if (!query) {
      throw new BadRequestException('Query parameter is required');
    }
    try {
      const results = await this.placesService.searchPlaces(query);
      this.logger.debug(`Found ${results.length} places`);
      return results;
    } catch (error: any) {
      this.logger.error(`Error searching places: ${error.message}`);
      throw new BadRequestException(error.message || 'Failed to search places');
    }
  }

  @Get('details')
  async getPlaceDetails(@Query('placeId') placeId: string) {
    this.logger.debug(`Getting details for place: ${placeId}`);
    
    if (!placeId) {
      throw new BadRequestException('PlaceId parameter is required');
    }
    try {
      const details = await this.placesService.getPlaceDetails(placeId);
      this.logger.debug(`Found place details for: ${placeId}`);
      return details;
    } catch (error: any) {
      this.logger.error(`Error getting place details: ${error.message}`);
      throw new BadRequestException(error.message || 'Failed to get place details');
    }
  }
}
