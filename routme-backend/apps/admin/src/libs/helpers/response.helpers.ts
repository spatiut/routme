export interface SuccessResponse<T> {
  success: true;
  message: string;
  data: T | null;
}

export interface ErrorResponse<E> {
  success: false;
  message: string;
  errors: E[];
}

export function successResponse<T = unknown>(message: string, data: T = null as unknown as T): SuccessResponse<T> {
  return {
    success: true,
    message,
    data,
  };
}

export function errorResponse<E = unknown>(message: string, errors: E[] = []): ErrorResponse<E> {
  return {
    success: false,
    message,
    errors,
  };
}