export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
  meta?: PageMeta;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiFailure {
  success: false;
  message: string;
  code: string;
  errors: FieldError[];
  requestId: string;
}

export interface HealthStatus {
  status: 'ok';
  database?: 'up';
}
export * from './auth';
