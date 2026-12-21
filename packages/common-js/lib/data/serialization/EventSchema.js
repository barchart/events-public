import * as assert from '@barchart/common-js/lang/assert.js';
import DataType from '@barchart/common-js/serialization/json/DataType.js';
import Enum from '@barchart/common-js/lang/Enum.js';
import Schema from '@barchart/common-js/serialization/json/Schema.js';
import SchemaBuilder from '@barchart/common-js/serialization/json/builders/SchemaBuilder.js';

import CustomerType from '../CustomerType.js';
import EventType from '../EventType.js';
import ProductType from '../ProductType.js';

/**
 * An enumeration, defining schemas related to events.
 *
 * @public
 * @extends {Enum}
 * @param {Schema} schema
 */
export default class EventSchema extends Enum {
	#schema;

	constructor(schema) {
		assert.argumentIsRequired(schema, 'schema', Schema, 'Schema');

		super(schema.name, schema.name);

		this.#schema = schema;
	}

	/**
	 * The actual {@link Schema}.
	 *
	 * @public
	 * @returns {Schema}
	 */
	get schema() {
		return this.#schema;
	}

	/**
	 * A schema containing all data points for an event.
	 *
	 * @static
	 * @public
	 * @returns {EventSchema}
	 */
	static get COMPLETE() {
		return complete;
	}

	/**
	 * A schema using a reduced set of data points, used for inbound
	 * and outbound client communication.
	 *
	 * @static
	 * @public
	 * @returns {EventSchema}
	 */
	static get CLIENT() {
		return client;
	}

	toString() {
		return `[EventSchema (code=${this.code})]`;
	}
}

const complete = new EventSchema(SchemaBuilder.withName('complete')
	.withField('customer', DataType.forEnum(CustomerType, 'CustomerType'))
	.withField('product', DataType.forEnum(ProductType, 'ProductType'))
	.withField('type', DataType.forEnum(EventType, 'EventType'))
	.withField('version', DataType.STRING, true)
	.withField('timestamp', DataType.TIMESTAMP)
	.withField('batch', DataType.STRING)
	.withField('sequence', DataType.NUMBER)
	.withField('context', DataType.ARRAY)
	.schema
);

const client = new EventSchema(SchemaBuilder.withName('client')
	.withField('customer', DataType.forEnum(CustomerType, 'CustomerType'))
	.withField('product', DataType.forEnum(ProductType, 'ProductType'))
	.withField('type', DataType.forEnum(EventType, 'EventType'))
	.withField('version', DataType.STRING, true)
	.withField('timestamp', DataType.TIMESTAMP)
	.withField('context', DataType.ARRAY)
	.schema
);
