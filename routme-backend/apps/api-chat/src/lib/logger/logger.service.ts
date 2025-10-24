import { Injectable, Logger, Scope } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';

type LogLevel = 'error' | 'warn' | 'log' | 'debug' | 'verbose';

@Injectable({ scope: Scope.TRANSIENT })
export class LoggerService extends Logger {
  override context: string;
  private readonly traceId: string;
  private readonly logLevel: LogLevel;

  constructor(private configService?: ConfigService) {
    super();
    this.traceId = randomUUID();
    this.context = LoggerService.name;
    
    // Get log level from environment, default to 'log' in production
    const env = this.configService?.get('NODE_ENV') || 'development';
    const configuredLevel = this.configService?.get('LOG_LEVEL') || 'log';
    
    this.logLevel = env === 'production' ? 'log' : (configuredLevel as LogLevel);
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

  private shouldLog(level: LogLevel): boolean {
    const levels: LogLevel[] = ['error', 'warn', 'log', 'debug', 'verbose'];
    const currentLevelIndex = levels.indexOf(this.logLevel);
    const messageLevelIndex = levels.indexOf(level);
    return messageLevelIndex <= currentLevelIndex;
  }

  override log(message: any, context?: string) {
    if (this.shouldLog('log')) {
      super.log(this.format(message, 'log'), context || this.context);
    }
  }

  override warn(message: any, context?: string) {
    if (this.shouldLog('warn')) {
      super.warn(this.format(message, 'warn'), context || this.context);
    }
  }

  override error(message: any, trace?: string, context?: string) {
    if (this.shouldLog('error')) {
      super.error(this.format(message, 'error'), trace, context || this.context);
    }
  }

  override debug(message: any, context?: string) {
    if (this.shouldLog('debug')) {
      super.debug(this.format(message, 'debug'), context || this.context);
    }
  }

  override verbose(message: any, context?: string) {
    if (this.shouldLog('verbose')) {
      super.verbose(this.format(message, 'verbose'), context || this.context);
    }
  }

  // Helper method for sensitive data logging (only in debug mode)
  debugSensitive(message: any, context?: string) {
    if (this.logLevel === 'debug' || this.logLevel === 'verbose') {
      this.debug(message, context);
    }
  }
}
