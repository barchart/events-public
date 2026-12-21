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
	#eventGateway;
	#callback;

	#scheduler;

	#buffer;
	#running;

	constructor(eventGateway, callback) {
		assert.argumentIsRequired(eventGateway, 'eventGateway', EventGateway, 'EventGateway');
		assert.argumentIsOptional(callback, 'callback', Function, 'Function');

		this.#eventGateway = eventGateway;
		this.#callback = callback;

		this.#scheduler = new Scheduler();

		this.#buffer = [ ];
		this.#running = false;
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
		if (this.#running) {
			return;
		}

		this.#scheduler = new Scheduler();
		this.#running = true;

		await this.#scheduleBuffer();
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

		if (!this.#running) {
			return;
		}

		const batch = this.#buffer;
		this.#buffer = [ ];

		if (stop) {
			this.stop();
		}

		await this.#processBuffer(batch);
	}

	/**
	 * Stops the queue processing. Items in the buffer accumulate without being
	 * transmitted to the remote service.
	 *
	 * @public
	 */
	stop() {
		this.#running = false;

		if (this.#scheduler !== null) {
			this.#scheduler.dispose();
			this.#scheduler = null;
		}
	}

	/**
	 * Clears the internal buffer.
	 *
	 * @public
	 */
	clear() {
		this.#buffer = [ ];
	}

	/**
	 * Adds a new event to the buffer.
	 *
	 * @public
	 * @param {Schema.Event|Callbacks.EventGenerator} event
	 */
	push(event) {
		this.#buffer.push(event);
	}

	toString() {
		return '[EventBatcher]';
	}

	async #scheduleBuffer() {
		if (!this.#running) {
			return;
		}

		if (this.#buffer.length !== 0) {
			const batch = this.#buffer;
			this.#buffer = [ ];

			await this.#processBuffer(batch);
		}

		if (this.#running) {
			this.#scheduleNextBuffer();
		}
	}

	async #scheduleNextBuffer() {
		const scheduler = this.#scheduler;
		let started = false;

		try {
			await scheduler.schedule(() => {
				started = true;

				return this.#scheduleBuffer();
			}, 5000, 'scheduleBuffer');
		} catch (e) {
			if (started || !scheduler.disposed) {
				console.error('Failed to process the event buffer', e);
			}
		}
	}

	async #processBuffer(batch) {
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
			const response = await this.#eventGateway.createEvents(events);

			if (this.#callback) {
				this.#callback(response);
			}

			return response;
		} catch (e) {
			console.error('Failed to transmit events to Barchart Usage Tracking Service', e);

			return null;
		}
	}
}
