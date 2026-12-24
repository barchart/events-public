import metadata from '../package.json' with { type: 'json' };

import EventBatcher from './engine/EventBatcher.js';
import EventFactory from './engine/EventFactory.js';
import EventGateway from './gateway/EventGateway.js';
import ReportGateway from './gateway/ReportGateway.js';

const version = metadata.version;

export { EventBatcher, EventFactory, EventGateway, ReportGateway, version };
