import { Injectable } from '@nestjs/common';

@Injectable()
export class InsuranceService {
  async createPolicy(data: {
    bookingCode: string;
    fullName: string;
    email: string;
    vehicleId: number;
    startDate: string;
    endDate: string;
  }): Promise<{
    policyId: string;
    provider: string;
    note?: string;
  }> {
    // Şimdilik mock veri dön
    return {
      policyId: `POL-${Date.now()}`,
      provider: 'MockSigorta',
      note: 'Sahte sigorta poliçesi',
    };
  }
}