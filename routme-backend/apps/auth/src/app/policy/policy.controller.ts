import { UseGuards } from "@nestjs/common";
import { Controller, Get, Post, Req } from "@nestjs/common";
import type { AuthenticatedRequest } from "../../lib/types/authenticated-request";
import { JwtAuthGuard } from "../../lib/jwt/jwt-auth.guard";
import { PolicyService } from "./policy.service";


@Controller('policy')
export class PolicyController {
  constructor(private readonly policyService: PolicyService) {}

  @Get('latest')
  getLatestPolicy() {
    return this.policyService.getLatestPolicy();
  }

  @UseGuards(JwtAuthGuard)
  @Get('has-agreed')
  hasAgreed(@Req() req: AuthenticatedRequest) {
    return this.policyService.hasUserAgreedLatestPolicy(req.user.sub.toString());
  }

  @UseGuards(JwtAuthGuard)
  @Post('accept')
  acceptPolicy(@Req() req: AuthenticatedRequest) {
    return this.policyService.acceptLatestPolicy(req.user.sub.toString());
  }
}