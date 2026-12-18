import raw from './schema.json';
import type { Schema } from '../core/schema';

/** The schema snapshot generated from OpenCTI source. */
export const schema = raw as Schema;
