import * as assert from '@barchart/common-js/lang/assert.js';
import * as is from '@barchart/common-js/lang/is.js';
import Timestamp from '@barchart/common-js/lang/Timestamp.js';

import CustomerType from '@barchart/events-api-common/data/CustomerType.js';
import EventType from '@barchart/events-api-common/data/EventType.js';
import ProductType from '@barchart/events-api-common/data/ProductType.js';

/**
 * A utility for simplifying the construction of event.
 *
 * @public
 * @exported
 * @param {CustomerType} customer
 * @param {ProductType} product
 * @param {String} version
 */
export default class EventFactory {
	#customer;
	#product;
	#version;

	#contextCache;

	constructor(customer, product, version) {
		assert.argumentIsRequired(customer, 'customer', CustomerType, 'CustomerType');
		assert.argumentIsRequired(product, 'product', ProductType, 'ProductType');
		assert.argumentIsRequired(version, 'version', String, 'String');

		this.#customer = customer;
		this.#product = product;
		this.#version = version;

		this.#contextCache = new Map();
	}

	/**
	 * Sets a context key (and value) to an internal cache for future use by
	 * when building a new {@link Schema.Event}.
	 *
	 * @public
	 * @param {String} key
	 * @param {String} value
	 */
	setContext(key, value) {
		assert.argumentIsRequired(key, 'key', String);
		assert.argumentIsRequired(value, 'value', String);

		this.#contextCache.set(key, value);
	}

	/**
	 * Removes a context key (and value) from an internal cache.
	 *
	 * @public
	 * @param {String} key
	 */
	clearContext(key) {
		assert.argumentIsRequired(key, 'key', String);

		this.#contextCache.delete(key);
	}

	/**
	 * Clears the entire internal cache of context keys (and values).
	 *
	 * @public
	 */
	resetContext() {
		this.#contextCache = new Map();
	}

	/**
	 * Creates a new {@link Schema.Event} object, using the factory's customer and product.
	 *
	 * @public
	 * @param {EventType} type
	 * @param {Array|Object} context
	 * @returns {Schema.Event}
	 */
	build(type, context) {
		assert.argumentIsRequired(type, 'type', EventType, 'EventType');

		let c;

		if (is.array(context)) {
			assert.argumentIsArray(context, 'context');

			c = this.#contextFromArray(type, context);
		} else {
			assert.argumentIsRequired(context, 'context', Object);

			c = this.#contextFromObject(type, context);
		}

		return {
			customer: this.#customer,
			product: this.#product,
			version: this.#version,
			type: type,
			timestamp: Timestamp.now().timestamp,
			context: c
		};
	}

	/**
	 * Configures a new event factory, which will build events for a specific customer and product.
	 *
	 * @public
	 * @param {CustomerType} customer
	 * @param {ProductType} product
	 * @param {String} version
	 * @returns {EventFactory}
	 */
	static for(customer, product, version) {
		return new EventFactory(customer, product, version);
	}

	toString() {
		return '[EventFactory]';
	}

	#contextFromArray(type, context) {
		const contextCache = this.#contextCache;

		return context.map((value, index) => {
			if (value !== null) {
				return value;
			}

			let cached = null;

			const keys = type.contextKeys;

			if (index < keys.length) {
				const key = keys[index];

				if (contextCache.has(key)) {
					cached = contextCache.get(key);
				}
			}

			return cached;
		});
	}

	#contextFromObject(type, context) {
		const contextCache = this.#contextCache;

		return type.contextKeys.map((key) => {
			let value;

			if (contextCache.has(key)) {
				value = contextCache.get(key);
			} else {
				const provided = context[key];

				value = provided || null;

				if (provided === false || provided === 0) {
					value = provided;
				}
			}

			return value;
		});
	}
}
