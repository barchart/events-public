import * as assert from '@barchart/common-js/lang/assert.js';
import * as is from '@barchart/common-js/lang/is.js';
import Scheduler from '@barchart/common-js/timing/Scheduler.js';

import EventGateway from '../gateway/EventGateway.js';

/**
 * A utility which buffers {@link Schema.Event} objects and periodically
 * transmits them to backend in batches.
 *
 * @public
 * @exported
 * @param {EventGateway}
 * @param {Function=} callback
 */
export default class EventBatcher {
	constructor(eventGateway, callback) {
		assert.argumentIsRequired(eventGateway, 'eventGateway', EventGateway, 'EventGateway');
		assert.argumentIsOptional(callback, 'callback', Function, 'Function');

		this._eventGateway = eventGateway;
		this._callback = callback;

		this._scheduler = new Scheduler();

		this._buffer = [ ];
		this._running = false;
	}

	/**
	 * Begins queue processing. Items in the buffer will begin to be transmitted
	 * to the remote service.
	 *
	 * @public
	 * @async
	 * @returns {Promise<void>}
	 */
	async start() {
		if (this._running) {
			return;
		}

		this._scheduler = new Scheduler();
		this._running = true;

		await scheduleBuffer.call(this);
	}

	/**
	 * Removes the current batch from the buffer and attempts to send it immediately.
	 *
	 * @public
	 * @async
	 * @param {boolean=} stop
	 * @returns {Promise<void>}
	 */
	async flush(stop) {
		assert.argumentIsOptional(stop, 'stop', Boolean);

		if (!this._running) {
			return;
		}

		const batch = this._buffer;
		this._buffer = [ ];

		if (stop) {
			this.stop();
		}

		await processBuffer.call(this, batch);
	}

	/**
	 * Stops the queue processing. Items in the buffer accumulate without being
	 * transmitted to the remote service.
	 *
	 * @public
	 */
	stop() {
		this._running = false;

		if (this._scheduler !== null) {
			this._scheduler.dispose();
			this._scheduler = null;
		}
	}

	/**
	 * Clears the internal buffer.
	 *
	 * @public
	 */
	clear() {
		this._buffer = [ ];
	}

	/**
	 * Adds a new event to the buffer.
	 *
	 * @public
	 * @param {Schema.Event|Callbacks.EventGenerator} event
	 */
	push(event) {
		this._buffer.push(event);
	}

	toString() {
		return '[EventBatcher]';
	}
}

async function scheduleBuffer() {
	if (!this._running) {
		return;
	}

	if (this._buffer.length !== 0) {
		const batch = this._buffer;
		this._buffer = [ ];

		await processBuffer.call(this, batch);
	}

	if (this._running) {
		scheduleNextBuffer.call(this);
	}
}

async function scheduleNextBuffer() {
	const scheduler = this._scheduler;
	let started = false;

	try {
		await scheduler.schedule(() => {
			started = true;

			return scheduleBuffer.call(this);
		}, 5000, 'scheduleBuffer');
	} catch (e) {
		if (started || !scheduler.disposed) {
			console.error('Failed to process the event buffer', e);
		}
	}
}

async function processBuffer(batch) {
	const events = [ ];

	for (const item of batch) {
		try {
			events.push(is.fn(item) ? item() : item);
		} catch (e) {
			console.error('Failed to generate an event for Barchart Usage Tracking Service', e);
		}
	}

	if (events.length === 0) {
		return;
	}

	try {
		const response = await this._eventGateway.createEvents(events);

		if (this._callback) {
			this._callback(response);
		}

		return response;
	} catch (e) {
		console.error('Failed to transmit events to Barchart Usage Tracking Service', e);

		return null;
	}
}
