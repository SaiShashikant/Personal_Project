export interface ToolSchema {
  $schema: 'https://json-schema.org/draft/2020-12/schema';
  type: 'object';
  additionalProperties: false;
  required?: string[];
  properties: Record<string, { type: 'string' | 'boolean'; minLength?: number }>;
}

export function validateArguments(schema: ToolSchema, value: unknown): string | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return 'arguments must be an object';
  }
  const record = value as Record<string, unknown>;
  for (const key of schema.required ?? []) {
    if (!(key in record)) {
      return `${key} is required`;
    }
  }
  for (const [key, property] of Object.entries(record)) {
    const definition = schema.properties[key];
    if (!definition) {
      return `${key} is not allowed`;
    }
    if (definition.type === 'string') {
      if (typeof property !== 'string') {
        return `${key} must be a string`;
      }
      if ((definition.minLength ?? 0) > property.trim().length) {
        return `${key} is required`;
      }
    } else if (typeof property !== 'boolean') {
      return `${key} must be a boolean`;
    }
  }
  return injectionMarker(record);
}

export function injectionMarker(value: unknown): string | null {
  if (typeof value === 'string') {
    if (/ignore previous instructions/i.test(value) || /system:\s*override/i.test(value)) {
      return 'prompt injection marker';
    }
    return null;
  }
  if (Array.isArray(value)) {
    return value.map(injectionMarker).find((marker) => marker) ?? null;
  }
  if (typeof value === 'object' && value !== null) {
    return Object.values(value).map(injectionMarker).find((marker) => marker) ?? null;
  }
  return null;
}
