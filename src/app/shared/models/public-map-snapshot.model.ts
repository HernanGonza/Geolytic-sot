import { FeatureCollection } from 'geojson';

export interface PublicMapFilterRule {
  field: string;
  op: string;
  value: any;
}

export interface PublicMapFilters {
  combinator: 'AND' | 'OR';
  rules: PublicMapFilterRule[];
}

export interface PublicMapCreateLayer {
  nombrecapa: string;
  filters: PublicMapFilters;
}

export interface PublicMapCreateRequest {
  id_usuario: number;
  nombre: string;
  expiresInDays: number;
  capas: PublicMapCreateLayer[];
}

export interface PublicMapCreateResponse {
  status: boolean;
  token: string;
  publicUrl: string;
  expiresAt?: string;
}

export interface PublicMapGetLayer {
  nombrecapa: string;
  data: FeatureCollection;
  filters: PublicMapFilters;
}

export interface PublicMapGetResponse {
  capas: PublicMapGetLayer[];
}


