import z from 'zod';
import { MyTestSchema } from '../schema/myTest.schema';

export type MyTest = z.infer<typeof MyTestSchema>;
