import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class PlacesService {
  private readonly logger = new Logger(PlacesService.name);
  private readonly apiKey: string;
  private readonly baseUrl = 'https://maps.googleapis.com/maps/api/place';

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('GOOGLE_MAPS_API_KEY') || '';
    this.logger.log(`API Key loaded: ${this.apiKey ? 'Yes' : 'No'}`);
  }

  async searchPlaces(query: string) {
    this.logger.debug(`Searching places with query: ${query}`);
    this.logger.debug(`Using API Key: ${this.apiKey.substring(0, 5)}...`);

    if (!this.apiKey) {
      this.logger.warn('Google Maps API key is missing');
      return [];
    }

    try {
      const url = `${this.baseUrl}/autocomplete/json`;
      const params = new URLSearchParams({
        input: query,
        key: this.apiKey,
        language: 'tr',
        components: 'country:tr',
      });

      this.logger.debug(`Making request to: ${url}`);
      this.logger.debug(`With params: ${params.toString()}`);

      const response = await axios.get(url, { params });

      if (!response.data || response.data.status !== 'OK') {
        this.logger.error(`Google Places API error: ${response.data?.error_message || 'Unknown error'}`);
        return [];
      }

      const predictions = response.data.predictions || [];

      const detailedResults = await Promise.all(
        predictions.map(async (prediction: any) => {
          const placeId = prediction.place_id;
          const details = await this.getPlaceDetails(placeId);
          if (!details) return null;

          return {
            placeId: details.placeId,
            formattedAddress: details.formattedAddress,
            location: details.location,
            addressComponents: details.addressComponents,
          };
        }),
      );

      const filtered = detailedResults.filter(Boolean);
      this.logger.debug(`Returning ${filtered.length} enriched places`);
      return filtered;
    } catch (error: any) {
      this.logger.error(`Error searching places: ${error.message}`);
      if (error.response) {
        this.logger.error(`Response data: ${JSON.stringify(error.response.data)}`);
      }
      return [];
    }
  }

  async getPlaceDetails(placeId: string) {
    this.logger.debug(`Getting details for place: ${placeId}`);
    this.logger.debug(`Using API Key: ${this.apiKey.substring(0, 5)}...`);

    try {
      const url = `${this.baseUrl}/details/json`;
      const params = {
        place_id: placeId,
        key: this.apiKey,
        language: 'tr',
      };

      this.logger.debug(`Making request to: ${url}`);
      this.logger.debug(`With params: ${JSON.stringify(params)}`);

      const response = await axios.get(url, { params });

      this.logger.debug(`Response status: ${response.data?.status}`);

      if (!response.data || response.data.status !== 'OK') {
        this.logger.error(`Google Places API error: ${response.data?.error_message || 'Unknown error'}`);
        return null;
      }

      const result = response.data.result;
      if (!result) return null;

      const details = {
        placeId: result.place_id,
        formattedAddress: result.formatted_address,
        location: {
          lat: result.geometry?.location?.lat,
          lng: result.geometry?.location?.lng,
        },
        addressComponents: (result.address_components || []).map((component: any) => ({
          longName: component.long_name,
          types: component.types,
        })),
      };

      this.logger.debug(`Returning details: ${details.placeId} - ${details.formattedAddress}`);
      return details;
    } catch (error: any) {
      this.logger.error(`Error fetching place details: ${error.message}`);
      if (error.response) {
        this.logger.error(`Response data: ${JSON.stringify(error.response.data)}`);
      }
      return null;
    }
  }
}
