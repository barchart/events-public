import * as assert from '@barchart/common-js/lang/assert.js';
import DataType from '@barchart/common-js/serialization/json/DataType.js';
import Enum from '@barchart/common-js/lang/Enum.js';
import Schema from '@barchart/common-js/serialization/json/Schema.js';
import SchemaBuilder from '@barchart/common-js/serialization/json/builders/SchemaBuilder.js';

import EventType from './../EventType.js';
import CustomerType from './../CustomerType.js';
import EventJobStatus from './../EventJobStatus.js';
import ProductType from './../ProductType.js';

/**
 * An enumeration, defining schemas related to jobs.
 *
 * @public
 * @extends {Enum}
 * @param {Schema} schema
 */
export default class EventJobSchema extends Enum {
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
	 * Data required to get report.
	 *
	 * @static
	 * @public
	 * @return {EventJobSchema}
	 */
	static get GET() {
		return get;
	}

	/**
	 * Data required to start report.
	 *
	 * @static
	 * @public
	 * @returns {EventJobSchema}
	 */
	static get START() {
		return start;
	}

	/**
	 * Data required to process report.
	 *
	 * @static
	 * @public
	 * @returns {EventJobSchema}
	 */
	static get PROCESS() {
		return process;
	}

	toString() {
		return `[EventJobSchema (code=${this.code})]`;
	}
}

const get = new EventJobSchema(SchemaBuilder.withName('get')
	.withField('source', DataType.STRING)
	.schema
);

const start = new EventJobSchema(SchemaBuilder.withName('start')
	.withField('filter.customer', DataType.forEnum(CustomerType, 'CustomerType'))
	.withField('filter.product', DataType.forEnum(ProductType, 'ProductType'))
	.withArray('filter.types', DataType.forEnum(EventType, 'EventType'), true)
	.withField('filter.start', DataType.TIMESTAMP, true)
	.withField('filter.end', DataType.TIMESTAMP, true)
	.withField('output.format', DataType.STRING, true)
	.withField('output.delimiter', DataType.STRING, true)
	.withField('output.bucketName', DataType.STRING, true)
	.withField('output.bucketKey', DataType.STRING, true)
	.schema
);

const process = new EventJobSchema(SchemaBuilder.withName('process')
	.withField('job', DataType.STRING)
	.withField('source', DataType.STRING)
	.withField('status', DataType.forEnum(EventJobStatus, 'EventJobStatus'))
	.withField('filter.customer', DataType.forEnum(CustomerType, 'CustomerType'))
	.withField('filter.product', DataType.forEnum(ProductType, 'ProductType'))
	.withArray('filter.types', DataType.forEnum(EventType, 'EventType'), true)
	.withField('filter.start', DataType.TIMESTAMP, true)
	.withField('filter.end', DataType.TIMESTAMP, true)
	.withField('timing.day', DataType.DAY)
	.withField('timing.start', DataType.TIMESTAMP)
	.withField('timing.end', DataType.TIMESTAMP, true)
	.withField('output.format', DataType.STRING, true)
	.withField('output.delimiter', DataType.STRING, true)
	.withField('output.bucketName', DataType.STRING, true)
	.withField('output.bucketKey', DataType.STRING, true)
	.schema
);
