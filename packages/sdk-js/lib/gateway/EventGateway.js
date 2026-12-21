import * as assert from '@barchart/common-js/lang/assert.js';
import Disposable from '@barchart/common-js/lang/Disposable.js';
import Enum from '@barchart/common-js/lang/Enum.js';

import EndpointBuilder from '@barchart/common-js/api/http/builders/EndpointBuilder.js';
import ErrorInterceptor from '@barchart/common-js/api/http/interceptors/ErrorInterceptor.js';
import Gateway from '@barchart/common-js/api/http/Gateway.js';
import FailureReason from '@barchart/common-js/api/failures/FailureReason.js';
import ProtocolType from '@barchart/common-js/api/http/definitions/ProtocolType.js';
import RequestInterceptor from '@barchart/common-js/api/http/interceptors/RequestInterceptor.js';
import ResponseInterceptor from '@barchart/common-js/api/http/interceptors/ResponseInterceptor.js';
import VerbType from '@barchart/common-js/api/http/definitions/VerbType.js';

import EventSchema from '@barchart/events-api-common/data/serialization/EventSchema.js';

import Configuration from '../common/Configuration.js';

/**
 * The **central component of the SDK** which is responsible for sending events (i.e. usage
 * statistics to the backend).
 *
 * @public
 * @exported
 * @extends {Disposable}
 * @param {String} protocol - The protocol to use (either HTTP or HTTPS).
 * @param {String} host - The host name of the Events web service.
 * @param {Number} port - The TCP port number of the Events web service.
 */
export default class EventGateway extends Disposable {
	#started;

	#createEventEndpoint;

	constructor(protocol, host, port) {
		super();

		this.#started = false;

		const protocolType = Enum.fromCode(ProtocolType, protocol.toUpperCase());

		this.#createEventEndpoint = EndpointBuilder.for('create-events', 'create events')
			.withVerb(VerbType.POST)
			.withProtocol(protocolType)
			.withHost(host)
			.withPort(port)
			.withPathBuilder((pb) => {
				pb.withLiteralParameter('events', 'events');
			})
			.withBody('events')
			.withRequestInterceptor(RequestInterceptor.PLAIN_TEXT_RESPONSE)
			.withRequestInterceptor(RequestInterceptor.fromDelegate(createEventRequestInterceptor))
			.withResponseInterceptor(responseInterceptorForEventDeserialization)
			.withErrorInterceptor(ErrorInterceptor.GENERAL)
			.endpoint;
	}

	/**
	 * Initializes the connection to the remote server and returns a promise
	 * containing the current instance.
	 *
	 * @public
	 * @async
	 * @returns {Promise<EventGateway>}
	 */
	async start() {
		this.#started = true;

		return this;
	}

	/**
	 * Saves one (or many) events.
	 *
	 * @public
	 * @async
	 * @param {Schema.Event[]} events
	 * @returns {Promise<Schema.Event[]>}
	 */
	async createEvents(events) {
		this.#checkStart();

		assert.argumentIsArray(events, 'events');

		return await Gateway.invoke(this.#createEventEndpoint, { events: events.map((event) => EventSchema.CLIENT.schema.format(event)) });
	}

	/**
	 * Creates and starts a new {@link EventGateway} for an environment.
	 *
	 * @public
	 * @static
	 * @async
	 * @param {String} stage
	 * @returns {Promise<EventGateway|null>}
	 */
	static async for(stage) {
		if (stage === 'staging') {
			return await EventGateway.forStaging();
		} else if (stage === 'production') {
			return await EventGateway.forProduction();
		} else {
			return null;
		}
	}

	/**
	 * Creates and starts a new {@link EventGateway} for the development environment.
	 *
	 * @public
	 * @static
	 * @async
	 * @returns {Promise<EventGateway>}
	 */
	static async forDevelopment() {
		return await EventGateway.#start(new EventGateway('https', Configuration.developmentHost, 443));
	}

	/**
	 * Creates and starts a new {@link EventGateway} for the staging environment.
	 *
	 * @public
	 * @static
	 * @async
	 * @returns {Promise<EventGateway>}
	 */
	static async forStaging() {
		return await EventGateway.#start(new EventGateway('https', Configuration.stagingHost, 443));
	}

	/**
	 * Creates and starts a new {@link EventGateway} for the production environment.
	 *
	 * @public
	 * @static
	 * @async
	 * @returns {Promise<EventGateway>}
	 */
	static async forProduction() {
		return await EventGateway.#start(new EventGateway('https', Configuration.productionHost, 443));
	}

	toString() {
		return '[EventGateway]';
	}

	#checkStart() {
		if (this.disposed) {
			throw new Error('Unable to use gateway, the gateway has been disposed.');
		}

		if (!this.#started) {
			throw new Error('Unable to use gateway, the gateway has not started.');
		}
	}

	static async #start(gateway) {
		await gateway.start();

		return gateway;
	}
}

const createEventRequestInterceptor = async (request) => {
	try {
		await Promise.all(request.data.events.map((event) => FailureReason.validateSchema(EventSchema.CLIENT, event)));

		return request;
	} catch (e) {
		console.error('Error serializing data for event creation (using EventSchema.CLIENT schema)', e);

		throw e;
	}
};

const responseInterceptorForEventDeserialization = ResponseInterceptor.fromDelegate((response) => {
	return JSON.parse(response.data);
});
