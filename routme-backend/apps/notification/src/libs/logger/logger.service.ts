import { Injectable, Logger, Scope } from '@nestjs/common';
import { randomUUID } from 'crypto';

@Injectable({ scope: Scope.TRANSIENT })
export class LoggerService extends Logger {
  override context: string;
  private readonly traceId: string;

  constructor() {
    super();
    this.traceId = randomUUID();
    this.context = LoggerService.name;
  }

  private stringify(message: any): string {
    if (typeof message === 'string') return message;
    try {
      return JSON.stringify(message);
    } catch {
      return '[Unserializable Message]';
    }
  }

  private format(message: any, level: string): string {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] [${level.toUpperCase()}] [traceId=${this.traceId}] ${this.stringify(message)}`;
  }

  override log(message: any, context?: string) {
    super.log(this.format(message, 'log'), context || this.context);
  }

  override warn(message: any, context?: string) {
    super.warn(this.format(message, 'warn'), context || this.context);
  }

  override error(message: any, trace?: string, context?: string) {
    super.error(this.format(message, 'error'), trace, context || this.context);
  }

  override debug(message: any, context?: string) {
    super.debug(this.format(message, 'debug'), context || this.context);
  }

  override verbose(message: any, context?: string) {
    super.verbose(this.format(message, 'verbose'), context || this.context);
  }
}
