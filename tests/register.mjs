import './dom-stub.mjs';
import { register } from 'node:module';
register('./ts-resolve.mjs', import.meta.url);
register('./ts-load.mjs', import.meta.url);
